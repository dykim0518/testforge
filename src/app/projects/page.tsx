"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import EmptyState from "@/components/EmptyState";
import ConfirmDialog from "@/components/ConfirmDialog";
import { apiClient } from "@/lib/api-client";
import { formatDate } from "@/lib/format";

type Project = {
  id: number;
  name: string;
  code: string;
  description: string | null;
  isArchived: boolean;
  createdAt: string;
};

export default function ProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [form, setForm] = useState({ name: "", code: "", description: "" });
  const [loading, setLoading] = useState(true);

  const fetchProjects = useCallback(async () => {
    const data = await apiClient<Project[]>("/api/projects");
    setProjects(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await apiClient("/api/projects", { method: "POST", body: form });
    setForm({ name: "", code: "", description: "" });
    setShowCreate(false);
    fetchProjects();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await apiClient(`/api/projects/${deleteTarget.id}`, { method: "DELETE" });
    setDeleteTarget(null);
    fetchProjects();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold">프로젝트</h1>
          <button
            onClick={() => setShowCreate(true)}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
          >
            새 프로젝트
          </button>
        </div>

        {loading ? (
          <div className="text-center text-muted py-16">로딩 중...</div>
        ) : projects.length === 0 ? (
          <EmptyState
            title="프로젝트가 없습니다"
            description="첫 번째 프로젝트를 만들어보세요"
            action={
              <button
                onClick={() => setShowCreate(true)}
                className="rounded-lg bg-accent px-4 py-2 text-sm text-white hover:bg-accent-hover"
              >
                프로젝트 만들기
              </button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <div
                key={project.id}
                onClick={() => router.push(`/projects/${project.id}`)}
                className="group cursor-pointer rounded-xl border border-card-border bg-card p-5 transition-colors hover:bg-card-hover"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-mono text-accent">
                      {project.code}
                    </span>
                    <h3 className="mt-1 text-lg font-semibold text-foreground">
                      {project.name}
                    </h3>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(project);
                    }}
                    className="opacity-0 group-hover:opacity-100 text-muted hover:text-danger text-sm transition-all"
                  >
                    삭제
                  </button>
                </div>
                {project.description && (
                  <p className="mt-2 text-sm text-muted line-clamp-2">
                    {project.description}
                  </p>
                )}
                <p className="mt-3 text-xs text-muted">
                  생성: {formatDate(project.createdAt)}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Create Modal */}
        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setShowCreate(false)}
            />
            <div className="relative z-10 w-full max-w-md rounded-xl border border-card-border bg-card p-6">
              <h2 className="text-lg font-semibold">새 프로젝트</h2>
              <form onSubmit={handleCreate} className="mt-4 space-y-4">
                <div>
                  <label className="block text-sm text-muted mb-1">
                    프로젝트명 *
                  </label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full"
                    required
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm text-muted mb-1">
                    코드 * (예: MKS, AB)
                  </label>
                  <input
                    value={form.code}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        code: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-full font-mono"
                    maxLength={10}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-muted mb-1">설명</label>
                  <textarea
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                    className="w-full"
                    rows={3}
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreate(false)}
                    className="rounded-lg border border-card-border px-4 py-2 text-sm text-muted hover:text-foreground"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
                  >
                    생성
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <ConfirmDialog
          open={!!deleteTarget}
          title="프로젝트 삭제"
          description={`"${deleteTarget?.name}" 프로젝트를 삭제하시겠습니까?`}
          confirmLabel="삭제"
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </main>
    </div>
  );
}
