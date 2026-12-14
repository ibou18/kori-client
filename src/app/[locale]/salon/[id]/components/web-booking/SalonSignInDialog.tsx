"use client";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useTranslations } from "next-intl";

import { ClientQuickAuthPanel } from "./ClientQuickAuthPanel";

interface SalonSignInDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * « Se connecter » de la barre du haut sur une page salon : connexion ou création de
 * compte dans une fenêtre, sans quitter l'URL du salon (la page /auth/signin renvoie
 * vers l'accueil ou l'espace pro). Rendue en portail, elle suit le thème du salon :
 * `SalonThemeProvider` recopie ses variables sur `<html>`.
 */
export function SalonSignInDialog({ open, onOpenChange }: SalonSignInDialogProps) {
  const t = useTranslations("salon.navbar");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="z-[110] flex max-h-[90vh] max-w-md flex-col gap-0 overflow-y-auto rounded-3xl border-site-border bg-site-bg p-0 text-site-fg">
        <div className="px-5 pt-6">
          <DialogTitle className="pr-8 text-left font-site-display text-xl font-bold">{t("signInTitle")}</DialogTitle>
          <DialogDescription className="mt-1 text-left text-[13px] text-site-muted">
            {t("signInDescription")}
          </DialogDescription>
        </div>
        {open && (
          <ClientQuickAuthPanel
            variant="standalone"
            initialMode="login"
            summary={null}
            onAuthenticated={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
