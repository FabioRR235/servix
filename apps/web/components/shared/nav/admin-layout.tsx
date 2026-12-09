import { Sidebar } from "@/components/shared/nav/sidebar";
import { AdminHeader } from "@/components/shared/nav/admin-header";

interface AdminLayoutProps {
  children: React.ReactNode;
  businessName?: string;
  logoUrl?: string | null;
  userName?: string | null;
  onLogout?: () => void;
}

export function AdminLayout({
  children,
  businessName,
  logoUrl,
  userName,
  onLogout,
}: AdminLayoutProps) {
  return (
    <div className="flex min-h-screen">
      <Sidebar businessName={businessName} logoUrl={logoUrl} />

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader
          businessName={businessName}
          logoUrl={logoUrl}
          userName={userName}
          onLogout={onLogout}
        />

        <main className="w-full flex-1 px-4 py-6 pb-24 sm:px-6 lg:pb-6">
          {children}
        </main>
      </div>
    </div>
  );
}
