import { requireAdmin } from "@/lib/auth";
import { getLatestNotice } from "@/lib/reservations";
import { NoticeForm } from "./notice-form";

export const dynamic = "force-dynamic";

export const metadata = { title: "お知らせ管理" };

export default async function AdminNoticePage() {
  await requireAdmin();
  const notice = getLatestNotice();

  return (
    <section className="max-w-2xl rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <h2 className="text-base font-bold text-slate-900">お知らせの編集</h2>
      <p className="mt-1 text-sm text-slate-500">
        全団体のホーム画面に表示されます。
      </p>
      <div className="mt-4">
        <NoticeForm currentBody={notice?.body ?? ""} />
      </div>
    </section>
  );
}
