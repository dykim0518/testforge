"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useParams } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import { apiClient } from "@/lib/api-client";

type Project = {
  id: number;
  name: string;
  code: string;
};

const SIDEBAR_ITEMS = [
  { href: "", label: "대시보드", icon: "□" },
  { href: "/cases", label: "테스트 케이스", icon: "☰" },
  { href: "/runs", label: "테스트 실행", icon: "▶" },
  { href: "/reports", label: "리포트", icon: "◎" },
  { href: "/settings", label: "설정", icon: "⚙" },
];

export default function ProjectLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const pathname = usePathname();
  const projectId = params.projectId as string;
  const [project, setProject] = useState<Project | null>(null);

  useEffect(() => {
    apiClient<Project>(`/api/projects/${projectId}`).then(setProject);
  }, [projectId]);

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <div className="flex flex-1">
        <aside className="w-56 shrink-0 border-r border-card-border bg-card/50 p-4">
          {project && (
            <div className="mb-4 px-2">
              <span className="text-xs font-mono text-accent">
                {project.code}
              </span>
              <h2 className="text-sm font-semibold text-foreground truncate">
                {project.name}
              </h2>
            </div>
          )}
          <nav className="space-y-1">
            {SIDEBAR_ITEMS.map((item) => {
              const href = `/projects/${projectId}${item.href}`;
              const isActive =
                item.href === ""
                  ? pathname === href
                  : pathname.startsWith(href);

              return (
                <Link
                  key={item.href}
                  href={href}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? "bg-accent/10 text-accent"
                      : "text-muted hover:text-foreground hover:bg-card-hover"
                  }`}
                >
                  <span className="text-base">{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
