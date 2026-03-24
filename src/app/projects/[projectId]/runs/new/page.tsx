"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiClient } from "@/lib/api-client";
import { PriorityBadge } from "@/components/StatusBadge";
import type { CasePriority } from "@/lib/constants";
import type { CaseStep } from "@/db/schema";

type TestCase = {
  id: number;
  title: string;
  priority: CasePriority;
  caseType: string;
  status: string;
  steps: CaseStep[];
};

export default function NewRunPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.projectId as string;

  const [cases, setCases] = useState<TestCase[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [environment, setEnvironment] = useState("");
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchCases = useCallback(async () => {
    const data = await apiClient<TestCase[]>(
      `/api/projects/${projectId}/cases`,
    );
    setCases(data.filter((c) => c.status === "active"));
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    fetchCases();
  }, [fetchCases]);

  function toggleCase(id: number) {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  }

  function toggleAll() {
    if (selectedIds.size === cases.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(cases.map((c) => c.id)));
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (selectedIds.size === 0) return;
    setCreating(true);

    const run = await apiClient<{ id: number }>(
      `/api/projects/${projectId}/runs`,
      {
        method: "POST",
        body: {
          name,
          description: description || null,
          environment: environment || null,
          caseIds: Array.from(selectedIds),
        },
      },
    );

    router.push(`/projects/${projectId}/runs/${run.id}`);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <button
          onClick={() => router.push(`/projects/${projectId}/runs`)}
          className="text-sm text-muted hover:text-foreground"
        >
          ← 실행 목록
        </button>
        <h1 className="mt-2 text-2xl font-bold">새 테스트 실행</h1>
      </div>

      <form onSubmit={handleCreate} className="space-y-6">
        <div className="rounded-xl border border-card-border bg-card p-6 space-y-4">
          <div>
            <label className="block text-sm text-muted mb-1">실행 이름 *</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full"
              placeholder="예: Sprint 42 회귀 테스트"
              required
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm text-muted mb-1">설명</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full"
              rows={2}
              placeholder="실행에 대한 설명..."
            />
          </div>
          <div>
            <label className="block text-sm text-muted mb-1">환경</label>
            <input
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              className="w-full"
              placeholder="예: Production, Staging, Chrome 120"
            />
          </div>
        </div>

        <div className="rounded-xl border border-card-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">
              테스트 케이스 선택 ({selectedIds.size}/{cases.length})
            </h2>
            <button
              type="button"
              onClick={toggleAll}
              className="text-sm text-accent hover:text-accent-hover"
            >
              {selectedIds.size === cases.length ? "전체 해제" : "전체 선택"}
            </button>
          </div>

          {loading ? (
            <div className="text-center text-muted py-8">로딩 중...</div>
          ) : cases.length === 0 ? (
            <p className="text-sm text-muted text-center py-8">
              활성 상태의 테스트 케이스가 없습니다
            </p>
          ) : (
            <div className="space-y-1 max-h-96 overflow-y-auto">
              {cases.map((tc) => (
                <label
                  key={tc.id}
                  className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-card-hover cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.has(tc.id)}
                    onChange={() => toggleCase(tc.id)}
                    className="rounded"
                  />
                  <span className="text-xs text-muted font-mono">#{tc.id}</span>
                  <span className="flex-1 text-sm text-foreground">
                    {tc.title}
                  </span>
                  <PriorityBadge priority={tc.priority} />
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => router.push(`/projects/${projectId}/runs`)}
            className="rounded-lg border border-card-border px-4 py-2 text-sm text-muted"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={creating || selectedIds.size === 0 || !name}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
          >
            {creating ? "생성 중..." : `실행 생성 (${selectedIds.size}건)`}
          </button>
        </div>
      </form>
    </div>
  );
}
