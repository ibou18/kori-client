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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import dayjs from "dayjs";
import { FileUp, FlaskConical, UserPlus } from "lucide-react";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ManualProspectDialog } from "./ManualProspectDialog";
import { MetaImportDialog } from "./MetaImportDialog";
import { NurtureTestDialog } from "./NurtureTestDialog";
import { ProspectDetails } from "./ProspectDetails";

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
  /** Ajout manuel (salon visité). */
  businessName?: string | null;
  city?: string | null;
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
    // Suivi Resend (webhook), absent sur les serveurs plus anciens
    deliveredAt?: string | null;
    openedAt?: string | null;
    openCount?: number;
    clickedAt?: string | null;
    clickCount?: number;
    bouncedAt?: string | null;
    complainedAt?: string | null;
  }>;
  createdAt: string;
  updatedAt: string;
}

/** Filtre spécial : prospects remontés par les relances (kori-server docs/PROSPECTS_META.md). */
const TO_CONTACT_FILTER = "TO_CONTACT";

const KNOWN_SOURCES = ["landing_page", "inscription_web", "meta_lead_form", "ajout_manuel"] as const;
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
  const [isManualOpen, setIsManualOpen] = useState(false);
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

  // La fiche reste ouverte : le statut enregistré s'y affiche, avec l'historique.
  const handleStatusChange = async (id: string, status: string) => {
    const result = await updateStatusMutation.mutateAsync({ id, status });
    const updated = result?.data;
    setSelectedProspect((prev) =>
      prev && prev.id === id ? { ...prev, ...(updated ?? {}), status } : prev,
    );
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
          {(prospect.businessName || prospect.city) && (
            <div className="text-xs text-gray-500">
              {[prospect.businessName, prospect.city].filter(Boolean).join(" · ")}
            </div>
          )}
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
        searchKeys={["firstName", "lastName", "email", "phone", "businessName", "city"]}
        itemsPerPage={20}
        pageSizeOptions={[10, 20, 50, 100]}
        pageSizeStorageKey="kori.admin.prospects.pageSize"
        onView={handleView}
        emptyMessage="Aucun prospect trouvé"
        filterComponent={filterComponent}
        filterKey={`${statusFilter}-${sourceFilter}`}
        headerActions={
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setIsManualOpen(true)}>
              <UserPlus className="mr-2 h-4 w-4" />
              {t("manualProspect.button")}
            </Button>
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
      <ManualProspectDialog open={isManualOpen} onOpenChange={setIsManualOpen} />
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
        title={t("prospects.details.title")}
        description={t("prospects.details.description")}
        size="xl"
      >
        {selectedProspect && (
          <ProspectDetails
            // Remonte le formulaire à chaque prospect : statut et notes repartent des siens.
            key={selectedProspect.id}
            prospect={selectedProspect}
            sourceLabel={sourceLabel}
            onStatusChange={handleStatusChange}
            onTestNurture={(prospect) => {
              setIsModalOpen(false);
              setNurtureTest({ open: true, prospect: prospect as Prospect });
            }}
          />
        )}
      </GenericModal>
    </>
  );
}
