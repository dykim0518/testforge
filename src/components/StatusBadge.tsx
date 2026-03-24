import {
  RESULT_STATUS_BG_COLORS,
  PRIORITY_COLORS,
  type ResultStatus,
  type CasePriority,
} from "@/lib/constants";

export function ResultStatusBadge({ status }: { status: ResultStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${RESULT_STATUS_BG_COLORS[status]}`}
    >
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: CasePriority }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${PRIORITY_COLORS[priority]}`}
    >
      {priority}
    </span>
  );
}
