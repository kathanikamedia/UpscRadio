import { redirect } from "next/navigation";
import { cache } from "react";
export const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);
const getCurrentUser = cache(async () => (await import("@clerk/nextjs/server")).currentUser());
export const identity = cache(async function identity() {
  if (!clerkConfigured) return null;
  const { auth } = await import("@clerk/nextjs/server");
  const session = await auth();
  return session.userId;
});
export async function requireUser(returnTo = "/student/") {
  const userId = await identity();
  if (!userId) redirect("/account/login/?returnTo="+encodeURIComponent(returnTo));
  return userId;
}
export const requireStaff = cache(async function requireStaff() {
  const id = await requireUser();
  const user = await getCurrentUser();
  const role = user?.publicMetadata.role;
  if (!["admin", "counsellor", "faculty"].includes(String(role))) redirect("/student/");
  return { id, role: String(role) };
});
export const requireAdmin = cache(async function requireAdmin() {
  const staff = await requireStaff();
  if (staff.role !== "admin") throw new Error("Administrator access required.");
  return staff;
});
// Admins may open every test, PDF and paid item without buying it (owner's request, 2026-12-01).
// Only the "admin" role qualifies; counsellors and faculty still need a purchase.
export const isAdminViewer = cache(async function isAdminViewer(userId: string | null | undefined) {
  if (!userId || !clerkConfigured) return false;
  try {
    const user = await getCurrentUser();
    return user?.id === userId && user.publicMetadata.role === "admin";
  } catch { return false; }
});
