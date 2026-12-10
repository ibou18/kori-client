"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { fadeInUp, viewportOnce } from "./animations";
import { LANDING_FAQ_KEYS } from "./faqData";
import { SectionHeading } from "./SectionHeading";


/** Foire aux questions clients et pros. */
export function Faq() {
  const t = useTranslations("home.faq");
  const locale = useLocale();
  return (
    <section className="bg-[#F7F1E8] py-24 sm:py-32">
      <div className="mx-auto max-w-3xl px-6 lg:px-8">
        <SectionHeading
          eyebrow={t("eyebrow")}
          title={t("title")}
          description={t("description")}
        />

        <motion.div
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          className="mt-12 rounded-3xl border border-gray-900/5 bg-white px-6 shadow-sm sm:px-8"
        >
          <Accordion type="single" collapsible className="w-full">
            {LANDING_FAQ_KEYS.map((key, index) => (
              <AccordionItem key={key} value={`item-${index}`}>
                <AccordionTrigger className="py-5 text-left text-base font-semibold text-gray-900 hover:no-underline">
                  {t(`items.${key}.question`)}
                </AccordionTrigger>
                <AccordionContent className="text-base text-gray-600">
                  {t(`items.${key}.answer`)}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>

        <motion.div
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          className="mt-10 text-center"
        >
          <p className="text-gray-600">{t("otherQuestion")}</p>
          <Button asChild variant="link" className="mt-1 text-base">
            <Link href={`/${locale}/support`}>
              {t("contactUs")}
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </motion.div>
      </div>
    </section>
  );
}
