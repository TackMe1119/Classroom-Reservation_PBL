"use client";

import { useActionState } from "react";
import { updateNotice, type NoticeState } from "../actions";

const initialState: NoticeState = { success: false };

export function NoticeForm({ currentBody }: { currentBody: string }) {
  const [state, formAction, pending] = useActionState(
    updateNotice,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      <textarea
        name="body"
        rows={5}
        defaultValue={currentBody}
        maxLength={1000}
        className="block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
      />
      {state.success && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          お知らせを更新しました。
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
      >
        {pending ? "更新中..." : "更新する"}
      </button>
    </form>
  );
}
