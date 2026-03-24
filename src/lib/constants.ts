export type CasePriority = "critical" | "high" | "medium" | "low";
export type CaseType = "manual" | "automated";
export type CaseStatus = "draft" | "active" | "deprecated";
export type RunStatus = "pending" | "in_progress" | "completed" | "archived";
export type ResultStatus =
  | "passed"
  | "failed"
  | "blocked"
  | "skipped"
  | "untested";

export const CASE_PRIORITIES: { value: CasePriority; label: string }[] = [
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

export const CASE_TYPES: { value: CaseType; label: string }[] = [
  { value: "manual", label: "수동" },
  { value: "automated", label: "자동화" },
];

export const CASE_STATUSES: { value: CaseStatus; label: string }[] = [
  { value: "draft", label: "초안" },
  { value: "active", label: "활성" },
  { value: "deprecated", label: "폐기" },
];

export const RUN_STATUSES: { value: RunStatus; label: string }[] = [
  { value: "pending", label: "대기" },
  { value: "in_progress", label: "진행중" },
  { value: "completed", label: "완료" },
  { value: "archived", label: "보관" },
];

export const RESULT_STATUSES: { value: ResultStatus; label: string }[] = [
  { value: "passed", label: "통과" },
  { value: "failed", label: "실패" },
  { value: "blocked", label: "차단" },
  { value: "skipped", label: "건너뜀" },
  { value: "untested", label: "미테스트" },
];

export const RESULT_STATUS_COLORS: Record<ResultStatus, string> = {
  passed: "text-success",
  failed: "text-danger",
  blocked: "text-warning",
  skipped: "text-muted",
  untested: "text-muted",
};

export const RESULT_STATUS_BG_COLORS: Record<ResultStatus, string> = {
  passed: "bg-success/20 text-success",
  failed: "bg-danger/20 text-danger",
  blocked: "bg-warning/20 text-warning",
  skipped: "bg-muted/20 text-muted",
  untested: "bg-muted/10 text-muted",
};

export const PRIORITY_COLORS: Record<CasePriority, string> = {
  critical: "bg-danger/20 text-danger",
  high: "bg-warning/20 text-warning",
  medium: "bg-info/20 text-info",
  low: "bg-muted/20 text-muted",
};
