import { requireOrg } from "@/lib/auth";
import { getMyReservations } from "@/lib/reservations";
import { todayJst } from "@/lib/reservation-window";
import { ReservationList } from "./reservation-list";

export const dynamic = "force-dynamic";

export const metadata = { title: "予約の確認" };

export default async function ReservationsPage() {
  const org = await requireOrg();
  const reservations = getMyReservations(org.id);
  const today = todayJst();

  const upcoming = reservations
    .filter((r) => r.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const past = reservations.filter((r) => r.date < today);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">予約の確認</h1>
        <p className="mt-1 text-sm text-slate-500">
          当日以降の予約はキャンセルできます。キャンセルした枠はすぐに他団体が予約可能になります。
        </p>
      </div>

      <section>
        <h2 className="text-base font-bold text-slate-900">今後の予約</h2>
        <div className="mt-3">
          <ReservationList reservations={upcoming} cancellable />
        </div>
      </section>

      <section>
        <h2 className="text-base font-bold text-slate-900">過去の予約</h2>
        <div className="mt-3">
          <ReservationList reservations={past} cancellable={false} />
        </div>
      </section>
    </div>
  );
}
