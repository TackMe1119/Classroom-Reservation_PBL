import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

const tabs = [
  { href: "/admin/classrooms", label: "教室管理" },
  { href: "/admin/closures", label: "使用制限" },
  { href: "/admin/notice", label: "お知らせ" },
  { href: "/admin/accounts", label: "アカウント" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">管理</h1>
        <nav className="mt-4 flex flex-wrap gap-2 border-b border-slate-200 pb-px">
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className="rounded-t-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-white hover:text-slate-900"
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>
      {children}
    </div>
  );
}
