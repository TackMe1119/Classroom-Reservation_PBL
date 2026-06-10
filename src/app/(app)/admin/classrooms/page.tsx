import { requireAdmin } from "@/lib/auth";
import { getDb, type Classroom } from "@/lib/db";
import { toggleClassroomUsability } from "../actions";

export const dynamic = "force-dynamic";

export const metadata = { title: "教室管理" };

export default async function AdminClassroomsPage() {
  await requireAdmin();
  const classrooms = getDb()
    .prepare("SELECT * FROM classrooms ORDER BY floor, room_number")
    .all() as Classroom[];

  return (
    <section className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-base font-bold text-slate-900">教室の利用可否</h2>
        <p className="mt-1 text-sm text-slate-500">
          「利用停止」にした教室は予約画面に表示されなくなります（既存の予約はそのまま残ります）。
        </p>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
            <th className="px-5 py-3 font-medium">教室</th>
            <th className="px-5 py-3 font-medium">フロア</th>
            <th className="px-5 py-3 font-medium">定員</th>
            <th className="px-5 py-3 font-medium">状態</th>
            <th className="px-5 py-3 font-medium"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {classrooms.map((room) => (
            <tr key={room.id}>
              <td className="px-5 py-3 font-semibold text-slate-900">
                {room.room_number}
              </td>
              <td className="px-5 py-3 text-slate-600">{room.floor}F</td>
              <td className="px-5 py-3 text-slate-600">{room.capacity}名</td>
              <td className="px-5 py-3">
                {room.is_usable ? (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800">
                    利用可
                  </span>
                ) : (
                  <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700">
                    利用停止
                  </span>
                )}
              </td>
              <td className="px-5 py-3 text-right">
                <form action={toggleClassroomUsability}>
                  <input type="hidden" name="classroomId" value={room.id} />
                  <button
                    type="submit"
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                  >
                    {room.is_usable ? "停止する" : "再開する"}
                  </button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
