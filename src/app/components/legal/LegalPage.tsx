"use client";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { Mail } from "lucide-react";
import { useEffect, useState } from "react";

/**
 * Gabarit des pages légales (confidentialité, conditions…) : en-tête, sommaire
 * qui suit la lecture sur grand écran, sections lisibles, encart de contact et
 * liens vers les autres documents. Le contenu vient des messages i18n.
 */

export interface LegalSection {
  id: string;
  title: string;
  paragraphs?: string[];
  items?: string[];
}

export interface LegalPageProps {
  title: string;
  updated: string;
  intro?: string;
  tocTitle: string;
  sections: LegalSection[];
  contact: { title: string; description: string; cta: string; email: string };
  acceptance?: string;
  related?: { title: string; links: Array<{ label: string; href: string }> };
}

/** Section visible à l'écran, pour surligner le sommaire. */
function useActiveSection(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(ids[0] ?? null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

export function LegalPage({
  title,
  updated,
  intro,
  tocTitle,
  sections,
  contact,
  acceptance,
  related,
}: LegalPageProps) {
  const active = useActiveSection(sections.map((s) => s.id));

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 lg:py-14">
      {/* En-tête */}
      <header className="max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">{updated}</p>
        {intro && <p className="mt-5 text-base leading-7 text-slate-600">{intro}</p>}
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[220px_1fr]">
        {/* Sommaire */}
        <nav aria-label={tocTitle} className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            {tocTitle}
          </p>
          <ol className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-0.5 lg:overflow-visible">
            {sections.map((section, index) => (
              <li key={section.id} className="shrink-0">
                <a
                  href={`#${section.id}`}
                  className={cn(
                    "block whitespace-nowrap rounded-lg px-3 py-1.5 text-sm transition-colors lg:whitespace-normal",
                    active === section.id
                      ? "bg-[#F0F4F1] font-medium text-[#3d5a46]"
                      : "text-slate-600 hover:bg-slate-100",
                  )}
                >
                  <span className="mr-1.5 tabular-nums text-slate-400">{index + 1}.</span>
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* Contenu */}
        <div className="min-w-0 max-w-3xl">
          <div className="space-y-10">
            {sections.map((section, index) => (
              <section key={section.id} id={section.id} className="scroll-mt-24">
                <h2 className="flex items-baseline gap-3 text-xl font-semibold text-slate-900">
                  <span className="text-sm font-semibold tabular-nums text-[#53745D]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {section.title}
                </h2>
                <div className="mt-3 space-y-3 text-[15px] leading-7 text-slate-700">
                  {section.paragraphs?.map((p, i) => <p key={i}>{p}</p>)}
                  {section.items && (
                    <ul className="space-y-1.5">
                      {section.items.map((item, i) => (
                        <li key={i} className="flex gap-3">
                          <span className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#53745D]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            ))}
          </div>

          {/* Contact */}
          <div className="mt-12 flex flex-col gap-4 rounded-2xl border border-[#D6E3D8] bg-[#F0F4F1] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-slate-900">{contact.title}</p>
              <p className="mt-1 text-sm text-slate-600">{contact.description}</p>
              <a
                href={`mailto:${contact.email}`}
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#3d5a46] underline-offset-4 hover:underline"
              >
                <Mail className="h-4 w-4" />
                {contact.email}
              </a>
            </div>
            <Link
              href="/support#contact"
              className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#53745D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#3d5a46]"
            >
              {contact.cta}
            </Link>
          </div>

          {acceptance && <p className="mt-6 text-sm italic text-slate-500">{acceptance}</p>}

          {related && (
            <div className="mt-8 border-t border-slate-200 pt-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {related.title}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {related.links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm text-slate-700 hover:border-[#53745D] hover:text-[#3d5a46]"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
