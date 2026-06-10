import { requireAdmin } from "@/lib/auth";
import { getDb, type Classroom } from "@/lib/db";
import { todayJst, formatDateJa } from "@/lib/reservation-window";
import { removeClosure } from "../actions";
import { ClosureForm } from "./closure-form";

export const dynamic = "force-dynamic";

export const metadata = { title: "使用制限" };

interface ClosureRow {
  id: number;
  date: string;
  restriction_type: "closed" | "no-sound";
  reason: string | null;
  room_number: string;
}

export default async function AdminClosuresPage() {
  await requireAdmin();
  const db = getDb();

  const classrooms = db
    .prepare("SELECT * FROM classrooms ORDER BY floor, room_number")
    .all() as Classroom[];

  const closures = db
    .prepare(
      `SELECT cc.id, cc.date, cc.restriction_type, cc.reason, c.room_number
       FROM classroom_closures cc
       JOIN classrooms c ON cc.classroom_id = c.id
       WHERE cc.date >= ?
       ORDER BY cc.date, c.room_number`
    )
    .all(todayJst()) as ClosureRow[];

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <section className="self-start rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-base font-bold text-slate-900">制限を設定</h2>
        <p className="mt-1 text-sm text-slate-500">
          特定の日に教室を「使用不可」または「音出し禁止」にできます。
        </p>
        <div className="mt-4">
          <ClosureForm
            classrooms={classrooms.map((c) => ({
              id: c.id,
              label: `${c.room_number}（${c.floor}F）`,
            }))}
            minDate={todayJst()}
          />
        </div>
      </section>

      <section className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">
            設定中の制限（本日以降）
          </h2>
        </div>
        {closures.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-400">
            設定中の制限はありません
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {closures.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between px-5 py-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatDateJa(c.date)} — {c.room_number}
                    <span
                      className={`ml-2 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        c.restriction_type === "closed"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-800"
                      }`}
                    >
                      {c.restriction_type === "closed"
                        ? "使用不可"
                        : "音出し禁止"}
                    </span>
                  </p>
                  {c.reason && (
                    <p className="mt-0.5 text-xs text-slate-500">{c.reason}</p>
                  )}
                </div>
                <form action={removeClosure}>
                  <input type="hidden" name="closureId" value={c.id} />
                  <button
                    type="submit"
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                  >
                    解除
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
