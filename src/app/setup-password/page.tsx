import { redirect } from "next/navigation";
import { getSessionOrg } from "@/lib/auth";
import { SetupPasswordForm } from "./setup-form";

export const metadata = { title: "初回パスワード設定" };

export default async function SetupPasswordPage() {
  const org = await getSessionOrg();
  if (!org) redirect("/login");
  if (!org.is_first_login) redirect("/");

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
          <h1 className="text-xl font-bold text-slate-900">
            初回パスワード設定
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {org.name}
            さん、ようこそ。利用を開始する前に、新しいパスワードを設定してください。
          </p>
          <div className="mt-6">
            <SetupPasswordForm />
          </div>
        </div>
      </div>
    </main>
  );
}
