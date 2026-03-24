"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ResultStatusBadge, PriorityBadge } from "@/components/StatusBadge";
import CaseStepEditor from "@/components/CaseStepEditor";
import ExcelImportDialog from "@/components/ExcelImportDialog";
import { apiClient } from "@/lib/api-client";
import { formatDateTime, formatDuration, formatPercent } from "@/lib/format";
import type { ResultStatus, CasePriority } from "@/lib/constants";
import type { CaseStep } from "@/db/schema";

type CaseSnapshot = {
  title: string;
  precondition: string | null;
  steps: CaseStep[];
  priority: CasePriority;
  caseType: string;
  tags: string[];
};

type RunCaseResult = {
  id: number;
  runId: number;
  caseId: number;
  caseSnapshot: CaseSnapshot;
  sortOrder: number;
  result: {
    id: number;
    status: ResultStatus;
    comment: string | null;
    durationMs: number | null;
    defectRef: string | null;
    testedAt: string | null;
  } | null;
};

type TestRun = {
  id: number;
  name: string;
  description: string | null;
  environment: string | null;
  status: string;
  passedCount: number;
  failedCount: number;
  blockedCount: number;
  skippedCount: number;
  untestedCount: number;
  createdAt: string;
  completedAt: string | null;
};

const STATUS_BUTTONS: {
  value: ResultStatus;
  label: string;
  key: string;
  color: string;
}[] = [
  { value: "passed", label: "P", key: "p", color: "bg-success text-white" },
  { value: "failed", label: "F", key: "f", color: "bg-danger text-white" },
  { value: "blocked", label: "B", key: "b", color: "bg-warning text-white" },
  { value: "skipped", label: "S", key: "s", color: "bg-muted text-white" },
];

export default function RunDetailPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.projectId as string;
  const runId = params.runId as string;

  const [run, setRun] = useState<TestRun | null>(null);
  const [results, setResults] = useState<RunCaseResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [timer, setTimer] = useState<number | null>(null);
  const [timerStart, setTimerStart] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [showImport, setShowImport] = useState(false);

  const fetchData = useCallback(async () => {
    const [runData, resultsData] = await Promise.all([
      apiClient<TestRun>(`/api/projects/${projectId}/runs/${runId}`),
      apiClient<RunCaseResult[]>(
        `/api/projects/${projectId}/runs/${runId}/results`,
      ),
    ]);
    setRun(runData);
    setResults(resultsData);
    setLoading(false);
  }, [projectId, runId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Timer interval
  useEffect(() => {
    if (timerStart === null) return;
    const interval = setInterval(() => {
      setTimer(Date.now() - timerStart);
    }, 100);
    return () => clearInterval(interval);
  }, [timerStart]);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;

      if (selectedIndex === null) return;

      const result = results[selectedIndex];
      if (!result?.result) return;

      for (const btn of STATUS_BUTTONS) {
        if (e.key === btn.key) {
          e.preventDefault();
          handleStatusChange(result.result.id, btn.value);
          return;
        }
      }

      if (e.key === "ArrowDown" && selectedIndex < results.length - 1) {
        e.preventDefault();
        selectCase(selectedIndex + 1);
      }
      if (e.key === "ArrowUp" && selectedIndex > 0) {
        e.preventDefault();
        selectCase(selectedIndex - 1);
      }
      if (e.key === "t") {
        e.preventDefault();
        toggleTimer();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedIndex, results]);

  function selectCase(index: number) {
    setSelectedIndex(index);
    setComment(results[index]?.result?.comment ?? "");
    setTimer(null);
    setTimerStart(null);
  }

  function toggleTimer() {
    if (timerStart) {
      setTimerStart(null);
    } else {
      setTimerStart(Date.now());
      setTimer(0);
    }
  }

  async function handleStatusChange(resultId: number, status: ResultStatus) {
    await apiClient(
      `/api/projects/${projectId}/runs/${runId}/results/${resultId}`,
      {
        method: "PATCH",
        body: {
          status,
          comment: comment || null,
          durationMs: timer ?? null,
        },
      },
    );

    // Auto-advance to next untested
    if (selectedIndex !== null && selectedIndex < results.length - 1) {
      const nextUntested = results.findIndex(
        (r, i) => i > selectedIndex && r.result?.status === "untested",
      );
      if (nextUntested !== -1) {
        selectCase(nextUntested);
      }
    }

    setTimer(null);
    setTimerStart(null);
    fetchData();
  }

  async function handleCommentSave() {
    if (selectedIndex === null) return;
    const result = results[selectedIndex]?.result;
    if (!result) return;

    await apiClient(
      `/api/projects/${projectId}/runs/${runId}/results/${result.id}`,
      {
        method: "PATCH",
        body: { comment: comment || null },
      },
    );
    fetchData();
  }

  const resultImportFields = [
    { key: "caseId", label: "케이스 ID" },
    { key: "title", label: "케이스 제목" },
    { key: "status", label: "결과 상태", required: true },
    { key: "comment", label: "코멘트" },
    { key: "durationMs", label: "소요시간(ms)" },
  ];

  async function handleResultImport(rows: Record<string, string>[]) {
    const result = await apiClient<{ success: number; errors: string[] }>(
      `/api/projects/${projectId}/runs/${runId}/results/import`,
      {
        method: "POST",
        body: { results: rows },
      },
    );
    if (result.success > 0) fetchData();
    return result;
  }

  if (loading || !run) {
    return <div className="text-center text-muted py-16">로딩 중...</div>;
  }

  const total =
    run.passedCount +
    run.failedCount +
    run.blockedCount +
    run.skippedCount +
    run.untestedCount;

  const selectedResult = selectedIndex !== null ? results[selectedIndex] : null;

  return (
    <div className="flex gap-6 h-[calc(100vh-8rem)]">
      {/* Left: Case list */}
      <div className="w-80 shrink-0 flex flex-col rounded-xl border border-card-border bg-card overflow-hidden">
        <div className="p-4 border-b border-card-border">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-semibold text-foreground truncate">
              {run.name}
            </h2>
            <button
              onClick={() => setShowImport(true)}
              className="shrink-0 rounded-lg border border-card-border px-2 py-1 text-xs text-muted hover:text-foreground transition-colors"
            >
              엑셀 입력
            </button>
          </div>
          <div className="flex gap-2 text-xs">
            <span className="text-success">P:{run.passedCount}</span>
            <span className="text-danger">F:{run.failedCount}</span>
            <span className="text-warning">B:{run.blockedCount}</span>
            <span className="text-muted">S:{run.skippedCount}</span>
            <span className="text-muted">U:{run.untestedCount}</span>
          </div>
          <div className="mt-2 text-xs text-muted">
            진행률: {formatPercent(total - run.untestedCount, total)}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {results.map((rc, i) => (
            <div
              key={rc.id}
              onClick={() => selectCase(i)}
              className={`flex items-center gap-2 px-4 py-2.5 cursor-pointer border-b border-card-border text-sm transition-colors ${
                selectedIndex === i ? "bg-accent/10" : "hover:bg-card-hover"
              }`}
            >
              <ResultStatusBadge status={rc.result?.status ?? "untested"} />
              <span className="flex-1 truncate text-foreground">
                {rc.caseSnapshot.title}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Case detail + execution */}
      <div className="flex-1 overflow-y-auto">
        {selectedResult ? (
          <div className="space-y-4">
            {/* Case info */}
            <div className="rounded-xl border border-card-border bg-card p-5">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-xs font-mono text-muted">
                  #{selectedResult.caseId}
                </span>
                <PriorityBadge
                  priority={selectedResult.caseSnapshot.priority}
                />
                <ResultStatusBadge
                  status={selectedResult.result?.status ?? "untested"}
                />
              </div>
              <h2 className="text-lg font-semibold text-foreground">
                {selectedResult.caseSnapshot.title}
              </h2>
              {selectedResult.caseSnapshot.precondition && (
                <p className="mt-2 text-sm text-muted">
                  사전조건: {selectedResult.caseSnapshot.precondition}
                </p>
              )}
            </div>

            {/* Steps */}
            {selectedResult.caseSnapshot.steps &&
              selectedResult.caseSnapshot.steps.length > 0 && (
                <div className="rounded-xl border border-card-border bg-card p-5">
                  <h3 className="text-sm font-medium text-muted mb-3">
                    테스트 스텝
                  </h3>
                  <CaseStepEditor
                    steps={selectedResult.caseSnapshot.steps}
                    onChange={() => {}}
                    readOnly
                  />
                </div>
              )}

            {/* Status buttons */}
            <div className="rounded-xl border border-card-border bg-card p-5">
              <h3 className="text-sm font-medium text-muted mb-3">
                결과 입력{" "}
                <span className="text-xs">
                  (단축키: P/F/B/S, T: 타이머, ↑↓: 이동)
                </span>
              </h3>

              <div className="flex gap-2 mb-4">
                {STATUS_BUTTONS.map((btn) => (
                  <button
                    key={btn.value}
                    onClick={() =>
                      handleStatusChange(selectedResult.result!.id, btn.value)
                    }
                    className={`rounded-lg px-6 py-2 text-sm font-bold transition-opacity hover:opacity-80 ${btn.color}`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              {/* Timer */}
              <div className="flex items-center gap-3 mb-4">
                <button
                  onClick={toggleTimer}
                  className="rounded-lg border border-card-border px-3 py-1.5 text-sm text-muted hover:text-foreground"
                >
                  {timerStart ? "⏸ 정지" : "▶ 타이머"}
                </button>
                {timer !== null && (
                  <span className="font-mono text-sm text-foreground">
                    {formatDuration(timer)}
                  </span>
                )}
              </div>

              {/* Comment */}
              <div>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="코멘트..."
                  className="w-full"
                  rows={3}
                  onBlur={handleCommentSave}
                />
              </div>

              {/* Previous result info */}
              {selectedResult.result?.testedAt && (
                <div className="mt-3 text-xs text-muted">
                  마지막 테스트:{" "}
                  {formatDateTime(selectedResult.result.testedAt)}
                  {selectedResult.result.durationMs && (
                    <span className="ml-2">
                      소요: {formatDuration(selectedResult.result.durationMs)}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-muted">
            왼쪽에서 케이스를 선택하세요
          </div>
        )}
      </div>

      <ExcelImportDialog
        open={showImport}
        onClose={() => setShowImport(false)}
        fields={resultImportFields}
        onImport={handleResultImport}
        title="엑셀로 결과 일괄 입력"
      />
    </div>
  );
}
