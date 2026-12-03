import { PAYMENT_STATUS_OPTIONS } from "@/constants/options/payment-status-options";
import { cn } from "@/lib/utils";
import { AppointmentStatus } from "@/types";

interface PaymentStatusBadgeProps {
  status: string;
  appointmentStatus: AppointmentStatus;
}

export function PaymentStatusBadge({
  status,
  appointmentStatus,
}: PaymentStatusBadgeProps) {
  const hiddenStatuses: AppointmentStatus[] = ["CANCELLED", "NO_SHOW"];

  if (hiddenStatuses.includes(appointmentStatus)) {
    return null;
  }

  const paymentStatus = PAYMENT_STATUS_OPTIONS.find(
    (option) => option.value === status,
  );

  if (!paymentStatus) return null;

  const Icon = paymentStatus.icon;

  return (
    <div
      className={cn(
        "mt-2 flex items-center justify-center gap-2 rounded-full border px-2 py-1 text-sm font-medium",
        paymentStatus.badgeClass,
      )}
    >
      <Icon className="h-4 w-4" />
      {paymentStatus.label}
    </div>
  );
}
