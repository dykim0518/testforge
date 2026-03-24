"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import FolderTree from "@/components/FolderTree";
import { PriorityBadge } from "@/components/StatusBadge";
import EmptyState from "@/components/EmptyState";
import ConfirmDialog from "@/components/ConfirmDialog";
import ExcelImportDialog from "@/components/ExcelImportDialog";
import { apiClient } from "@/lib/api-client";
import type { CasePriority } from "@/lib/constants";
import type { CaseStep } from "@/db/schema";

type Folder = {
  id: number;
  name: string;
  parentId: number | null;
  sortOrder: number;
};

type TestCase = {
  id: number;
  title: string;
  priority: CasePriority;
  caseType: string;
  status: string;
  folderId: number | null;
  steps: CaseStep[];
  tags: string[];
};

export default function CasesPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.projectId as string;

  const [folders, setFolders] = useState<Folder[]>([]);
  const [cases, setCases] = useState<TestCase[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<number | null>(null);
  const [selectedCases, setSelectedCases] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [showImport, setShowImport] = useState(false);

  const fetchFolders = useCallback(async () => {
    const data = await apiClient<Folder[]>(
      `/api/projects/${projectId}/folders`,
    );
    setFolders(data);
  }, [projectId]);

  const fetchCases = useCallback(async () => {
    const params = new URLSearchParams();
    if (selectedFolder !== null) {
      params.set("folderId", String(selectedFolder));
    }
    if (search) params.set("search", search);

    const data = await apiClient<TestCase[]>(
      `/api/projects/${projectId}/cases?${params}`,
    );
    setCases(data);
    setLoading(false);
  }, [projectId, selectedFolder, search]);

  useEffect(() => {
    fetchFolders();
  }, [fetchFolders]);

  useEffect(() => {
    setLoading(true);
    fetchCases();
  }, [fetchCases]);

  async function handleCreateFolder(parentId: number | null) {
    const name = prompt("폴더 이름:");
    if (!name) return;
    await apiClient(`/api/projects/${projectId}/folders`, {
      method: "POST",
      body: { name, parentId },
    });
    fetchFolders();
  }

  async function handleRenameFolder(id: number, name: string) {
    await apiClient(`/api/projects/${projectId}/folders/${id}`, {
      method: "PATCH",
      body: { name },
    });
    fetchFolders();
  }

  async function handleDeleteFolder(id: number) {
    await apiClient(`/api/projects/${projectId}/folders/${id}`, {
      method: "DELETE",
    });
    if (selectedFolder === id) setSelectedFolder(null);
    fetchFolders();
  }

  async function handleQuickCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await apiClient(`/api/projects/${projectId}/cases`, {
      method: "POST",
      body: { title: newTitle.trim(), folderId: selectedFolder },
    });
    setNewTitle("");
    setShowCreate(false);
    fetchCases();
  }

  async function handleBulkDelete() {
    if (!deleteTarget && selectedCases.size === 0) return;
    const ids = deleteTarget ? [deleteTarget] : Array.from(selectedCases);
    await apiClient(`/api/projects/${projectId}/cases/bulk`, {
      method: "POST",
      body: { action: "delete", caseIds: ids },
    });
    setSelectedCases(new Set());
    setDeleteTarget(null);
    fetchCases();
  }

  function toggleCase(id: number) {
    const next = new Set(selectedCases);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedCases(next);
  }

  function toggleAll() {
    if (selectedCases.size === cases.length) {
      setSelectedCases(new Set());
    } else {
      setSelectedCases(new Set(cases.map((c) => c.id)));
    }
  }

  const caseImportFields = [
    { key: "title", label: "제목", required: true },
    { key: "priority", label: "우선순위" },
    { key: "caseType", label: "유형" },
    { key: "status", label: "상태" },
    { key: "precondition", label: "사전조건" },
    { key: "tags", label: "태그" },
  ];

  async function handleCaseImport(rows: Record<string, string>[]) {
    const result = await apiClient<{ success: number; errors: string[] }>(
      `/api/projects/${projectId}/cases/import`,
      {
        method: "POST",
        body: { cases: rows },
      },
    );
    if (result.success > 0) fetchCases();
    return result;
  }

  return (
    <div className="flex gap-6 h-[calc(100vh-8rem)]">
      {/* Folder sidebar */}
      <div className="w-56 shrink-0 overflow-y-auto rounded-xl border border-card-border bg-card p-3">
        <FolderTree
          folders={folders}
          selectedFolderId={selectedFolder}
          onSelectFolder={setSelectedFolder}
          onCreateFolder={handleCreateFolder}
          onRenameFolder={handleRenameFolder}
          onDeleteFolder={handleDeleteFolder}
        />
      </div>

      {/* Cases list */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center gap-3 mb-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="케이스 검색..."
            className="flex-1"
          />
          <button
            onClick={() => setShowImport(true)}
            className="shrink-0 rounded-lg border border-card-border px-4 py-2 text-sm text-muted hover:text-foreground transition-colors"
          >
            엑셀 업로드
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="shrink-0 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
          >
            새 케이스
          </button>
        </div>

        {/* Bulk action bar */}
        {selectedCases.size > 0 && (
          <div className="flex items-center gap-3 mb-3 rounded-lg bg-card border border-card-border px-4 py-2">
            <span className="text-sm text-muted">
              {selectedCases.size}개 선택
            </span>
            <button
              onClick={() => setDeleteTarget(-1)}
              className="text-sm text-danger hover:text-danger/80"
            >
              삭제
            </button>
          </div>
        )}

        {/* Quick create */}
        {showCreate && (
          <form onSubmit={handleQuickCreate} className="flex gap-2 mb-3">
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="케이스 제목..."
              className="flex-1"
              autoFocus
            />
            <button
              type="submit"
              className="rounded-lg bg-accent px-3 py-2 text-sm text-white"
            >
              추가
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-lg border border-card-border px-3 py-2 text-sm text-muted"
            >
              취소
            </button>
          </form>
        )}

        {loading ? (
          <div className="text-center text-muted py-16">로딩 중...</div>
        ) : cases.length === 0 ? (
          <EmptyState
            title="테스트 케이스가 없습니다"
            description="새 케이스를 추가해보세요"
            action={
              <button
                onClick={() => setShowCreate(true)}
                className="rounded-lg bg-accent px-4 py-2 text-sm text-white"
              >
                케이스 추가
              </button>
            }
          />
        ) : (
          <div className="flex-1 overflow-y-auto rounded-xl border border-card-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-card-border bg-card text-left">
                  <th className="w-10 px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={
                        selectedCases.size === cases.length && cases.length > 0
                      }
                      onChange={toggleAll}
                      className="rounded"
                    />
                  </th>
                  <th className="px-3 py-2.5 text-muted font-medium">ID</th>
                  <th className="px-3 py-2.5 text-muted font-medium">제목</th>
                  <th className="px-3 py-2.5 text-muted font-medium">
                    우선순위
                  </th>
                  <th className="px-3 py-2.5 text-muted font-medium">유형</th>
                  <th className="px-3 py-2.5 text-muted font-medium">상태</th>
                  <th className="w-10"></th>
                </tr>
              </thead>
              <tbody>
                {cases.map((tc) => (
                  <tr
                    key={tc.id}
                    className="border-b border-card-border hover:bg-card-hover cursor-pointer transition-colors"
                    onClick={() =>
                      router.push(`/projects/${projectId}/cases/${tc.id}`)
                    }
                  >
                    <td
                      className="px-3 py-2.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={selectedCases.has(tc.id)}
                        onChange={() => toggleCase(tc.id)}
                        className="rounded"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-muted font-mono">
                      #{tc.id}
                    </td>
                    <td className="px-3 py-2.5 text-foreground font-medium">
                      {tc.title}
                    </td>
                    <td className="px-3 py-2.5">
                      <PriorityBadge priority={tc.priority} />
                    </td>
                    <td className="px-3 py-2.5 text-muted">{tc.caseType}</td>
                    <td className="px-3 py-2.5 text-muted">{tc.status}</td>
                    <td
                      className="px-3 py-2.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => setDeleteTarget(tc.id)}
                        className="text-muted hover:text-danger text-xs"
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="케이스 삭제"
        description={
          deleteTarget === -1
            ? `${selectedCases.size}개의 케이스를 삭제하시겠습니까?`
            : "이 케이스를 삭제하시겠습니까?"
        }
        confirmLabel="삭제"
        onConfirm={handleBulkDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ExcelImportDialog
        open={showImport}
        onClose={() => setShowImport(false)}
        fields={caseImportFields}
        onImport={handleCaseImport}
        title="엑셀로 케이스 일괄 등록"
      />
    </div>
  );
}
