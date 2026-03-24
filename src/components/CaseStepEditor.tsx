"use client";

import type { CaseStep } from "@/db/schema";

export default function CaseStepEditor({
  steps,
  onChange,
  readOnly = false,
}: {
  steps: CaseStep[];
  onChange: (steps: CaseStep[]) => void;
  readOnly?: boolean;
}) {
  function addStep() {
    onChange([
      ...steps,
      { order: steps.length + 1, action: "", expectedResult: "" },
    ]);
  }

  function updateStep(index: number, field: keyof CaseStep, value: string) {
    const updated = steps.map((s, i) =>
      i === index ? { ...s, [field]: value } : s,
    );
    onChange(updated);
  }

  function removeStep(index: number) {
    const updated = steps
      .filter((_, i) => i !== index)
      .map((s, i) => ({ ...s, order: i + 1 }));
    onChange(updated);
  }

  if (readOnly) {
    return (
      <div className="space-y-2">
        {steps.map((step, i) => (
          <div
            key={i}
            className="flex gap-3 rounded-lg border border-card-border bg-card p-3 text-sm"
          >
            <span className="shrink-0 text-muted font-mono">{step.order}.</span>
            <div className="flex-1 space-y-1">
              <p className="text-foreground">{step.action}</p>
              {step.expectedResult && (
                <p className="text-muted">예상: {step.expectedResult}</p>
              )}
              {step.data && (
                <p className="text-muted text-xs font-mono">
                  데이터: {step.data}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {steps.map((step, i) => (
        <div
          key={i}
          className="flex gap-2 items-start rounded-lg border border-card-border p-3"
        >
          <span className="shrink-0 text-muted font-mono text-sm mt-2">
            {step.order}.
          </span>
          <div className="flex-1 space-y-2">
            <input
              value={step.action}
              onChange={(e) => updateStep(i, "action", e.target.value)}
              placeholder="수행할 동작"
              className="w-full text-sm"
            />
            <input
              value={step.expectedResult}
              onChange={(e) => updateStep(i, "expectedResult", e.target.value)}
              placeholder="예상 결과"
              className="w-full text-sm"
            />
            <input
              value={step.data ?? ""}
              onChange={(e) => updateStep(i, "data", e.target.value)}
              placeholder="테스트 데이터 (선택)"
              className="w-full text-sm"
            />
          </div>
          <button
            onClick={() => removeStep(i)}
            className="text-muted hover:text-danger text-sm mt-2"
          >
            ×
          </button>
        </div>
      ))}
      <button
        onClick={addStep}
        className="w-full rounded-lg border border-dashed border-card-border py-2 text-sm text-muted hover:text-foreground hover:border-accent transition-colors"
      >
        + 스텝 추가
      </button>
    </div>
  );
}
