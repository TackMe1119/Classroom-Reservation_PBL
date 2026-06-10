import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { AccountList } from "./account-list";

export const dynamic = "force-dynamic";

export const metadata = { title: "アカウント管理" };

export default async function AdminAccountsPage() {
  const admin = await requireAdmin();

  const orgs = getDb()
    .prepare(
      `SELECT id, login_id, name, role, is_first_login FROM organizations
       WHERE id != ? ORDER BY name`
    )
    .all(admin.id) as {
    id: number;
    login_id: string;
    name: string;
    role: string;
    is_first_login: number;
  }[];

  return (
    <section className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-base font-bold text-slate-900">
          パスワードリセット
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          リセットすると仮パスワードが発行されます。該当団体に直接伝えてください（初回ログイン時に本人が再設定します）。
        </p>
      </div>
      <AccountList orgs={orgs} />
    </section>
  );
}
