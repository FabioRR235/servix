import { BusinessThemeProvider } from "@/components/shared/BusinessThemeProvider";
import { BottomNav } from "@/components/shared/nav/bottom-nav";
import { getActiveBusiness } from "@/lib/active-business";
import { Toaster } from "sonner";

export default async function ClienteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const business = await getActiveBusiness();

  return (
    <BusinessThemeProvider
      primaryColor={business?.primaryColor}
      secondaryColor={business?.secondaryColor}
      accentColor={business?.accentColor}
      backgroundColor={business?.backgroundColor}
    >
      <div className="flex flex-col min-h-screen">
        <main className="flex-1 pb-28">{children}</main>

        <div className="fixed bottom-0 left-0 right-0 z-50">
          <BottomNav />
        </div>
        <Toaster richColors />
      </div>
    </BusinessThemeProvider>
  );
}
