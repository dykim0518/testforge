"use client";

import { useState, useCallback, useRef } from "react";
import * as XLSX from "xlsx";

type FieldDef = {
  key: string;
  label: string;
  required?: boolean;
};

type ImportResult = {
  success: number;
  errors: string[];
};

type ExcelImportDialogProps = {
  open: boolean;
  onClose: () => void;
  fields: FieldDef[];
  onImport: (rows: Record<string, string>[]) => Promise<ImportResult>;
  title: string;
};

type Step = "upload" | "mapping" | "result";

export default function ExcelImportDialog({
  open,
  onClose,
  fields,
  onImport,
  title,
}: ExcelImportDialogProps) {
  const [step, setStep] = useState<Step>("upload");
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [sheetName, setSheetName] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [previewRows, setPreviewRows] = useState<string[][]>([]);
  const [allRows, setAllRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setStep("upload");
    setWorkbook(null);
    setSheetName("");
    setHeaders([]);
    setPreviewRows([]);
    setAllRows([]);
    setMapping({});
    setImporting(false);
    setImportResult(null);
    setDragOver(false);
    setFileName("");
  }, []);

  function handleClose() {
    reset();
    onClose();
  }

  function processFile(file: File) {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const data = new Uint8Array(e.target?.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: "array" });
      setWorkbook(wb);

      const firstSheet = wb.SheetNames[0];
      setSheetName(firstSheet);
      loadSheet(wb, firstSheet);
    };
    reader.readAsArrayBuffer(file);
  }

  function loadSheet(wb: XLSX.WorkBook, name: string) {
    const sheet = wb.Sheets[name];
    const json = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1 });

    if (json.length === 0) return;

    const hdrs = (json[0] ?? []).map((h) => String(h ?? "").trim());
    setHeaders(hdrs);

    const dataRows = json
      .slice(1)
      .filter((row) => row.some((cell) => cell !== undefined && cell !== ""));
    setAllRows(dataRows.map((row) => row.map((cell) => String(cell ?? ""))));
    setPreviewRows(
      dataRows.slice(0, 5).map((row) => row.map((cell) => String(cell ?? ""))),
    );

    // Auto-mapping by header name matching
    const autoMap: Record<string, string> = {};
    for (const field of fields) {
      const matchIndex = hdrs.findIndex(
        (h) =>
          h.toLowerCase() === field.key.toLowerCase() ||
          h.toLowerCase() === field.label.toLowerCase(),
      );
      if (matchIndex !== -1) {
        autoMap[field.key] = hdrs[matchIndex];
      }
    }
    setMapping(autoMap);
    setStep("mapping");
  }

  function handleSheetChange(name: string) {
    setSheetName(name);
    if (workbook) loadSheet(workbook, name);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  }

  function updateMapping(fieldKey: string, excelColumn: string) {
    setMapping((prev) => {
      const next = { ...prev };
      if (excelColumn === "") {
        delete next[fieldKey];
      } else {
        next[fieldKey] = excelColumn;
      }
      return next;
    });
  }

  function getValidationErrors(): string[] {
    const errors: string[] = [];
    for (const field of fields) {
      if (field.required && !mapping[field.key]) {
        errors.push(`"${field.label}" 필드는 필수입니다`);
      }
    }
    return errors;
  }

  async function handleImport() {
    const errors = getValidationErrors();
    if (errors.length > 0) {
      setImportResult({ success: 0, errors });
      setStep("result");
      return;
    }

    setImporting(true);

    // Convert rows using mapping
    const mappedRows: Record<string, string>[] = allRows.map((row) => {
      const obj: Record<string, string> = {};
      for (const field of fields) {
        const excelCol = mapping[field.key];
        if (excelCol) {
          const colIndex = headers.indexOf(excelCol);
          if (colIndex !== -1) {
            obj[field.key] = row[colIndex] ?? "";
          }
        }
      }
      return obj;
    });

    // Filter out empty rows (all values empty)
    const validRows = mappedRows.filter((row) =>
      Object.values(row).some((v) => v.trim() !== ""),
    );

    const result = await onImport(validRows);
    setImportResult(result);
    setImporting(false);
    setStep("result");
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={handleClose} />
      <div className="relative z-10 w-full max-w-3xl max-h-[80vh] overflow-y-auto rounded-xl border border-card-border bg-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-foreground">{title}</h3>
          <button
            onClick={handleClose}
            className="text-muted hover:text-foreground text-xl leading-none"
          >
            ×
          </button>
        </div>

        {/* Step indicator */}
        <div className="flex gap-2 mb-6">
          {(["upload", "mapping", "result"] as const).map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium ${
                  step === s
                    ? "bg-accent text-white"
                    : i < ["upload", "mapping", "result"].indexOf(step)
                      ? "bg-success/20 text-success"
                      : "bg-card-hover text-muted"
                }`}
              >
                {i + 1}
              </div>
              <span
                className={`text-sm ${step === s ? "text-foreground font-medium" : "text-muted"}`}
              >
                {s === "upload"
                  ? "파일 선택"
                  : s === "mapping"
                    ? "컬럼 매핑"
                    : "결과"}
              </span>
              {i < 2 && <div className="w-8 h-px bg-card-border mx-1" />}
            </div>
          ))}
        </div>

        {/* Step 1: File upload */}
        {step === "upload" && (
          <div>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer rounded-xl border-2 border-dashed p-12 text-center transition-colors ${
                dragOver
                  ? "border-accent bg-accent/5"
                  : "border-card-border hover:border-accent/50"
              }`}
            >
              <div className="text-3xl mb-3">📄</div>
              <p className="text-foreground font-medium mb-1">
                엑셀 파일을 드래그하거나 클릭하여 선택
              </p>
              <p className="text-sm text-muted">.xlsx, .xls, .csv 파일 지원</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>
        )}

        {/* Step 2: Column mapping */}
        {step === "mapping" && (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="text-sm text-muted">파일: {fileName}</span>
              {workbook && workbook.SheetNames.length > 1 && (
                <select
                  value={sheetName}
                  onChange={(e) => handleSheetChange(e.target.value)}
                  className="text-sm"
                >
                  {workbook.SheetNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              )}
              <span className="text-sm text-muted ml-auto">
                {allRows.length}행 감지
              </span>
            </div>

            {/* Mapping table */}
            <div className="rounded-lg border border-card-border overflow-hidden mb-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-card-border bg-card">
                    <th className="px-4 py-2.5 text-left text-muted font-medium">
                      TestForge 필드
                    </th>
                    <th className="px-4 py-2.5 text-left text-muted font-medium">
                      엑셀 컬럼
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {fields.map((field) => (
                    <tr key={field.key} className="border-b border-card-border">
                      <td className="px-4 py-2.5 text-foreground">
                        {field.label}
                        {field.required && (
                          <span className="text-danger ml-1">*</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <select
                          value={mapping[field.key] ?? ""}
                          onChange={(e) =>
                            updateMapping(field.key, e.target.value)
                          }
                          className="w-full text-sm"
                        >
                          <option value="">-- 선택 안 함 --</option>
                          {headers.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Preview */}
            {previewRows.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-muted mb-2">
                  미리보기 (상위 5행)
                </h4>
                <div className="overflow-x-auto rounded-lg border border-card-border">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-card-border bg-card">
                        {fields
                          .filter((f) => mapping[f.key])
                          .map((f) => (
                            <th
                              key={f.key}
                              className="px-3 py-2 text-left text-muted font-medium whitespace-nowrap"
                            >
                              {f.label}
                            </th>
                          ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((row, ri) => (
                        <tr key={ri} className="border-b border-card-border">
                          {fields
                            .filter((f) => mapping[f.key])
                            .map((f) => {
                              const colIndex = headers.indexOf(mapping[f.key]);
                              return (
                                <td
                                  key={f.key}
                                  className="px-3 py-2 text-foreground whitespace-nowrap max-w-48 truncate"
                                >
                                  {colIndex !== -1 ? (row[colIndex] ?? "") : ""}
                                </td>
                              );
                            })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex justify-between mt-6">
              <button
                onClick={() => {
                  reset();
                }}
                className="rounded-lg border border-card-border px-4 py-2 text-sm text-muted hover:text-foreground transition-colors"
              >
                뒤로
              </button>
              <button
                onClick={handleImport}
                disabled={importing}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors disabled:opacity-50"
              >
                {importing ? "처리 중..." : `${allRows.length}건 등록`}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Result */}
        {step === "result" && importResult && (
          <div>
            <div className="rounded-lg border border-card-border p-6 text-center mb-4">
              {importResult.success > 0 && (
                <div className="mb-3">
                  <span className="text-3xl">✅</span>
                  <p className="text-foreground font-medium mt-2">
                    {importResult.success}건 등록 완료
                  </p>
                </div>
              )}
              {importResult.errors.length > 0 && (
                <div className={importResult.success > 0 ? "mt-4" : ""}>
                  <span className="text-3xl">
                    {importResult.success === 0 ? "❌" : "⚠️"}
                  </span>
                  <p className="text-danger font-medium mt-2">
                    {importResult.errors.length}건 오류
                  </p>
                  <ul className="mt-3 text-sm text-left text-muted space-y-1 max-h-40 overflow-y-auto">
                    {importResult.errors.map((err, i) => (
                      <li key={i} className="text-danger/80">
                        {err}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                onClick={handleClose}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
              >
                닫기
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
