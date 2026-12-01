import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";

export default async function LegacyQuestionReview() {
  await requireAdmin();
  redirect("/staff/mock-tests/");
}
