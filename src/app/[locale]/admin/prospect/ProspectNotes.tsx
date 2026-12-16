"use client";

import type { CrmNote } from "@/app/components/crm/crmConstants";
import { useCreateCrmNote, useDeleteCrmNote, useGetCrmNotes } from "@/app/data/hooks";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { intlLocale } from "@/i18n/format";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { Mail, MessageSquare, Phone, StickyNote, Tag, Trash2, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

/**
 * Historique des notes d'un prospect (notes CRM, cible `prospectId`) : ajout
 * d'une note, d'un appel, d'un email ou d'un SMS, et liste antéchronologique avec
 * auteur et date. Les changements de statut y apparaissent aussi (notes
 * `STATUS_CHANGE` « ANCIEN → NOUVEAU » créées par le serveur).
 */

const COMPOSER_TYPES = ["NOTE", "CALL", "EMAIL", "SMS"] as const;
type NoteType = (typeof COMPOSER_TYPES)[number] | "MEETING" | "STATUS_CHANGE";

const TYPE_ICONS: Record<NoteType, LucideIcon> = {
  NOTE: StickyNote,
  CALL: Phone,
  EMAIL: Mail,
  SMS: MessageSquare,
  MEETING: Users,
  STATUS_CHANGE: Tag,
};

const isNoteType = (value: string): value is NoteType => value in TYPE_ICONS;

export function ProspectNotes({
  prospectId,
  statusLabel,
}: {
  prospectId: string;
  /** Libellé traduit d'un statut de prospect (code → texte). */
  statusLabel: (status: string) => string;
}) {
  const t = useTranslations("admin.prospects.details");
  const locale = useLocale();
  const subject = { prospectId };
  const { data, isLoading } = useGetCrmNotes(subject, { limit: 100 });
  const createNote = useCreateCrmNote(subject);
  const deleteNote = useDeleteCrmNote(subject);
  const [type, setType] = useState<(typeof COMPOSER_TYPES)[number]>("NOTE");
  const [content, setContent] = useState("");

  const notes: CrmNote[] = data?.data?.notes ?? [];
  const formatDateTime = (value: string) =>
    new Intl.DateTimeFormat(intlLocale(locale), { dateStyle: "medium", timeStyle: "short" }).format(
      new Date(value),
    );

  const add = async () => {
    const text = content.trim();
    if (!text) return;
    await createNote.mutateAsync({ type, content: text });
    setContent("");
    setType("NOTE");
  };

  /** « CONTACTED → INTERESTED » → « Statut : Contacté → Intéressé ». */
  const describeStatusChange = (raw: string) => {
    const [from, to] = raw.split("→").map((part) => part.trim());
    return from && to ? t("statusChange", { from: statusLabel(from), to: statusLabel(to) }) : raw;
  };

  return (
    <div className="space-y-4">
      {/* Ajout */}
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {COMPOSER_TYPES.map((value) => {
            const Icon = TYPE_ICONS[value];
            return (
              <button
                key={value}
                type="button"
                onClick={() => setType(value)}
                aria-pressed={type === value}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors",
                  type === value
                    ? "border-[#53745D] bg-[#53745D] text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100",
                )}
              >
                <Icon className="h-3 w-3" />
                {t(`noteTypes.${value}`)}
              </button>
            );
          })}
        </div>
        <Textarea
          value={content}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setContent(e.target.value)}
          placeholder={t("notePlaceholder")}
          rows={3}
          className="border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
        />
        <div className="mt-2 flex justify-end">
          <Button
            size="sm"
            onClick={add}
            disabled={!content.trim() || createNote.isPending}
            className="bg-[#53745D] hover:bg-[#3d5a46]"
          >
            {createNote.isPending ? t("adding") : t("addNote")}
          </Button>
        </div>
      </div>

      {/* Historique */}
      {isLoading ? (
        <p className="text-sm text-slate-500">{t("loading")}</p>
      ) : notes.length === 0 ? (
        <p className="text-sm text-slate-500">{t("noNotes")}</p>
      ) : (
        <ol className="space-y-3">
          {notes.map((note) => {
            const noteType: NoteType = isNoteType(note.type) ? note.type : "NOTE";
            const Icon = TYPE_ICONS[noteType];
            const isStatus = noteType === "STATUS_CHANGE";
            const author = note.author
              ? `${note.author.firstName ?? ""} ${note.author.lastName ?? ""}`.trim() || note.author.email
              : note.id.startsWith("legacy_note_")
                ? t("unknownAuthor")
                : t("system");
            return (
              <li key={note.id} className="group flex gap-3">
                <span
                  className={cn(
                    "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                    isStatus ? "bg-slate-100 text-slate-500" : "bg-[#F0F4F1] text-[#53745D]",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-slate-500">
                    <span className="font-medium text-slate-700">{t(`noteTypes.${noteType}`)}</span>
                    {" · "}
                    {author}
                    {" · "}
                    {formatDateTime(note.createdAt)}
                  </p>
                  <p
                    className={cn(
                      "mt-0.5 whitespace-pre-wrap break-words text-sm",
                      isStatus ? "text-slate-600" : "text-slate-900",
                    )}
                  >
                    {isStatus ? describeStatusChange(note.content) : note.content}
                  </p>
                </div>
                {!isStatus && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(t("confirmDelete"))) deleteNote.mutate(note.id);
                    }}
                    aria-label={t("deleteNote")}
                    title={t("deleteNote")}
                    className="self-start rounded p-1 text-slate-300 opacity-0 transition-opacity hover:text-red-600 group-hover:opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
