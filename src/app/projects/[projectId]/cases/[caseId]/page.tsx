"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import CaseStepEditor from "@/components/CaseStepEditor";
import { PriorityBadge } from "@/components/StatusBadge";
import { apiClient } from "@/lib/api-client";
import { CASE_PRIORITIES, CASE_TYPES, CASE_STATUSES } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type { CaseStep } from "@/db/schema";
import type { CasePriority, CaseType, CaseStatus } from "@/lib/constants";

type TestCaseDetail = {
  id: number;
  title: string;
  precondition: string | null;
  steps: CaseStep[];
  priority: CasePriority;
  caseType: CaseType;
  status: CaseStatus;
  tags: string[];
  folderId: number | null;
  createdAt: string;
  updatedAt: string;
};

export default function CaseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.projectId as string;
  const caseId = params.caseId as string;

  const [tc, setTc] = useState<TestCaseDetail | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Partial<TestCaseDetail>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiClient<TestCaseDetail>(
      `/api/projects/${projectId}/cases/${caseId}`,
    ).then((data) => {
      setTc(data);
      setForm(data);
    });
  }, [projectId, caseId]);

  async function handleSave() {
    setSaving(true);
    const updated = await apiClient<TestCaseDetail>(
      `/api/projects/${projectId}/cases/${caseId}`,
      {
        method: "PATCH",
        body: {
          title: form.title,
          precondition: form.precondition,
          steps: form.steps,
          priority: form.priority,
          caseType: form.caseType,
          status: form.status,
          tags: form.tags,
        },
      },
    );
    setTc(updated);
    setForm(updated);
    setEditing(false);
    setSaving(false);
  }

  if (!tc)
    return <div className="text-muted py-16 text-center">로딩 중...</div>;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={() => router.push(`/projects/${projectId}/cases`)}
          className="text-sm text-muted hover:text-foreground"
        >
          ← 케이스 목록
        </button>
        <div className="flex items-center gap-2">
          {editing ? (
            <>
              <button
                onClick={() => {
                  setForm(tc);
                  setEditing(false);
                }}
                className="rounded-lg border border-card-border px-3 py-1.5 text-sm text-muted"
              >
                취소
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
              >
                {saving ? "저장 중..." : "저장"}
              </button>
            </>
          ) : (
            <button
              onClick={() => setEditing(true)}
              className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent-hover"
            >
              편집
            </button>
          )}
        </div>
      </div>

      <div className="space-y-6">
        {/* Header */}
        <div className="rounded-xl border border-card-border bg-card p-6">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-sm font-mono text-muted">#{tc.id}</span>
            <PriorityBadge priority={tc.priority} />
          </div>
          {editing ? (
            <input
              value={form.title ?? ""}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full text-xl font-bold !bg-background"
            />
          ) : (
            <h1 className="text-xl font-bold text-foreground">{tc.title}</h1>
          )}
          <div className="mt-4 flex gap-6 text-xs text-muted">
            <span>생성: {formatDateTime(tc.createdAt)}</span>
            <span>수정: {formatDateTime(tc.updatedAt)}</span>
          </div>
        </div>

        {/* Properties */}
        <div className="rounded-xl border border-card-border bg-card p-6">
          <h2 className="text-sm font-medium text-muted mb-4">속성</h2>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-muted mb-1">우선순위</label>
              {editing ? (
                <select
                  value={form.priority}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      priority: e.target.value as CasePriority,
                    })
                  }
                  className="w-full text-sm"
                >
                  {CASE_PRIORITIES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-sm">{tc.priority}</span>
              )}
            </div>
            <div>
              <label className="block text-xs text-muted mb-1">유형</label>
              {editing ? (
                <select
                  value={form.caseType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      caseType: e.target.value as CaseType,
                    })
                  }
                  className="w-full text-sm"
                >
                  {CASE_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-sm">{tc.caseType}</span>
              )}
            </div>
            <div>
              <label className="block text-xs text-muted mb-1">상태</label>
              {editing ? (
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as CaseStatus,
                    })
                  }
                  className="w-full text-sm"
                >
                  {CASE_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-sm">{tc.status}</span>
              )}
            </div>
          </div>
        </div>

        {/* Precondition */}
        <div className="rounded-xl border border-card-border bg-card p-6">
          <h2 className="text-sm font-medium text-muted mb-3">사전조건</h2>
          {editing ? (
            <textarea
              value={form.precondition ?? ""}
              onChange={(e) =>
                setForm({ ...form, precondition: e.target.value })
              }
              className="w-full"
              rows={3}
              placeholder="테스트 수행 전 필요한 조건..."
            />
          ) : (
            <p className="text-sm text-foreground whitespace-pre-wrap">
              {tc.precondition || "없음"}
            </p>
          )}
        </div>

        {/* Steps */}
        <div className="rounded-xl border border-card-border bg-card p-6">
          <h2 className="text-sm font-medium text-muted mb-3">테스트 스텝</h2>
          <CaseStepEditor
            steps={(editing ? form.steps : tc.steps) ?? []}
            onChange={(steps) => setForm({ ...form, steps })}
            readOnly={!editing}
          />
        </div>

        {/* Tags */}
        <div className="rounded-xl border border-card-border bg-card p-6">
          <h2 className="text-sm font-medium text-muted mb-3">태그</h2>
          {editing ? (
            <input
              value={(form.tags ?? []).join(", ")}
              onChange={(e) =>
                setForm({
                  ...form,
                  tags: e.target.value
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean),
                })
              }
              className="w-full text-sm"
              placeholder="쉼표로 구분 (예: 로그인, 결제, 중요)"
            />
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {tc.tags && tc.tags.length > 0 ? (
                tc.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs text-accent"
                  >
                    {tag}
                  </span>
                ))
              ) : (
                <span className="text-sm text-muted">없음</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
