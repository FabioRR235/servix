import { auth } from "@/auth";
import { PendingCashClosingGate } from "@/components/financial/PendingCashClosingGate";
import { BusinessThemeProvider } from "@/components/shared/BusinessThemeProvider";
import { AdminLayout } from "@/components/shared/nav/admin-layout";
import { getPendingCashClosingsForBusiness } from "@/lib/cash-closing";
import { rawDb } from "@/lib/db";
import { loadBusinessEntitlements } from "@/lib/entitlements";
import { can } from "@/lib/rbac";
import { resolveLogoUrl } from "@/lib/storage";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const businessId = session?.user?.businessId;

  const business = businessId
    ? await rawDb.business.findUnique({
        where: { id: businessId },
        select: {
          id: true,
          name: true,
          timezone: true,
          logoKey: true,
          primaryColor: true,
          secondaryColor: true,
          accentColor: true,
          backgroundColor: true,
          plan: true,
          planId: true,
          subscriptionStatus: true,
          trialEndsAt: true,
          currentPeriodEnd: true,
          cancelAtPeriodEnd: true,
        },
      })
    : null;

  let pendingClosings: Awaited<ReturnType<typeof getPendingCashClosingsForBusiness>> = [];
  if (business && businessId) {
    const entitlements = await loadBusinessEntitlements(business);
    if (entitlements.allowFinancial) {
      pendingClosings = await getPendingCashClosingsForBusiness(
        businessId,
        business.timezone,
      );
    }
  }

  const canCloseCash = can(session?.user?.role ?? "STAFF", "create", "cashClosing");

  return (
    <BusinessThemeProvider
      primaryColor={business?.primaryColor}
      secondaryColor={business?.secondaryColor}
      accentColor={business?.accentColor}
      backgroundColor={business?.backgroundColor}
    >
      {pendingClosings.length > 0 ? (
        <PendingCashClosingGate
          initialPending={pendingClosings}
          canCloseCash={canCloseCash}
        />
      ) : (
        <AdminLayout
          businessName={business?.name}
          logoUrl={resolveLogoUrl(business?.logoKey)}
          userName={session?.user?.name}
          userImage={session?.user?.image}
          userRole={session?.user?.role}
        >
          {children}
        </AdminLayout>
      )}
    </BusinessThemeProvider>
  );
}
