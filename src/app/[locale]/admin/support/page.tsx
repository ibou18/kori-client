"use client";

import PageWrapper from "@/app/components/block/PageWrapper";
import { useSendMail } from "@/app/data/hooks";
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
import { Lightbulb, MessageCircle, Send, Video } from "lucide-react";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

export default function Support() {
  const t = useTranslations("pro.support");
  const [isLoading, setIsLoading] = useState(false);
  const { data: session }: any = useSession();

  const { mutate: sendMail } = useSendMail();

  const [mailMessage, setMailMessage] = useState({
    name: session?.user?.firstName + " " + session?.user?.lastName,
    email: session?.user?.email,
    subject: "",
    message: "",
  });

  useEffect(() => {
    if (session?.user) {
      setMailMessage({
        name: session?.user?.firstName + " " + session?.user?.lastName,
        email: session?.user?.email,
        subject: "",
        message: "",
      });
    }
  }, [session]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    sendMail(mailMessage, {
      onSuccess: () => {
        setMailMessage({
          name: session?.user?.firstName + " " + session?.user?.lastName,
          email: session?.user?.email,
          subject: "",
          message: "",
        });
        setIsLoading(false);
      },
      onError: () => {
        setIsLoading(false);
      },
    });
  };

  const handleInputChange = (e: any) => {
    setMailMessage({
      ...mailMessage,
      [e.target.name]: e.target.value,
    });
  };

  const tips = [
    {
      title: t("tips.invoice.title"),
      content: t("tips.invoice.content"),
      video: "https://youtube.com/watch?v=example1",
    },
    {
      title: t("tips.clients.title"),
      content: t("tips.clients.content"),
      video: "https://youtube.com/watch?v=example2",
    },
    // Ajoutez d'autres astuces ici
  ];

  return (
    <PageWrapper title={t("title")}>
      <div className="max-w-5xl mx-auto space-y-8">
        <Tabs defaultValue="contact" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="contact" className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              {t("contactTab")}
            </TabsTrigger>
            <TabsTrigger value="help" className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4" />
              {t("helpTab")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="contact">
            <Card>
              <CardHeader>
                <CardTitle>{t("contactTitle")}</CardTitle>
                <CardDescription>
                  {t("contactDescription")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">{t("name")}</label>
                      <Input
                        placeholder={t("namePlaceholder")}
                        name="name"
                        value={mailMessage.name}
                        required
                        readOnly={session}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">{t("email")}</label>
                      <Input
                        type="email"
                        placeholder={t("emailPlaceholder")}
                        name="email"
                        readOnly={session}
                        value={mailMessage.email}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{t("subject")}</label>
                    <Input
                      placeholder={t("subjectPlaceholder")}
                      name="subject"
                      value={mailMessage.subject}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{t("message")}</label>
                    <Textarea
                      placeholder={t("messagePlaceholder")}
                      name="message"
                      value={mailMessage.message}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? (
                      t("sending")
                    ) : (
                      <>
                        <Send className="mr-2 h-4 w-4" />
                        {t("send")}
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="help">
            <div className="grid gap-6 md:grid-cols-2">
              {tips.map((tip, index) => (
                <Card key={index}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Lightbulb className="h-5 w-5 text-yellow-500" />
                      {tip.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-gray-600">{tip.content}</p>
                    {tip.video && (
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => window.open(tip.video, "_blank")}
                      >
                        <Video className="mr-2 h-4 w-4" />
                        {t("watchVideo")}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </PageWrapper>
  );
}
