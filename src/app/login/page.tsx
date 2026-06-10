import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export const metadata = { title: "ログイン" };

export default async function LoginPage() {
  if (await getSession()) redirect("/");

  const organizations = getDb()
    .prepare(
      `SELECT login_id, name FROM organizations
       ORDER BY CASE WHEN role = 'admin' THEN 0 ELSE 1 END, name`
    )
    .all() as { login_id: string; name: string }[];

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-slate-900">
            教室予約システム
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            空き教室をその場で予約（先着制）
          </p>
        </div>
        <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
          <LoginForm organizations={organizations} />
        </div>
        <p className="mt-6 text-center text-xs text-slate-400">
          パスワードを忘れた場合は管理者に連絡してください
        </p>
      </div>
    </main>
  );
}
