import { redirect } from "next/navigation";
import { getSessionOrg } from "@/lib/auth";
import { Header } from "@/components/header";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const org = await getSessionOrg();
  if (!org) redirect("/login");
  if (org.is_first_login) redirect("/setup-password");

  return (
    <div className="min-h-screen">
      <Header name={org.name} isAdmin={org.role === "admin"} />
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
