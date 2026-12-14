"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { useEffect, useRef, useState } from "react";

export default function TanstackWrapperProvider({
  children,
}: React.PropsWithChildren) {
  // Un seul client par montage : recréé à chaque rendu, il vidait le cache.
  const [queryClient] = useState(() => new QueryClient());

  // Le catalogue (types de salon, catégories, services) arrive traduit par l'API
  // selon la langue de la page : à un changement de langue, on recharge.
  const locale = useLocale();
  const previousLocale = useRef(locale);
  useEffect(() => {
    if (previousLocale.current === locale) return;
    previousLocale.current = locale;
    queryClient.invalidateQueries();
  }, [locale, queryClient]);

  return (
    <QueryClientProvider client={queryClient}> {children}</QueryClientProvider>
  );
}
