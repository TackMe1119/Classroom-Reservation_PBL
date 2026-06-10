import Link from "next/link";
import { requireOrg } from "@/lib/auth";
import { getAvailability } from "@/lib/reservations";
import {
  selectableDates,
  formatOpening,
  dayOfWeekJa,
} from "@/lib/reservation-window";
import { FLOORS } from "@/lib/floor-maps";
import { ReserveClient } from "./reserve-client";

export const dynamic = "force-dynamic";

export const metadata = { title: "教室を予約" };

export default async function ReservePage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; floor?: string }>;
}) {
  const org = await requireOrg();
  const params = await searchParams;
  const dates = selectableDates();

  const openDates = dates.filter((d) => d.isOpen);
  const selectedDate =
    params.date && openDates.some((d) => d.date === params.date)
      ? params.date
      : openDates[0].date;

  const floorParam = Number(params.floor);
  const selectedFloor = (FLOORS as readonly number[]).includes(floorParam)
    ? floorParam
    : 1;

  const rooms = getAvailability(selectedDate, org.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">教室を予約</h1>
        <p className="mt-1 text-sm text-slate-500">
          日付とフロアを選び、空いている教室をクリックするとその場で予約が確定します（先着順）。
        </p>
      </div>

      {/* 日付選択 */}
      <div className="overflow-x-auto pb-1">
        <div className="flex min-w-max gap-2">
          {dates.map((d) => {
            const [, m, day] = d.date.split("-");
            const dow = dayOfWeekJa(d.date);
            if (!d.isOpen) {
              return (
                <div
                  key={d.date}
                  title={
                    d.opensAt
                      ? `${formatOpening(d.opensAt)} に開放`
                      : undefined
                  }
                  className="flex w-16 cursor-not-allowed flex-col items-center rounded-xl border border-dashed border-slate-300 bg-slate-50 py-2 text-slate-400"
                >
                  <span className="text-xs">
                    {Number(m)}/{Number(day)}
                  </span>
                  <span className="text-sm font-semibold">{dow}</span>
                  <span className="text-[10px]">未開放</span>
                </div>
              );
            }
            const isSelected = d.date === selectedDate;
            return (
              <Link
                key={d.date}
                href={`/reserve?date=${d.date}&floor=${selectedFloor}`}
                className={
                  isSelected
                    ? "flex w-16 flex-col items-center rounded-xl bg-indigo-600 py-2 text-white shadow-sm"
                    : "flex w-16 flex-col items-center rounded-xl bg-white py-2 text-slate-700 ring-1 ring-slate-200 transition hover:ring-indigo-300"
                }
              >
                <span className="text-xs">
                  {Number(m)}/{Number(day)}
                </span>
                <span className="text-sm font-semibold">{dow}</span>
                <span
                  className={
                    isSelected
                      ? "text-[10px] text-indigo-200"
                      : "text-[10px] text-emerald-600"
                  }
                >
                  受付中
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* フロア選択 */}
      <div className="flex gap-2">
        {FLOORS.map((f) => (
          <Link
            key={f}
            href={`/reserve?date=${selectedDate}&floor=${f}`}
            className={
              f === selectedFloor
                ? "rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white"
                : "rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50"
            }
          >
            {f}F
          </Link>
        ))}
      </div>

      <ReserveClient
        key={`${selectedDate}-${selectedFloor}`}
        date={selectedDate}
        floor={selectedFloor}
        rooms={rooms}
      />
    </div>
  );
}
