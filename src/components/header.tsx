import Link from "next/link";
import { logout } from "@/app/login/actions";

const navLinks = [
  { href: "/", label: "ホーム" },
  { href: "/reserve", label: "教室を予約" },
  { href: "/reservations", label: "予約の確認" },
  { href: "/settings", label: "設定" },
];

export function Header({ name, isAdmin }: { name: string; isAdmin: boolean }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="text-base font-bold text-indigo-700">
          教室予約システム
        </Link>
        <nav className="flex flex-wrap items-center gap-1 text-sm">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-1.5 font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              {link.label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              href="/admin"
              className="rounded-lg px-3 py-1.5 font-medium text-amber-700 transition hover:bg-amber-50"
            >
              管理
            </Link>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <span className="text-sm text-slate-500">{name}</span>
          <form action={logout}>
            <button
              type="submit"
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 transition hover:bg-slate-50"
            >
              ログアウト
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
