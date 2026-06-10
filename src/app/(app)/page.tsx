import Link from "next/link";
import { requireOrg } from "@/lib/auth";
import {
  getLatestNotice,
  getUpcomingReservations,
} from "@/lib/reservations";
import {
  selectableDates,
  formatDateJa,
  formatOpening,
} from "@/lib/reservation-window";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const org = await requireOrg();
  const notice = getLatestNotice();
  const upcoming = getUpcomingReservations(org.id);
  const dates = selectableDates();
  const nextLocked = dates.find((d) => !d.isOpen);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">ホーム</h1>
        <p className="mt-1 text-sm text-slate-500">
          空いている教室は先着順でその場で確定します。
        </p>
      </div>

      {notice && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="text-sm font-semibold text-amber-800">
            お知らせ
          </h2>
          <p className="mt-1 whitespace-pre-wrap text-sm text-amber-900">
            {notice.body}
          </p>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/reserve"
          className="rounded-xl bg-indigo-600 p-6 text-white shadow-sm transition hover:bg-indigo-700"
        >
          <h2 className="text-lg font-bold">教室を予約する</h2>
          <p className="mt-1 text-sm text-indigo-100">
            フロアマップから空き教室を選んで即予約
          </p>
        </Link>
        <Link
          href="/reservations"
          className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50"
        >
          <h2 className="text-lg font-bold text-slate-900">予約の確認</h2>
          <p className="mt-1 text-sm text-slate-500">
            予約の一覧確認とキャンセル
          </p>
        </Link>
      </section>

      <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-base font-bold text-slate-900">予約受付状況</h2>
        <p className="mt-2 text-sm text-slate-600">
          現在、
          <span className="font-semibold text-indigo-700">
            {formatDateJa(dates[0].date)} 〜{" "}
            {formatDateJa(
              [...dates].reverse().find((d) => d.isOpen)!.date
            )}
          </span>
          の予約を受付中です。
        </p>
        {nextLocked && nextLocked.opensAt && (
          <p className="mt-1 text-sm text-slate-500">
            {formatDateJa(nextLocked.date)}以降の週は{" "}
            {formatOpening(nextLocked.opensAt)} に開放されます。
          </p>
        )}
      </section>

      <section>
        <h2 className="text-base font-bold text-slate-900">今後の予約</h2>
        {upcoming.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-400">
            今後の予約はありません
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {upcoming.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between rounded-xl bg-white px-5 py-4 shadow-sm ring-1 ring-slate-200"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatDateJa(r.date)} — {r.building_name} {r.room_number}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {r.purpose} / {r.participants}名
                  </p>
                </div>
                <Link
                  href="/reservations"
                  className="text-sm font-medium text-indigo-600 hover:underline"
                >
                  詳細
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
