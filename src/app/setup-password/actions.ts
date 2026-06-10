"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSessionOrg } from "@/lib/auth";

export interface SetupState {
  error: string | null;
}

export async function setupPassword(
  _prev: SetupState,
  formData: FormData
): Promise<SetupState> {
  const org = await getSessionOrg();
  if (!org) redirect("/login");

  const newPassword = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (newPassword.length < 8) {
    return { error: "パスワードは8文字以上で設定してください。" };
  }
  if (newPassword !== confirm) {
    return { error: "確認用パスワードが一致しません。" };
  }

  getDb()
    .prepare(
      "UPDATE organizations SET password_hash = ?, is_first_login = 0 WHERE id = ?"
    )
    .run(bcrypt.hashSync(newPassword, 10), org.id);

  redirect("/");
}
