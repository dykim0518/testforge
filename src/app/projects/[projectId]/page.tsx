"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiClient } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";
import type { RunStatus } from "@/lib/constants";

type Summary = {
  totalCases: number;
  totalFolders: number;
  totalRuns: number;
  completedRuns: number;
  activeRuns: number;
  passRate: number;
  totalPassed: number;
  totalFailed: number;
  totalBlocked: number;
  totalSkipped: number;
  totalUntested: number;
  recentRuns: {
    id: number;
    name: string;
    status: RunStatus;
    passedCount: number;
    failedCount: number;
    createdAt: string;
  }[];
};

const SUMMARY_CARDS: {
  key: "totalCases" | "totalRuns" | "activeRuns" | "passRate";
  label: string;
  color: string;
  suffix?: string;
}[] = [
  { key: "totalCases", label: "테스트 케이스", color: "text-accent" },
  { key: "totalRuns", label: "총 실행", color: "text-info" },
  { key: "activeRuns", label: "진행중", color: "text-warning" },
  { key: "passRate", label: "통과율", color: "text-success", suffix: "%" },
];

export default function ProjectDashboard() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.projectId as string;
  const [summary, setSummary] = useState<Summary | null>(null);

  useEffect(() => {
    apiClient<Summary>(`/api/projects/${projectId}/reports/summary`).then(
      setSummary,
    );
  }, [projectId]);

  if (!summary) {
    return <div className="text-center text-muted py-16">로딩 중...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">대시보드</h1>

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-4">
        {SUMMARY_CARDS.map((card) => (
          <div
            key={card.key}
            className="rounded-xl border border-card-border bg-card p-5"
          >
            <p className="text-sm text-muted">{card.label}</p>
            <p className={`mt-1 text-3xl font-bold ${card.color}`}>
              {summary[card.key]}
              {card.suffix ?? ""}
            </p>
          </div>
        ))}
      </div>

      {/* Result distribution */}
      <div className="rounded-xl border border-card-border bg-card p-6">
        <h2 className="text-sm font-medium text-muted mb-4">전체 결과 분포</h2>
        <div className="flex gap-6">
          <div className="text-center">
            <p className="text-2xl font-bold text-success">
              {summary.totalPassed}
            </p>
            <p className="text-xs text-muted">통과</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-danger">
              {summary.totalFailed}
            </p>
            <p className="text-xs text-muted">실패</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-warning">
              {summary.totalBlocked}
            </p>
            <p className="text-xs text-muted">차단</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-muted">
              {summary.totalSkipped}
            </p>
            <p className="text-xs text-muted">건너뜀</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-muted">
              {summary.totalUntested}
            </p>
            <p className="text-xs text-muted">미테스트</p>
          </div>
        </div>
      </div>

      {/* Recent runs */}
      <div className="rounded-xl border border-card-border bg-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-medium text-muted">최근 실행</h2>
          <button
            onClick={() => router.push(`/projects/${projectId}/runs`)}
            className="text-xs text-accent hover:text-accent-hover"
          >
            전체 보기
          </button>
        </div>
        {summary.recentRuns.length === 0 ? (
          <p className="text-sm text-muted py-4 text-center">
            아직 실행이 없습니다
          </p>
        ) : (
          <div className="space-y-2">
            {summary.recentRuns.map((run) => (
              <div
                key={run.id}
                onClick={() =>
                  router.push(`/projects/${projectId}/runs/${run.id}`)
                }
                className="flex items-center justify-between rounded-lg px-3 py-2 hover:bg-card-hover cursor-pointer transition-colors"
              >
                <div>
                  <span className="text-sm font-medium text-foreground">
                    {run.name}
                  </span>
                  <span className="ml-2 text-xs text-muted">
                    {formatDateTime(run.createdAt)}
                  </span>
                </div>
                <div className="flex gap-2 text-xs">
                  <span className="text-success">P:{run.passedCount}</span>
                  <span className="text-danger">F:{run.failedCount}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
