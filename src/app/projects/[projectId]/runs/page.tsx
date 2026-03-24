"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import EmptyState from "@/components/EmptyState";
import { ResultStatusBadge } from "@/components/StatusBadge";
import { apiClient } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";
import type { RunStatus } from "@/lib/constants";

type TestRun = {
  id: number;
  name: string;
  environment: string | null;
  status: RunStatus;
  passedCount: number;
  failedCount: number;
  blockedCount: number;
  skippedCount: number;
  untestedCount: number;
  createdAt: string;
  completedAt: string | null;
};

const RUN_STATUS_LABELS: Record<RunStatus, string> = {
  pending: "대기",
  in_progress: "진행중",
  completed: "완료",
  archived: "보관",
};

const RUN_STATUS_COLORS: Record<RunStatus, string> = {
  pending: "bg-muted/20 text-muted",
  in_progress: "bg-info/20 text-info",
  completed: "bg-success/20 text-success",
  archived: "bg-muted/20 text-muted",
};

export default function RunsPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.projectId as string;
  const [runs, setRuns] = useState<TestRun[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRuns = useCallback(async () => {
    const data = await apiClient<TestRun[]>(`/api/projects/${projectId}/runs`);
    setRuns(data.reverse());
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    fetchRuns();
  }, [fetchRuns]);

  function getTotal(run: TestRun) {
    return (
      run.passedCount +
      run.failedCount +
      run.blockedCount +
      run.skippedCount +
      run.untestedCount
    );
  }

  function getProgressPercent(run: TestRun) {
    const total = getTotal(run);
    if (total === 0) return 0;
    return Math.round(((total - run.untestedCount) / total) * 100);
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">테스트 실행</h1>
        <button
          onClick={() => router.push(`/projects/${projectId}/runs/new`)}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
        >
          새 실행
        </button>
      </div>

      {loading ? (
        <div className="text-center text-muted py-16">로딩 중...</div>
      ) : runs.length === 0 ? (
        <EmptyState
          title="테스트 실행이 없습니다"
          description="테스트 케이스를 선택하여 실행을 시작하세요"
          action={
            <button
              onClick={() => router.push(`/projects/${projectId}/runs/new`)}
              className="rounded-lg bg-accent px-4 py-2 text-sm text-white"
            >
              실행 만들기
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {runs.map((run) => {
            const total = getTotal(run);
            const progress = getProgressPercent(run);

            return (
              <div
                key={run.id}
                onClick={() =>
                  router.push(`/projects/${projectId}/runs/${run.id}`)
                }
                className="cursor-pointer rounded-xl border border-card-border bg-card p-5 transition-colors hover:bg-card-hover"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <h3 className="font-semibold text-foreground">
                      {run.name}
                    </h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${RUN_STATUS_COLORS[run.status]}`}
                    >
                      {RUN_STATUS_LABELS[run.status]}
                    </span>
                  </div>
                  <span className="text-xs text-muted">
                    {formatDateTime(run.createdAt)}
                  </span>
                </div>

                {run.environment && (
                  <p className="text-xs text-muted mb-3">
                    환경: {run.environment}
                  </p>
                )}

                {/* Progress bar */}
                <div className="mb-2">
                  <div className="flex justify-between text-xs text-muted mb-1">
                    <span>진행률 {progress}%</span>
                    <span>{total}건</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-card-border overflow-hidden flex">
                    {run.passedCount > 0 && (
                      <div
                        className="bg-success h-full"
                        style={{
                          width: `${(run.passedCount / total) * 100}%`,
                        }}
                      />
                    )}
                    {run.failedCount > 0 && (
                      <div
                        className="bg-danger h-full"
                        style={{
                          width: `${(run.failedCount / total) * 100}%`,
                        }}
                      />
                    )}
                    {run.blockedCount > 0 && (
                      <div
                        className="bg-warning h-full"
                        style={{
                          width: `${(run.blockedCount / total) * 100}%`,
                        }}
                      />
                    )}
                    {run.skippedCount > 0 && (
                      <div
                        className="bg-muted/50 h-full"
                        style={{
                          width: `${(run.skippedCount / total) * 100}%`,
                        }}
                      />
                    )}
                  </div>
                </div>

                {/* Status counts */}
                <div className="flex gap-3 text-xs">
                  <span className="text-success">P: {run.passedCount}</span>
                  <span className="text-danger">F: {run.failedCount}</span>
                  <span className="text-warning">B: {run.blockedCount}</span>
                  <span className="text-muted">S: {run.skippedCount}</span>
                  <span className="text-muted">U: {run.untestedCount}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
