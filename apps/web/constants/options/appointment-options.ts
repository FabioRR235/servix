import {
  CheckCircle,
  XCircle,
  UserX,
  Calendar,
} from "lucide-react";

export const APPOINTMENT_STATUS_OPTIONS = [
  {
    value: "SCHEDULED",
    label: "Agendado",
    icon: Calendar,
  },
  {
    value: "COMPLETED",
    label: "Concluído",
    icon: CheckCircle,
  },
  {
    value: "CANCELLED",
    label: "Cancelado",
    icon: XCircle,
  },
  {
    value: "NO_SHOW",
    label: "Faltou",
    icon: UserX,
  },
];