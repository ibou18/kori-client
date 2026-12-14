"use client";

import PageWrapper from "@/app/components/block/PageWrapper";
import { useSendMail } from "@/app/data/hooks";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { message } from "antd";
import { Lightbulb, MessageCircle, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

/** Questions de l'onglet « Aide », clés de `home.support.faq`. */
const FAQ_KEYS = [
  "howItWorks",
  "howToBook",
  "offerServices",
  "payments",
  "cancel",
  "security",
  "manageBookings",
  "rate",
  "serviceTypes",
  "contactProvider",
  "problem",
  "fees",
] as const;

/**
 * Page de support korí – permet d'envoyer un message au support et de consulter des astuces.
 */
export default function Support(): JSX.Element {
  const [isLoading, setIsLoading] = useState(false);
  const t = useTranslations("home.support");

  const { mutate: sendMail } = useSendMail();

  const [mailMessage, setMailMessage] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await sendMail(mailMessage, {
        onSuccess: () => {
          setMailMessage({
            name: "",
            email: "",
            subject: "",
            message: "",
          });
          setIsLoading(false);
          message.success(t("contact.success"));
        },
        onError: () => {
          setIsLoading(false);

          message.error(t("contact.error"));
        },
      });
      // Ajoutez ici votre logique d'envoi de message
    } catch (error) {
      setIsLoading(false);

      message.error(t("contact.error"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setMailMessage({
      ...mailMessage,
      [e.target.name]: e.target.value,
    });
  };

  const faqs = FAQ_KEYS.map((key) => ({
    question: t(`faq.${key}.question`),
    answer: t(`faq.${key}.answer`),
  }));

  return (
    <PageWrapper title={t("title")}>
      <div className="max-w-5xl mx-auto space-y-8">
        <Tabs defaultValue="contact" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="contact" className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              {t("tabs.contact")}
            </TabsTrigger>
            <TabsTrigger value="help" className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4" />
              {t("tabs.help")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="contact">
            <Card>
              <CardHeader>
                <CardTitle>{t("contact.title")}</CardTitle>
                <CardDescription>
                  {t("contact.description")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">{t("contact.nameLabel")}</label>
                      <Input
                        placeholder={t("contact.namePlaceholder")}
                        name="name"
                        value={mailMessage.name}
                        required
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">{t("contact.emailLabel")}</label>
                      <Input
                        type="email"
                        placeholder={t("contact.emailPlaceholder")}
                        name="email"
                        value={mailMessage.email}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{t("contact.subjectLabel")}</label>
                    <Input
                      placeholder={t("contact.subjectPlaceholder")}
                      name="subject"
                      value={mailMessage.subject}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{t("contact.messageLabel")}</label>
                    <Textarea
                      placeholder={t("contact.messagePlaceholder")}
                      name="message"
                      value={mailMessage.message}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? (
                      t("contact.sending")
                    ) : (
                      <>
                        <Send className="mr-2 h-4 w-4" />
                        {t("contact.send")}
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="help">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-yellow-500" />
                  {t("help.title")}
                </CardTitle>
                <CardDescription>
                  {t("help.description")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {faqs.map((faq, index) => (
                    <AccordionItem key={index} value={`item-${index}`}>
                      <AccordionTrigger className="text-left">
                        {faq.question}
                      </AccordionTrigger>
                      <AccordionContent>{faq.answer}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </PageWrapper>
  );
}
