import type { SessionRole } from "@/auth";
import { Sidebar } from "@/components/shared/nav/sidebar";
import { AdminHeader } from "@/components/shared/nav/admin-header";
import { RoleGuard } from "@/components/shared/nav/role-guard";

interface AdminLayoutProps {
  children: React.ReactNode;
  businessName?: string;
  logoUrl?: string | null;
  userName?: string | null;
  userImage?: string | null;
  userRole?: SessionRole;
  onLogout?: () => void;
}

export function AdminLayout({
  children,
  businessName,
  logoUrl,
  userName,
  userImage,
  userRole,
  onLogout,
}: AdminLayoutProps) {
  return (
    <div className="flex min-h-screen">
      <Sidebar businessName={businessName} logoUrl={logoUrl} userRole={userRole} />

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader
          businessName={businessName}
          logoUrl={logoUrl}
          userName={userName}
          userImage={userImage}
          onLogout={onLogout}
        />

        <main className="w-full flex-1 px-4 py-6 pb-24 sm:px-6 lg:pb-6">
          <RoleGuard role={userRole}>{children}</RoleGuard>
        </main>
      </div>
    </div>
  );
}
