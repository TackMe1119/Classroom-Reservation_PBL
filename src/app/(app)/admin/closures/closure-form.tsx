"use client";

import { useActionState } from "react";
import { setClosure, type ClosureState } from "../actions";

const initialState: ClosureState = { error: null, success: null };

const inputClass =
  "mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200";

export function ClosureForm({
  classrooms,
  minDate,
}: {
  classrooms: { id: number; label: string }[];
  minDate: string;
}) {
  const [state, formAction, pending] = useActionState(
    setClosure,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label
          htmlFor="classroomId"
          className="block text-sm font-medium text-slate-700"
        >
          教室
        </label>
        <select id="classroomId" name="classroomId" required className={inputClass}>
          {classrooms.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label
          htmlFor="date"
          className="block text-sm font-medium text-slate-700"
        >
          日付
        </label>
        <input
          id="date"
          name="date"
          type="date"
          required
          min={minDate}
          className={inputClass}
        />
      </div>
      <div>
        <label
          htmlFor="restrictionType"
          className="block text-sm font-medium text-slate-700"
        >
          制限の種類
        </label>
        <select
          id="restrictionType"
          name="restrictionType"
          required
          className={inputClass}
        >
          <option value="closed">使用不可</option>
          <option value="no-sound">音出し禁止</option>
          <option value="available">制限を解除（使用可に戻す）</option>
        </select>
      </div>
      <div>
        <label
          htmlFor="reason"
          className="block text-sm font-medium text-slate-700"
        >
          理由（任意）
        </label>
        <input
          id="reason"
          name="reason"
          type="text"
          maxLength={100}
          placeholder="例: 定期メンテナンス"
          className={inputClass}
        />
      </div>

      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {state.success}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
      >
        {pending ? "保存中..." : "保存する"}
      </button>
    </form>
  );
}
