import { BottomNav } from "@/components/shared/nav/bottom-nav";
import { Toaster } from "sonner";

export default function ClienteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-1 pb-28">{children}</main>

      <div className="fixed bottom-0 left-0 right-0 z-50">
        <BottomNav />
      </div>
      <Toaster richColors />
    </div>
  );
}
