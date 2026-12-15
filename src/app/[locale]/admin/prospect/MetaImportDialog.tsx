"use client";

import { GenericModal } from "@/app/components/GenericModal";
import { useImportMetaLeads } from "@/app/data/hooks";
import type { MetaImportReport } from "@/app/data/services";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { AlertTriangle, CheckCircle2, FileUp } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

/**
 * Import des leads des formulaires instantanés Meta (export CSV du Gestionnaire
 * de publicités). Deux temps : aperçu sans écriture, puis import confirmé.
 * Règles de fusion : kori-server docs/PROSPECTS_META.md.
 */

const OUTCOME_LABELS: Record<
  MetaImportReport["rows"][number]["outcome"],
  { label: string; className: string }
> = {
  created: { label: "Nouveau", className: "bg-emerald-100 text-emerald-800" },
  merged: { label: "Fusionné", className: "bg-blue-100 text-blue-800" },
  duplicate: { label: "Déjà importé", className: "bg-gray-100 text-gray-700" },
  converted: { label: "Déjà client", className: "bg-purple-100 text-purple-800" },
  invalid: { label: "Invalide", className: "bg-red-100 text-red-800" },
};

const REASON_LABELS: Record<string, string> = {
  EMAIL_MISSING: "email manquant",
  EMAIL_INVALID: "email invalide",
};

function Summary({ report }: { report: MetaImportReport }) {
  const items = [
    { label: "Lignes", value: report.total },
    { label: "Nouveaux", value: report.created },
    { label: "Fusionnés", value: report.merged },
    { label: "Déjà importés", value: report.duplicates },
    { label: "Déjà clients", value: report.alreadyCustomers },
    { label: "Invalides", value: report.invalid },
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
    toast.success(
      `${report.created} nouveaux prospects, ${report.merged} fiches complétées`,
    );
  };

  const report = result ?? preview;
  const toWrite = preview ? preview.created + preview.merged + preview.alreadyCustomers : 0;

  return (
    <GenericModal
      open={open}
      onOpenChange={handleOpenChange}
      title="Importer des leads Meta"
      description="Export CSV d'un formulaire instantané (Gestionnaire de publicités → Formulaires → Télécharger)."
      size="2xl"
    >
      <div className="space-y-5">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Meta ne garde les leads téléchargeables que 90 jours : exportez chaque formulaire
          sans attendre. Un même fichier peut être réimporté sans créer de doublon.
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
            {file ? "Choisir un autre fichier" : "Choisir un fichier CSV"}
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
            Démarrer les relances automatiques (J0, J1, J3, J7) pour les nouveaux prospects.
            <span className="block text-xs text-gray-500">
              Les leads de plus de 90 jours et les salons déjà inscrits ne sont jamais relancés.
            </span>
          </Label>
        </div>

        {importMutation.isPending && (
          <p className="text-sm text-gray-500">
            {preview ? "Import en cours…" : "Analyse du fichier…"}
          </p>
        )}

        {report && (
          <div className="space-y-4">
            {result ? (
              <p className="flex items-center gap-2 text-sm font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Import terminé
                {result.nurtureStarted > 0 &&
                  ` · relances démarrées pour ${result.nurtureStarted} prospects`}
              </p>
            ) : (
              <p className="flex items-center gap-2 text-sm text-gray-700">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Aperçu : rien n&apos;a encore été enregistré.
                {startNurture &&
                  report.nurtureStarted > 0 &&
                  ` ${report.nurtureStarted} prospects recevront les relances.`}
              </p>
            )}

            <Summary report={report} />

            {report.total > 0 && report.created + report.merged + report.duplicates === 0 &&
              report.alreadyCustomers === 0 && (
                <p className="text-sm text-red-700">
                  Aucune ligne reconnue. Colonnes lues : {report.headers.join(", ")}
                </p>
              )}

            <div className="max-h-72 overflow-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-gray-50 text-left text-xs text-gray-500">
                  <tr>
                    <th className="px-3 py-2">Ligne</th>
                    <th className="px-3 py-2">Nom</th>
                    <th className="px-3 py-2">Email</th>
                    <th className="px-3 py-2">Campagne</th>
                    <th className="px-3 py-2">Résultat</th>
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row) => {
                    const outcome = OUTCOME_LABELS[row.outcome];
                    return (
                      <tr key={row.row} className="border-t">
                        <td className="px-3 py-1.5 tabular-nums text-gray-500">{row.row}</td>
                        <td className="px-3 py-1.5">{row.name || "—"}</td>
                        <td className="px-3 py-1.5">{row.email || "—"}</td>
                        <td className="max-w-[160px] truncate px-3 py-1.5 text-gray-600">
                          {row.campaign || "—"}
                        </td>
                        <td className="px-3 py-1.5">
                          <Badge className={outcome.className}>{outcome.label}</Badge>
                          {row.reason && (
                            <span className="ml-2 text-xs text-gray-500">
                              {REASON_LABELS[row.reason] ?? row.reason}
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
                <Button onClick={() => handleOpenChange(false)}>Fermer</Button>
              ) : (
                <>
                  <Button variant="outline" onClick={() => handleOpenChange(false)}>
                    Annuler
                  </Button>
                  <Button
                    onClick={confirmImport}
                    disabled={importMutation.isPending || toWrite === 0}
                    className="bg-[#53745D] hover:bg-[#3d5a46]"
                  >
                    Importer {toWrite} lignes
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
