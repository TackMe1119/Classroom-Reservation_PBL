"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSessionOrg } from "@/lib/auth";

export interface ChangePasswordState {
  error: string | null;
  success: boolean;
}

export async function changePassword(
  _prev: ChangePasswordState,
  formData: FormData
): Promise<ChangePasswordState> {
  const org = await getSessionOrg();
  if (!org) redirect("/login");

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (!bcrypt.compareSync(currentPassword, org.password_hash)) {
    return { error: "現在のパスワードが正しくありません。", success: false };
  }
  if (newPassword.length < 8) {
    return {
      error: "新しいパスワードは8文字以上で設定してください。",
      success: false,
    };
  }
  if (newPassword !== confirm) {
    return { error: "確認用パスワードが一致しません。", success: false };
  }

  getDb()
    .prepare("UPDATE organizations SET password_hash = ? WHERE id = ?")
    .run(bcrypt.hashSync(newPassword, 10), org.id);

  return { error: null, success: true };
}
