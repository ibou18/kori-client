"use client";

import { GenericModal } from "@/app/components/GenericModal";
import { useImportMetaLeads } from "@/app/data/hooks";
import type { MetaImportReport } from "@/app/data/services";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { AlertTriangle, CheckCircle2, FileUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { toast } from "sonner";

/**
 * Import des leads des formulaires instantanés Meta (export CSV du Gestionnaire
 * de publicités). Deux temps : aperçu sans écriture, puis import confirmé.
 * Règles de fusion : kori-server docs/PROSPECTS_META.md.
 */

const OUTCOME_CLASSES: Record<MetaImportReport["rows"][number]["outcome"], string> = {
  created: "bg-emerald-100 text-emerald-800",
  merged: "bg-blue-100 text-blue-800",
  duplicate: "bg-gray-100 text-gray-700",
  converted: "bg-purple-100 text-purple-800",
  invalid: "bg-red-100 text-red-800",
};

const KNOWN_REASONS = ["EMAIL_MISSING", "EMAIL_INVALID"] as const;

function Summary({ report }: { report: MetaImportReport }) {
  const t = useTranslations("admin.metaImport.summary");
  const items = [
    { label: t("total"), value: report.total },
    { label: t("created"), value: report.created },
    { label: t("merged"), value: report.merged },
    { label: t("duplicates"), value: report.duplicates },
    { label: t("alreadyCustomers"), value: report.alreadyCustomers },
    { label: t("invalid"), value: report.invalid },
  ];
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
      {items.map((item) => (
        <div key={item.label} className="rounded-lg bg-gray-50 p-3 text-center">
          <p className="text-xl font-semibold tabular-nums">{item.value}</p>
          <p className="text-xs text-gray-500">{item.label}</p>
        </div>
      ))}
    </div>
  );
}

export function MetaImportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("admin.metaImport");
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [startNurture, setStartNurture] = useState(true);
  const [preview, setPreview] = useState<MetaImportReport | null>(null);
  const [result, setResult] = useState<MetaImportReport | null>(null);
  const importMutation = useImportMetaLeads();

  const reset = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const analyze = async (selected: File) => {
    setFile(selected);
    setPreview(null);
    setResult(null);
    const report = await importMutation.mutateAsync({
      file: selected,
      dryRun: true,
      startNurture,
    });
    setPreview(report);
  };

  const confirmImport = async () => {
    if (!file) return;
    const report = await importMutation.mutateAsync({ file, dryRun: false, startNurture });
    setResult(report);
    setPreview(null);
    toast.success(t("success", { created: report.created, merged: report.merged }));
  };

  const report = result ?? preview;
  const toWrite = preview ? preview.created + preview.merged + preview.alreadyCustomers : 0;

  return (
    <GenericModal
      open={open}
      onOpenChange={handleOpenChange}
      title={t("title")}
      description={t("description")}
      size="2xl"
    >
      <div className="space-y-5">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {t("warning")}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.tsv,.txt,text/csv"
            className="hidden"
            onChange={(e) => {
              const selected = e.target.files?.[0];
              if (selected) void analyze(selected);
            }}
          />
          <Button
            variant="outline"
            onClick={() => inputRef.current?.click()}
            disabled={importMutation.isPending}
          >
            <FileUp className="mr-2 h-4 w-4" />
            {file ? t("chooseOther") : t("chooseFile")}
          </Button>
          {file && <span className="text-sm text-gray-600">{file.name}</span>}
        </div>

        <div className="flex items-start gap-3">
          <input
            id="start-nurture"
            type="checkbox"
            className="mt-1 h-4 w-4 accent-[#53745D]"
            checked={startNurture}
            onChange={(e) => setStartNurture(e.target.checked)}
            disabled={importMutation.isPending || Boolean(result)}
          />
          <Label htmlFor="start-nurture" className="text-sm font-normal leading-snug">
            {t("startNurture")}
            <span className="block text-xs text-gray-500">{t("startNurtureHint")}</span>
          </Label>
        </div>

        {importMutation.isPending && (
          <p className="text-sm text-gray-500">
            {preview ? t("importing") : t("analyzing")}
          </p>
        )}

        {report && (
          <div className="space-y-4">
            {result ? (
              <p className="flex items-center gap-2 text-sm font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {t("done")}
                {result.nurtureStarted > 0 &&
                  ` · ${t("doneNurture", { count: result.nurtureStarted })}`}
              </p>
            ) : (
              <p className="flex items-center gap-2 text-sm text-gray-700">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                {t("preview")}
                {startNurture &&
                  report.nurtureStarted > 0 &&
                  ` ${t("previewNurture", { count: report.nurtureStarted })}`}
              </p>
            )}

            <Summary report={report} />

            {report.total > 0 && report.created + report.merged + report.duplicates === 0 &&
              report.alreadyCustomers === 0 && (
                <p className="text-sm text-red-700">
                  {t("noRows", { headers: report.headers.join(", ") })}
                </p>
              )}

            <div className="max-h-72 overflow-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-gray-50 text-left text-xs text-gray-500">
                  <tr>
                    <th className="px-3 py-2">{t("columns.row")}</th>
                    <th className="px-3 py-2">{t("columns.name")}</th>
                    <th className="px-3 py-2">{t("columns.email")}</th>
                    <th className="px-3 py-2">{t("columns.campaign")}</th>
                    <th className="px-3 py-2">{t("columns.outcome")}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row) => {
                    const knownReason = KNOWN_REASONS.find((r) => r === row.reason);
                    return (
                      <tr key={row.row} className="border-t">
                        <td className="px-3 py-1.5 tabular-nums text-gray-500">{row.row}</td>
                        <td className="px-3 py-1.5">{row.name || "—"}</td>
                        <td className="px-3 py-1.5">{row.email || "—"}</td>
                        <td className="max-w-[160px] truncate px-3 py-1.5 text-gray-600">
                          {row.campaign || "—"}
                        </td>
                        <td className="px-3 py-1.5">
                          <Badge className={OUTCOME_CLASSES[row.outcome]}>
                            {t(`outcomes.${row.outcome}`)}
                          </Badge>
                          {row.reason && (
                            <span className="ml-2 text-xs text-gray-500">
                              {knownReason ? t(`reasons.${knownReason}`) : row.reason}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2">
              {result ? (
                <Button onClick={() => handleOpenChange(false)}>{t("close")}</Button>
              ) : (
                <>
                  <Button variant="outline" onClick={() => handleOpenChange(false)}>
                    {t("cancel")}
                  </Button>
                  <Button
                    onClick={confirmImport}
                    disabled={importMutation.isPending || toWrite === 0}
                    className="bg-[#53745D] hover:bg-[#3d5a46]"
                  >
                    {t("confirm", { count: toWrite })}
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </GenericModal>
  );
}
