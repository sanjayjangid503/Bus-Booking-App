import { CircleCheck, CircleX, Clock, Flag } from "lucide-react";
import { STATUS_LABEL } from "@/shared/utils/format";
import type { BookingStatus } from "@/shared/utils/types";
import { Badge } from "@/components/Shared/UI/Feedback";

const config = {
  CONFIRMED: { tone: "success", Icon: CircleCheck },
  PENDING: { tone: "warning", Icon: Clock },
  CANCELLED: { tone: "danger", Icon: CircleX },
  COMPLETED: { tone: "neutral", Icon: Flag },
} as const;

export function StatusBadge({ status }: { status: BookingStatus }) {
  const { tone, Icon } = config[status];
  return (
    <Badge tone={tone}>
      <Icon className="size-3.5" /> {STATUS_LABEL[status]}
    </Badge>
  );
}
