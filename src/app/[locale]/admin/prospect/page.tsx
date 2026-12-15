"use client";

import { AdminListLayout } from "@/app/components/AdminListLayout";
import { GenericModal } from "@/app/components/GenericModal";
import {
  useGetProspects,
  useGetProspectsToContact,
  useUpdateProspectStatus,
} from "@/app/data/hooks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import dayjs from "dayjs";
import { FileUp, FlaskConical, Mail, Phone } from "lucide-react";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { MetaImportDialog } from "./MetaImportDialog";
import { NurtureTestDialog } from "./NurtureTestDialog";

// Types de statut pour les prospects
const PROSPECT_STATUSES = [
  { value: "NEW", label: "Nouveau", color: "bg-blue-100 text-blue-800" },
  { value: "CONTACTED", label: "Contacté", color: "bg-purple-100 text-purple-800" },
  { value: "INTERESTED", label: "Intéressé", color: "bg-green-100 text-green-800" },
  { value: "IN_PROGRESS", label: "En cours", color: "bg-yellow-100 text-yellow-800" },
  { value: "CONVERTED", label: "Converti", color: "bg-emerald-100 text-emerald-800" },
  { value: "NOT_INTERESTED", label: "Pas intéressé", color: "bg-gray-100 text-gray-800" },
  { value: "INVALID", label: "Invalide", color: "bg-red-100 text-red-800" },
];

interface Prospect {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  indicatif: string;
  services: string[];
  source: string;
  status: string;
  notes?: string;
  contactedAt?: string;
  convertedAt?: string;
  utmSource?: string | null;
  utmCampaign?: string | null;
  utmContent?: string | null;
  adsetName?: string | null;
  toContactAt?: string | null;
  toContactReason?: string | null;
  unsubscribedAt?: string | null;
  nurtureStartedAt?: string | null;
  language?: string | null;
  messages?: Array<{
    step: string;
    status: string;
    channels: string[];
    sentAt: string | null;
  }>;
  createdAt: string;
  updatedAt: string;
}

/** Filtre spécial : prospects remontés par les relances (kori-server docs/PROSPECTS_META.md). */
const TO_CONTACT_FILTER = "TO_CONTACT";

const TO_CONTACT_REASONS = ["NOT_REGISTERED_AFTER_J7", "NURTURE_SEND_FAILED"] as const;
const MESSAGE_STATUSES = ["SENT", "SKIPPED", "FAILED", "SENDING"] as const;
const KNOWN_SOURCES = ["landing_page", "inscription_web", "meta_lead_form"] as const;
type KnownSource = (typeof KNOWN_SOURCES)[number];
const isKnownSource = (source: string): source is KnownSource =>
  (KNOWN_SOURCES as readonly string[]).includes(source);

/** Libellé d'une origine connue (kori-server/docs/MARKETING_ATTRIBUTION.md). */
function useSourceLabel() {
  const t = useTranslations("admin.prospects.sources");
  return (source: string) => (isKnownSource(source) ? t(source) : source);
}

function ProspectStatusBadge({ status }: { status: string }) {
  const statusConfig = PROSPECT_STATUSES.find((s) => s.value === status);
  return (
    <Badge className={statusConfig?.color || "bg-gray-100 text-gray-800"}>
      {statusConfig?.label || status}
    </Badge>
  );
}

function ProspectDetailsModal({
  prospect,
  onStatusChange,
  onTestNurture,
}: {
  prospect: Prospect | null;
  onStatusChange: (id: string, status: string, notes?: string) => void;
  onTestNurture: (prospect: Prospect) => void;
}) {
  const t = useTranslations("admin.prospects");
  const tTest = useTranslations("admin.nurtureTest");
  const sourceLabel = useSourceLabel();
  const [newStatus, setNewStatus] = useState(prospect?.status || "NEW");
  const [notes, setNotes] = useState(prospect?.notes || "");
  const [isUpdating, setIsUpdating] = useState(false);

  if (!prospect) return null;

  const handleSubmit = async () => {
    setIsUpdating(true);
    await onStatusChange(prospect.id, newStatus, notes);
    setIsUpdating(false);
  };

  return (
    <div className="space-y-6">
      {/* Informations personnelles */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Informations personnelles</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-500">Nom complet</p>
            <p className="font-medium">{prospect.firstName} {prospect.lastName}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Source</p>
            <Badge variant="outline">{sourceLabel(prospect.source)}</Badge>
            {prospect.utmCampaign && (
              <p className="mt-1 text-xs text-gray-600">
                Campagne <span className="font-mono">{prospect.utmCampaign}</span>
                {prospect.utmContent && (
                  <>
                    {" "}· annonce <span className="font-mono">{prospect.utmContent}</span>
                  </>
                )}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Contact */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Contact</h3>
        <div className="space-y-3">
          <a
            href={`mailto:${prospect.email}`}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-800"
          >
            <Mail className="w-4 h-4" />
            {prospect.email}
          </a>
          <a
            href={`tel:${prospect.phone}`}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-800"
          >
            <Phone className="w-4 h-4" />
           {prospect.phone}
          </a>
        </div>
      </div>

      {/* Services d'intérêt */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Services d&apos;intérêt</h3>
        <div className="flex flex-wrap gap-2">
          {prospect.services.length > 0 ? (
            prospect.services.map((service) => (
              <Badge key={service} variant="secondary">
                {service}
              </Badge>
            ))
          ) : (
            <p className="text-sm text-gray-500">Aucun service spécifié</p>
          )}
        </div>
      </div>

      {/* Relances automatiques */}
      {(prospect.nurtureStartedAt || prospect.toContactAt || prospect.unsubscribedAt) && (
        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="font-semibold text-gray-900 mb-3">{t("nurtureTitle")}</h3>
          {prospect.toContactAt && (
            <p className="mb-2 text-sm font-medium text-amber-800">
              {t("toContactSince", {
                date: dayjs(prospect.toContactAt).format("DD/MM/YYYY"),
                reason: TO_CONTACT_REASONS.find((r) => r === prospect.toContactReason)
                  ? t(`reasons.${prospect.toContactReason as (typeof TO_CONTACT_REASONS)[number]}`)
                  : (prospect.toContactReason ?? ""),
              })}
            </p>
          )}
          {prospect.unsubscribedAt && (
            <p className="mb-2 text-sm text-gray-600">
              {t("unsubscribedOn", { date: dayjs(prospect.unsubscribedAt).format("DD/MM/YYYY") })}
            </p>
          )}
          {prospect.messages && prospect.messages.length > 0 ? (
            <ul className="space-y-1 text-sm">
              {prospect.messages.map((m) => (
                <li key={m.step} className="flex gap-2">
                  <span className="w-8 font-mono text-gray-500">{m.step}</span>
                  <span>
                    {MESSAGE_STATUSES.find((st) => st === m.status)
                      ? t(`messageStatus.${m.status as (typeof MESSAGE_STATUSES)[number]}`)
                      : m.status}
                  </span>
                  {m.channels.length > 0 && (
                    <span className="text-gray-500">({m.channels.join(" + ")})</span>
                  )}
                  {m.sentAt && (
                    <span className="text-gray-500">
                      {dayjs(m.sentAt).format("DD/MM HH:mm")}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">{t("noMessage")}</p>
          )}
        </div>
      )}

      <Button variant="outline" className="w-full" onClick={() => onTestNurture(prospect)}>
        <FlaskConical className="mr-2 h-4 w-4" />
        {tTest("buttonProspect")}
      </Button>

      {/* Dates importantes */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Historique</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-500">Inscription</p>
            <p className="font-medium">{dayjs(prospect.createdAt).format("DD/MM/YYYY HH:mm")}</p>
          </div>
          {prospect.contactedAt && (
            <div>
              <p className="text-gray-500">Contacté le</p>
              <p className="font-medium">{dayjs(prospect.contactedAt).format("DD/MM/YYYY HH:mm")}</p>
            </div>
          )}
          {prospect.convertedAt && (
            <div>
              <p className="text-gray-500">Converti le</p>
              <p className="font-medium">{dayjs(prospect.convertedAt).format("DD/MM/YYYY HH:mm")}</p>
            </div>
          )}
        </div>
      </div>

      {/* Mise à jour du statut */}
      <div className="border-t pt-4 space-y-4">
        <h3 className="font-semibold text-gray-900">Mettre à jour le statut</h3>
        <div className="space-y-3">
          <div>
            <Label>Statut</Label>
            <Select value={newStatus} onValueChange={setNewStatus}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Sélectionner un statut" />
              </SelectTrigger>
              <SelectContent>
                {PROSPECT_STATUSES.map((status) => (
                  <SelectItem key={status.value} value={status.value}>
                    {status.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Notes</Label>
            <Textarea
              value={notes}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value)}
              placeholder="Ajouter des notes sur ce prospect..."
              rows={3}
            />
          </div>
          <Button
            onClick={handleSubmit}
            disabled={isUpdating}
            className="w-full bg-[#53745D] hover:bg-[#3d5a46]"
          >
            {isUpdating ? "Mise à jour..." : "Mettre à jour"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function ProspectPage() {
  const { data: session } = useSession();
  const t = useTranslations("admin");
  const sourceLabel = useSourceLabel();
  const [nurtureTest, setNurtureTest] = useState<{ open: boolean; prospect: Prospect | null }>({
    open: false,
    prospect: null,
  });
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedProspect, setSelectedProspect] = useState<Prospect | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<string>("all");

  const isToContact = statusFilter === TO_CONTACT_FILTER;
  // Les imports Meta peuvent dépasser la page par défaut du serveur (50).
  const { data, isLoading } = useGetProspects({ limit: 1000 });
  const { data: toContactData, isLoading: isLoadingToContact } =
    useGetProspectsToContact(isToContact);
  const updateStatusMutation = useUpdateProspectStatus();

  if (!session) {
    return (
      <p className="text-center mt-10">
        Connexion requise pour accéder à cette page!
      </p>
    );
  }

  // Filtrer par statut (ou liste « À contacter ») et par source
  const baseData: Prospect[] | undefined = isToContact ? toContactData?.data : data?.data;
  const filteredData = baseData?.filter((prospect: Prospect) => {
    if (sourceFilter !== "all" && prospect.source !== sourceFilter) return false;
    if (statusFilter === "all" || isToContact) return true;
    return prospect.status === statusFilter;
  });

  const handleView = (prospect: Prospect) => {
    setSelectedProspect(prospect);
    setIsModalOpen(true);
  };

  const handleStatusChange = async (id: string, status: string, notes?: string) => {
    await updateStatusMutation.mutateAsync({ id, status, notes });
    setIsModalOpen(false);
  };

  const columns = [
    {
      key: "name",
      header: "Nom",
      render: (prospect: Prospect) => (
        <div>
          <div className="font-medium">
            {prospect.firstName} {prospect.lastName}
          </div>
          <div className="text-sm text-gray-600">{prospect.email}</div>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Téléphone",
      render: (prospect: Prospect) => (
        <div className="text-sm">
          {prospect.indicatif} {prospect.phone}
        </div>
      ),
    },
    {
      key: "services",
      header: "Services",
      render: (prospect: Prospect) => (
        <div className="flex flex-wrap gap-1">
          {prospect.services.slice(0, 2).map((service) => (
            <Badge key={service} variant="outline" className="text-xs">
              {service}
            </Badge>
          ))}
          {prospect.services.length > 2 && (
            <Badge variant="outline" className="text-xs">
              +{prospect.services.length - 2}
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Statut",
      render: (prospect: Prospect) => (
        <ProspectStatusBadge status={prospect.status} />
      ),
    },
    {
      key: "source",
      header: "Source",
      render: (prospect: Prospect) => (
        <div className="space-y-1">
          <Badge variant="secondary" className="text-xs">
            {sourceLabel(prospect.source)}
          </Badge>
          {prospect.utmCampaign && (
            <p
              className="max-w-[160px] truncate font-mono text-xs text-gray-500"
              title={prospect.utmCampaign}
            >
              {prospect.utmCampaign}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "createdAt",
      header: "Inscrit le",
      render: (prospect: Prospect) => (
        <div className="text-sm text-gray-600">
          {dayjs(prospect.createdAt).format("DD MMM YYYY")}
        </div>
      ),
    },
  ];

  const filterComponent = (
    <div className="flex flex-wrap gap-2">
      <Select value={statusFilter} onValueChange={setStatusFilter}>
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder="Filtrer par statut" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tous les prospects</SelectItem>
          <SelectItem value={TO_CONTACT_FILTER}>{t("prospects.toContact")}</SelectItem>
          {PROSPECT_STATUSES.map((status) => (
            <SelectItem key={status.value} value={status.value}>
              {status.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={sourceFilter} onValueChange={setSourceFilter}>
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder={t("prospects.sourcePlaceholder")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t("prospects.sourceAll")}</SelectItem>
          {KNOWN_SOURCES.map((value) => (
            <SelectItem key={value} value={value}>
              {sourceLabel(value)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <>
      <AdminListLayout
        title="Prospects"
        data={filteredData}
        isLoading={isToContact ? isLoadingToContact : isLoading}
        columns={columns}
        searchKeys={["firstName", "lastName", "email", "phone"]}
        onView={handleView}
        emptyMessage="Aucun prospect trouvé"
        filterComponent={filterComponent}
        filterKey={`${statusFilter}-${sourceFilter}`}
        headerActions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => setNurtureTest({ open: true, prospect: null })}
            >
              <FlaskConical className="mr-2 h-4 w-4" />
              {t("nurtureTest.button")}
            </Button>
            <Button variant="outline" onClick={() => setIsImportOpen(true)}>
              <FileUp className="mr-2 h-4 w-4" />
              {t("metaImport.button")}
            </Button>
          </div>
        }
      />
      <MetaImportDialog open={isImportOpen} onOpenChange={setIsImportOpen} />
      {nurtureTest.open && (
        <NurtureTestDialog
          open={nurtureTest.open}
          onOpenChange={(open) => setNurtureTest((prev) => ({ ...prev, open }))}
          prospect={nurtureTest.prospect}
        />
      )}
      <GenericModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        title="Détails du prospect"
        description="Informations complètes et suivi du prospect"
        size="lg"
      >
        <ProspectDetailsModal
          prospect={selectedProspect}
          onStatusChange={handleStatusChange}
          onTestNurture={(prospect) => {
            setIsModalOpen(false);
            setNurtureTest({ open: true, prospect });
          }}
        />
      </GenericModal>
    </>
  );
}
