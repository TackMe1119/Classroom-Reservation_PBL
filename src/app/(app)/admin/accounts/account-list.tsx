"use client";

import { useActionState } from "react";
import { resetPassword, type ResetPasswordState } from "../actions";

interface OrgRow {
  id: number;
  login_id: string;
  name: string;
  role: string;
  is_first_login: number;
}

const initialState: ResetPasswordState = {
  error: null,
  orgName: null,
  newPassword: null,
};

export function AccountList({ orgs }: { orgs: OrgRow[] }) {
  const [state, formAction, pending] = useActionState(
    resetPassword,
    initialState
  );

  return (
    <div>
      {state.error && (
        <p className="mx-5 mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.newPassword && (
        <div className="mx-5 mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <p className="font-semibold">
            {state.orgName} の仮パスワードを発行しました
          </p>
          <p className="mt-1">
            仮パスワード:{" "}
            <code className="rounded bg-white px-2 py-0.5 font-mono text-base font-bold">
              {state.newPassword}
            </code>
          </p>
          <p className="mt-1 text-xs text-emerald-700">
            この画面を離れると再表示できません。今すぐ控えてください。
          </p>
        </div>
      )}
      <ul className="mt-2 divide-y divide-slate-100">
        {orgs.map((org) => (
          <li
            key={org.id}
            className="flex items-center justify-between px-5 py-3.5"
          >
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {org.name}
                {org.is_first_login === 1 && (
                  <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                    初回ログイン未完了
                  </span>
                )}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                ID: {org.login_id}
              </p>
            </div>
            <form
              action={formAction}
              onSubmit={(e) => {
                if (
                  !confirm(`${org.name} のパスワードをリセットしますか？`)
                ) {
                  e.preventDefault();
                }
              }}
            >
              <input type="hidden" name="orgId" value={org.id} />
              <button
                type="submit"
                disabled={pending}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                リセット
              </button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
