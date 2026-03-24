"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import { apiClient } from "@/lib/api-client";

type TrendData = {
  date: string;
  passed: number;
  failed: number;
  blocked: number;
  total: number;
  passRate: number;
};

type RunData = {
  id: number;
  name: string;
  status: string;
  passedCount: number;
  failedCount: number;
  blockedCount: number;
  skippedCount: number;
  untestedCount: number;
  createdAt: string;
};

type TrendsResponse = {
  trends: TrendData[];
  runs: RunData[];
};

export default function ReportsPage() {
  const params = useParams();
  const projectId = params.projectId as string;
  const [days, setDays] = useState(30);
  const [data, setData] = useState<TrendsResponse | null>(null);

  useEffect(() => {
    apiClient<TrendsResponse>(
      `/api/projects/${projectId}/reports/trends?days=${days}`,
    ).then(setData);
  }, [projectId, days]);

  if (!data) {
    return <div className="text-center text-muted py-16">로딩 중...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">리포트</h1>
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="text-sm"
        >
          <option value={7}>최근 7일</option>
          <option value={14}>최근 14일</option>
          <option value={30}>최근 30일</option>
          <option value={90}>최근 90일</option>
        </select>
      </div>

      {data.trends.length === 0 ? (
        <div className="rounded-xl border border-card-border bg-card p-8 text-center text-muted">
          해당 기간에 테스트 실행 데이터가 없습니다
        </div>
      ) : (
        <>
          {/* Pass rate trend */}
          <div className="rounded-xl border border-card-border bg-card p-6">
            <h2 className="text-sm font-medium text-muted mb-4">통과율 추이</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.trends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a2d3a" />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: "#6b7280", fontSize: 12 }}
                    tickFormatter={(v) => v.slice(5)}
                  />
                  <YAxis
                    tick={{ fill: "#6b7280", fontSize: 12 }}
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1a1d27",
                      border: "1px solid #2a2d3a",
                      borderRadius: "8px",
                      color: "#e4e5e9",
                    }}
                    formatter={(value) => [`${value}%`, "통과율"]}
                  />
                  <Line
                    type="monotone"
                    dataKey="passRate"
                    stroke="#22c55e"
                    strokeWidth={2}
                    dot={{ fill: "#22c55e", r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Result distribution by run */}
          <div className="rounded-xl border border-card-border bg-card p-6">
            <h2 className="text-sm font-medium text-muted mb-4">
              실행별 결과 분포
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.runs.slice(-10)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a2d3a" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "#6b7280", fontSize: 11 }}
                    interval={0}
                    angle={-20}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis tick={{ fill: "#6b7280", fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1a1d27",
                      border: "1px solid #2a2d3a",
                      borderRadius: "8px",
                      color: "#e4e5e9",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, color: "#6b7280" }} />
                  <Bar
                    dataKey="passedCount"
                    name="통과"
                    fill="#22c55e"
                    stackId="a"
                  />
                  <Bar
                    dataKey="failedCount"
                    name="실패"
                    fill="#ef4444"
                    stackId="a"
                  />
                  <Bar
                    dataKey="blockedCount"
                    name="차단"
                    fill="#f59e0b"
                    stackId="a"
                  />
                  <Bar
                    dataKey="skippedCount"
                    name="건너뜀"
                    fill="#6b7280"
                    stackId="a"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
