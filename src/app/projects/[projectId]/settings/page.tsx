"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import ConfirmDialog from "@/components/ConfirmDialog";
import { apiClient } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";

type Project = {
  id: number;
  name: string;
  code: string;
  description: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
};

export default function SettingsPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.projectId as string;
  const [project, setProject] = useState<Project | null>(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [saving, setSaving] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  useEffect(() => {
    apiClient<Project>(`/api/projects/${projectId}`).then((p) => {
      setProject(p);
      setForm({ name: p.name, description: p.description ?? "" });
    });
  }, [projectId]);

  async function handleSave() {
    setSaving(true);
    const updated = await apiClient<Project>(`/api/projects/${projectId}`, {
      method: "PATCH",
      body: {
        name: form.name,
        description: form.description || null,
      },
    });
    setProject(updated);
    setSaving(false);
  }

  async function handleDelete() {
    await apiClient(`/api/projects/${projectId}`, { method: "DELETE" });
    router.push("/projects");
  }

  async function handleArchiveToggle() {
    const updated = await apiClient<Project>(`/api/projects/${projectId}`, {
      method: "PATCH",
      body: { isArchived: !project?.isArchived },
    });
    setProject(updated);
  }

  if (!project) {
    return <div className="text-center text-muted py-16">로딩 중...</div>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">프로젝트 설정</h1>

      <div className="rounded-xl border border-card-border bg-card p-6 space-y-4">
        <div>
          <label className="block text-sm text-muted mb-1">프로젝트명</label>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full"
          />
        </div>
        <div>
          <label className="block text-sm text-muted mb-1">코드</label>
          <input
            value={project.code}
            disabled
            className="w-full opacity-50 cursor-not-allowed"
          />
          <p className="mt-1 text-xs text-muted">코드는 변경할 수 없습니다</p>
        </div>
        <div>
          <label className="block text-sm text-muted mb-1">설명</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full"
            rows={3}
          />
        </div>
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
          >
            {saving ? "저장 중..." : "저장"}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-card-border bg-card p-6">
        <h2 className="text-sm font-medium text-muted mb-2">정보</h2>
        <div className="space-y-1 text-sm">
          <p>
            <span className="text-muted">생성:</span>{" "}
            {formatDateTime(project.createdAt)}
          </p>
          <p>
            <span className="text-muted">수정:</span>{" "}
            {formatDateTime(project.updatedAt)}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-card-border bg-card p-6 space-y-4">
        <h2 className="text-sm font-medium text-muted">위험 구역</h2>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">프로젝트 보관</p>
            <p className="text-xs text-muted">
              보관된 프로젝트는 목록에서 숨겨집니다
            </p>
          </div>
          <button
            onClick={handleArchiveToggle}
            className="rounded-lg border border-card-border px-3 py-1.5 text-sm text-muted hover:text-foreground"
          >
            {project.isArchived ? "보관 해제" : "보관"}
          </button>
        </div>

        <div className="flex items-center justify-between border-t border-card-border pt-4">
          <div>
            <p className="text-sm font-medium text-danger">프로젝트 삭제</p>
            <p className="text-xs text-muted">이 작업은 되돌릴 수 없습니다</p>
          </div>
          <button
            onClick={() => setShowDelete(true)}
            className="rounded-lg bg-danger px-3 py-1.5 text-sm text-white hover:bg-danger/80"
          >
            삭제
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={showDelete}
        title="프로젝트 삭제"
        description={`"${project.name}" 프로젝트와 모든 데이터를 삭제하시겠습니까?`}
        confirmLabel="삭제"
        onConfirm={handleDelete}
        onCancel={() => setShowDelete(false)}
      />
    </div>
  );
}
