"use client";

import { useActionState } from "react";
import type { MyReservation } from "@/lib/reservations";
import { formatDateJa } from "@/lib/reservation-window";
import { cancelAction, type CancelActionState } from "./actions";

export function ReservationList({
  reservations,
  cancellable,
}: {
  reservations: MyReservation[];
  cancellable: boolean;
}) {
  if (reservations.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-400">
        予約はありません
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {reservations.map((r) => (
        <ReservationItem key={r.id} reservation={r} cancellable={cancellable} />
      ))}
    </ul>
  );
}

const initialState: CancelActionState = { error: null };

function ReservationItem({
  reservation: r,
  cancellable,
}: {
  reservation: MyReservation;
  cancellable: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    cancelAction,
    initialState
  );

  return (
    <li className="rounded-xl bg-white px-5 py-4 shadow-sm ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {formatDateJa(r.date)} — {r.building_name} {r.room_number}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {r.purpose} / {r.participants}名
          </p>
        </div>
        {cancellable && (
          <form
            action={formAction}
            onSubmit={(e) => {
              if (
                !confirm(
                  `${formatDateJa(r.date)} の ${r.room_number} の予約をキャンセルしますか？`
                )
              ) {
                e.preventDefault();
              }
            }}
          >
            <input type="hidden" name="reservationId" value={r.id} />
            <button
              type="submit"
              disabled={pending}
              className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
            >
              {pending ? "処理中..." : "キャンセル"}
            </button>
          </form>
        )}
      </div>
      {state.error && (
        <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
          {state.error}
        </p>
      )}
    </li>
  );
}
