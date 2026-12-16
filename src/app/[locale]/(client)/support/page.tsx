"use client";

import { contactApi } from "@/app/data/services";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, HelpCircle, Mail, MessageCircle, Search, Send, X } from "lucide-react";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

const SUPPORT_EMAIL = "support@koribeauty.com";

/** Questions de la FAQ (clés de `home.support.faq`), rangées par thème. */
const FAQ_GROUPS = [
  {
    key: "booking",
    items: ["howItWorks", "howToBook", "manageBookings", "cancel", "serviceTypes", "contactProvider", "rate"],
  },
  { key: "payments", items: ["payments", "fees", "security"] },
  { key: "pros", items: ["offerServices"] },
  { key: "help", items: ["problem"] },
] as const;

const TOPICS = ["booking", "payment", "salon", "account", "other"] as const;
type Topic = (typeof TOPICS)[number];

/** Comparaison sans accents ni casse, pour la recherche dans la FAQ. */
const normalize = (value: string) =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Centre d'aide korí : recherche dans la FAQ, questions par thème et
 * formulaire de contact côte à côte, liens vers les documents légaux.
 */
export default function Support() {
  const t = useTranslations("home.support");
  const { data: session } = useSession();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<Topic>("booking");
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });

  // Personne connectée : nom et e-mail pré-remplis (modifiables).
  useEffect(() => {
    const user = session?.user as
      | { firstName?: string; lastName?: string; email?: string | null }
      | undefined;
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      name: prev.name || [user.firstName, user.lastName].filter(Boolean).join(" "),
      email: prev.email || user.email || "",
    }));
  }, [session]);

  const sendMessage = useMutation({
    mutationFn: contactApi,
    onSuccess: () => {
      setSent(true);
      setForm((prev) => ({ ...prev, subject: "", message: "" }));
      toast.success(t("contact.success"));
    },
    onError: () => toast.error(t("contact.error")),
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const topicLabel = t(`topics.${topic}`);
    sendMessage.mutate({
      ...form,
      subject: form.subject.trim() ? `${topicLabel} · ${form.subject.trim()}` : topicLabel,
    });
  };

  const update = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setSent(false);
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // FAQ filtrée par la recherche (question et réponse)
  const groups = useMemo(() => {
    const q = normalize(query.trim());
    return FAQ_GROUPS.map((group) => ({
      key: group.key,
      items: group.items
        .map((key) => ({
          key,
          question: t(`faq.${key}.question`),
          answer: t(`faq.${key}.answer`),
        }))
        .filter((item) => !q || normalize(`${item.question} ${item.answer}`).includes(q)),
    })).filter((group) => group.items.length > 0);
  }, [query, t]);

  const quickLinks = [
    { href: "#faq", icon: HelpCircle, title: t("quick.faq.title"), description: t("quick.faq.description") },
    { href: "#contact", icon: MessageCircle, title: t("quick.form.title"), description: t("quick.form.description") },
    { href: `mailto:${SUPPORT_EMAIL}`, icon: Mail, title: t("quick.email.title"), description: t("quick.email.description") },
  ];

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
      {/* En-tête et recherche */}
      <section className="py-10 text-center sm:py-14">
        <p className="text-sm font-medium text-[#53745D]">{t("hero.eyebrow")}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          {t("hero.title")}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-slate-600">{t("hero.subtitle")}</p>
        <div className="relative mx-auto mt-7 max-w-xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("hero.searchPlaceholder")}
            aria-label={t("hero.searchPlaceholder")}
            className="h-12 rounded-full border-slate-200 bg-white pl-11 pr-11 text-base shadow-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={t("clearSearch")}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>

      {/* Accès rapides */}
      <div className="grid gap-3 sm:grid-cols-3">
        {quickLinks.map(({ href, icon: Icon, title, description }) => (
          <a
            key={href}
            href={href}
            className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-[#53745D]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0F4F1] text-[#53745D]">
              <Icon className="h-5 w-5" />
            </span>
            <span>
              <span className="block font-medium text-slate-900 group-hover:text-[#3d5a46]">{title}</span>
              <span className="block text-sm text-slate-500">{description}</span>
            </span>
          </a>
        ))}
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]">
        {/* FAQ */}
        <section id="faq" className="scroll-mt-24">
          <h2 className="text-xl font-semibold text-slate-900">{t("faqTitle")}</h2>
          {groups.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
              {t("noResults", { query: query.trim() })}
            </div>
          ) : (
            <div className="mt-4 space-y-6">
              {groups.map((group) => (
                <div key={group.key}>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {t(`faqGroups.${group.key}`)}
                  </p>
                  <Accordion
                    type="single"
                    collapsible
                    className="rounded-2xl border border-slate-200 bg-white px-5"
                  >
                    {group.items.map((item) => (
                      <AccordionItem key={item.key} value={item.key} className="last:border-b-0">
                        <AccordionTrigger className="text-left text-[15px] font-medium text-slate-900 hover:no-underline">
                          {item.question}
                        </AccordionTrigger>
                        <AccordionContent className="text-[15px] leading-7 text-slate-600">
                          {item.answer}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Contact */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <section
            id="contact"
            className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <h2 className="text-lg font-semibold text-slate-900">{t("contact.title")}</h2>
            <p className="mt-1 text-sm text-slate-500">{t("contact.description")}</p>

            {sent ? (
              <div className="mt-5 flex items-start gap-3 rounded-xl bg-[#F0F4F1] p-4 text-sm text-[#3d5a46]">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                <p>{t("contact.success")}</p>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-slate-700">{t("topicLabel")}</legend>
                <div className="flex flex-wrap gap-1.5">
                  {TOPICS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setTopic(value)}
                      aria-pressed={topic === value}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs transition-colors",
                        topic === value
                          ? "border-[#53745D] bg-[#53745D] text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:border-[#53745D]",
                      )}
                    >
                      {t(`topics.${value}`)}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="space-y-1.5">
                <label htmlFor="support-name" className="text-sm font-medium text-slate-700">
                  {t("contact.nameLabel")}
                </label>
                <Input id="support-name" name="name" value={form.name} onChange={update} placeholder={t("contact.namePlaceholder")} required />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="support-email" className="text-sm font-medium text-slate-700">
                  {t("contact.emailLabel")}
                </label>
                <Input id="support-email" type="email" name="email" value={form.email} onChange={update} placeholder={t("contact.emailPlaceholder")} required />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="support-subject" className="text-sm font-medium text-slate-700">
                  {t("contact.subjectLabel")}
                </label>
                <Input id="support-subject" name="subject" value={form.subject} onChange={update} placeholder={t("contact.subjectPlaceholder")} />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="support-message" className="text-sm font-medium text-slate-700">
                  {t("contact.messageLabel")}
                </label>
                <Textarea id="support-message" name="message" rows={5} value={form.message} onChange={update} placeholder={t("contact.messagePlaceholder")} required />
              </div>
              <Button
                type="submit"
                disabled={sendMessage.isPending}
                className="w-full bg-[#53745D] hover:bg-[#3d5a46]"
              >
                {sendMessage.isPending ? (
                  t("contact.sending")
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    {t("contact.send")}
                  </>
                )}
              </Button>
            </form>
          </section>

          {/* Documents légaux */}
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t("legal.title")}</p>
            <ul className="mt-2 space-y-1 text-sm">
              {[
                { href: "/terms/cgu-client", label: t("legal.clientTerms") },
                { href: "/terms/cgu-pro", label: t("legal.proTerms") },
                { href: "/terms/privacy-policy", label: t("legal.privacy") },
                { href: "/terms/cancellation-policy", label: t("legal.cancellation") },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-slate-700 hover:text-[#3d5a46] hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
