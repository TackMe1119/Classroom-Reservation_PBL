"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { getDb, type Organization } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";

export interface LoginState {
  error: string | null;
}

export async function login(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const loginId = String(formData.get("loginId") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!loginId || !password) {
    return { error: "団体とパスワードを入力してください。" };
  }

  const org = getDb()
    .prepare("SELECT * FROM organizations WHERE login_id = ?")
    .get(loginId) as Organization | undefined;

  if (!org || !bcrypt.compareSync(password, org.password_hash)) {
    return { error: "団体またはパスワードが正しくありません。" };
  }

  await createSession({
    orgId: org.id,
    loginId: org.login_id,
    name: org.name,
    role: org.role,
  });

  redirect(org.is_first_login ? "/setup-password" : "/");
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/login");
}
