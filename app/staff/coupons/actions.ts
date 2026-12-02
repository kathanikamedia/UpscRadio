"use server";
import {revalidatePath} from "next/cache";
import {requireAdmin} from "@/lib/auth";
import {execute} from "@/lib/db";
import {normaliseCode} from "@/lib/coupons";
export async function createCoupon(_state:string,data:FormData){
 const admin=await requireAdmin();
 const code=normaliseCode(data.get("code"));if(!code)return "Use 3–30 letters, numbers, - or _ for the code.";
 const editing=data.get("mode")==="edit";
 const type=String(data.get("type")),value=Number(data.get("value"));
 if(type!=="percent"&&type!=="amount")return "Choose a discount type.";
 if(!Number.isFinite(value)||value<=0)return "Enter a discount above zero.";
 if(type==="percent"&&(value>90||!Number.isInteger(value)))return "Percentage discounts must be a whole number from 1 to 90.";
 const percent=type==="percent"?value:0,amount=type==="amount"?Math.round(value*100):0;
 const expires=String(data.get("expires")||"");if(expires&&Number.isNaN(Date.parse(expires)))return "Choose a valid expiry date.";
 const maxUses=Number(data.get("max_uses")||0);if(!Number.isInteger(maxUses)||maxUses<0)return "Maximum uses must be a whole number.";
 const result=editing?await execute({sql:"UPDATE coupons SET percent_off=?,amount_off=?,expires=?,max_uses=? WHERE code=?",args:[percent,amount,expires?expires+"T23:59:59+05:30":null,maxUses||null,code]}):await execute({sql:"INSERT OR IGNORE INTO coupons(code,percent_off,amount_off,expires,max_uses) VALUES (?,?,?,?,?)",args:[code,percent,amount,expires?expires+"T23:59:59+05:30":null,maxUses||null]});
 if(!result.rowsAffected)return editing?"This coupon no longer exists.":"A coupon with that code already exists.";
 await execute({sql:"INSERT INTO audit(actor,action) VALUES (?,?)",args:[admin.id,`${editing?"Updated":"Created"} coupon ${code}`]});
 revalidatePath("/staff/coupons");return `Coupon ${code} ${editing?"updated":"created"}.`;
}
export async function toggleCoupon(data:FormData){
 const admin=await requireAdmin(),code=normaliseCode(data.get("code"));if(!code)return;
 await execute({sql:"UPDATE coupons SET active=1-active WHERE code=?",args:[code]});
 await execute({sql:"INSERT INTO audit(actor,action) VALUES (?,?)",args:[admin.id,`Toggled coupon ${code}`]});
 revalidatePath("/staff/coupons");
}
// Delete a coupon. One that has already been used at checkout is paused instead, so past orders still show their code.
export async function deleteCoupon(data:FormData){
 const admin=await requireAdmin(),code=normaliseCode(data.get("code"));if(!code)return;
 const used=(await execute({sql:"SELECT EXISTS(SELECT 1 FROM coupon_redemptions WHERE code=?) OR EXISTS(SELECT 1 FROM coupons WHERE code=? AND used>0) AS used",args:[code,code]})).rows[0];
 if(Number(used?.used))await execute({sql:"UPDATE coupons SET active=0 WHERE code=?",args:[code]});
 else await execute({sql:"DELETE FROM coupons WHERE code=?",args:[code]});
 await execute({sql:"INSERT INTO audit(actor,action) VALUES (?,?)",args:[admin.id,`${Number(used?.used)?"Paused (already used)":"Deleted"} coupon ${code}`]});
 revalidatePath("/staff/coupons");
}
