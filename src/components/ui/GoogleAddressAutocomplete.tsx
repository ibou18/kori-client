"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface AddressComponent {
  long_name: string;
  short_name: string;
  types: string[];
}

interface GooglePlacePrediction {
  place_id: string;
  description: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
}

/** Réponse Places Details — `location` est en général { lat, lng } numériques (API REST). */
interface GooglePlaceDetails {
  place_id: string;
  formatted_address: string;
  address_components: AddressComponent[];
  geometry?: {
    location?: {
      lat?: number;
      lng?: number;
    };
  };
}

/**
 * Extrait lat/lng depuis la géométrie Google (tolère champs optionnels ou formats atypiques).
 */
function extractLatLngFromGeometry(
  details: GooglePlaceDetails,
): { lat: number; lng: number } | null {
  const loc = details.geometry?.location;
  if (!loc) {
    return null;
  }
  const rawLat = loc.lat;
  const rawLng = loc.lng;
  const lat =
    typeof rawLat === "number" && Number.isFinite(rawLat)
      ? rawLat
      : parseFloat(String(rawLat ?? "").replace(",", "."));
  const lng =
    typeof rawLng === "number" && Number.isFinite(rawLng)
      ? rawLng
      : parseFloat(String(rawLng ?? "").replace(",", "."));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }
  return { lat, lng };
}

export interface AddressData {
  street: string;
  city: string;
  postalCode: string;
  country: string;
  apartment?: string;
  latitude?: number;
  longitude?: number;
  formattedAddress?: string;
}

interface GoogleAddressAutocompleteProps {
  id?: string;
  label?: string;
  value?: string;
  onAddressSelect: (address: AddressData) => void;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  placeholder?: string;
  /**
   * `site` : couleurs du mini-site salon (variables `--site-*`, clair ou sombre)
   * au lieu de celles du back-office.
   * `prominent` : grand champ avec icône à gauche, pour les formulaires
   * publics où l'adresse est une question principale (inscription).
   */
  variant?: "default" | "site" | "prominent";
}

/** Classes par variante : champ, liste de suggestions, suggestion, textes. */
const VARIANT_CLASSES = {
  default: {
    label: undefined,
    input: "",
    list: "bg-white border-gray-200",
    option: "hover:bg-gray-50 border-gray-100",
    icon: "text-gray-400",
    main: "text-gray-900",
    secondary: "text-gray-500",
  },
  prominent: {
    label: "text-sm font-medium text-gray-800",
    input:
      "h-14 rounded-2xl border-2 border-gray-200 bg-white pl-12 text-base font-medium text-gray-900 shadow-none placeholder:font-normal placeholder:text-gray-400 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 md:text-base",
    list: "bg-white border-gray-200 rounded-2xl shadow-xl",
    option: "hover:bg-primary/5 border-gray-100 py-3.5",
    icon: "text-gray-400",
    main: "text-gray-900",
    secondary: "text-gray-500",
  },
  site: {
    label: "text-sm font-medium text-site-fg",
    input:
      "h-12 rounded-xl border-site-border-strong bg-site-bg text-[15px] text-site-fg placeholder:text-site-muted focus-visible:ring-site-accent",
    list: "bg-site-bg border-site-border",
    option: "hover:bg-site-surface border-site-border",
    icon: "text-site-muted",
    main: "text-site-fg",
    secondary: "text-site-muted",
  },
} as const;

export function GoogleAddressAutocomplete({
  id = "address",
  label = "Adresse",
  value = "",
  onAddressSelect,
  error,
  disabled = false,
  required = false,
  placeholder = "Rechercher une adresse...",
  variant = "default",
}: GoogleAddressAutocompleteProps) {
  const vc = VARIANT_CLASSES[variant];
  const [query, setQuery] = useState(value);
  const [predictions, setPredictions] = useState<GooglePlacePrediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showPredictions, setShowPredictions] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<AddressData | null>(
    null
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Synchroniser query avec value quand value change depuis l'extérieur
  useEffect(() => {
    if (value !== undefined && value !== query) {
      setQuery(value || "");
      // Réinitialiser la sélection si la valeur change depuis l'extérieur
      if (!value) {
        setSelectedAddress(null);
        setPredictions([]);
        setShowPredictions(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // Fermer les suggestions quand on clique en dehors
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setShowPredictions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Rechercher des prédictions d'adresses
  const searchAddresses = async (searchQuery: string) => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setPredictions([]);
      setShowPredictions(false);
      return;
    }

    setIsLoading(true);
    try {
      const url = `/api/google-places/autocomplete?input=${encodeURIComponent(
        searchQuery.trim()
      )}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.success && data.predictions) {
        setPredictions(data.predictions);
        setShowPredictions(true);
      } else {
        setPredictions([]);
        setShowPredictions(false);
      }
    } catch (error) {
      console.error("Erreur recherche adresses:", error);
      setPredictions([]);
      setShowPredictions(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Récupérer les détails d'une adresse
  const getPlaceDetails = async (
    placeId: string
  ): Promise<GooglePlaceDetails | null> => {
    try {
      // Utiliser l'endpoint API proxy pour éviter les problèmes CORS
      const response = await fetch(
        `/api/google-places/details?place_id=${encodeURIComponent(placeId)}`
      );
      const data = await response.json();

      if (data.success && data.result) {
        return data.result as GooglePlaceDetails;
      }
      return null;
    } catch (error) {
      console.error("Erreur détails adresse:", error);
      return null;
    }
  };

  // Extraire les composants d'adresse
  const extractAddressComponents = (
    details: GooglePlaceDetails
  ): AddressData => {
    const components = details.address_components;
    let street = "";
    let city = "";
    let postalCode = "";
    let country = "Canada";
    const apartment = "";

    // Extraire la rue (street_number + route)
    const streetNumber = components.find((c) =>
      c.types.includes("street_number")
    )?.long_name;
    const route = components.find((c) => c.types.includes("route"))?.long_name;
    if (streetNumber && route) {
      street = `${streetNumber} ${route}`;
    } else if (route) {
      street = route;
    }

    // Extraire la ville
    const locality = components.find((c) =>
      c.types.includes("locality")
    )?.long_name;
    const administrativeAreaLevel1 = components.find((c) =>
      c.types.includes("administrative_area_level_1")
    )?.long_name;
    city = locality || administrativeAreaLevel1 || "";

    // Extraire le code postal
    postalCode =
      components.find((c) => c.types.includes("postal_code"))?.long_name || "";

    // Extraire le pays
    const countryComponent = components.find((c) =>
      c.types.includes("country")
    );
    if (countryComponent) {
      const countryCode = countryComponent.short_name.toLowerCase();
      const countryMap: { [key: string]: string } = {
        ca: "Canada",
        fr: "France",
        sn: "Sénégal",
        be: "Belgique",
        ch: "Suisse",
        ma: "Maroc",
        tn: "Tunisie",
        dz: "Algérie",
      };
      country = countryMap[countryCode] || countryComponent.long_name;
    }

    const coords = extractLatLngFromGeometry(details);

    return {
      street,
      city,
      postalCode,
      country,
      apartment,
      latitude: coords?.lat,
      longitude: coords?.lng,
      formattedAddress: details.formatted_address,
    };
  };

  // Gérer le changement de texte avec debounce
  const handleTextChange = (text: string) => {
    setQuery(text);
    setSelectedAddress(null);

    if (!text.trim()) {
      setShowPredictions(false);
      setPredictions([]);
      return;
    }

    setShowPredictions(true);

    // Debounce la recherche
    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    debounceTimeout.current = setTimeout(() => {
      searchAddresses(text);
    }, 300);
  };

  // Gérer la sélection d'une prédiction
  const handleSelectPrediction = async (prediction: GooglePlacePrediction) => {
    setQuery(prediction.description);
    setShowPredictions(false);
    setPredictions([]);
    setIsLoading(true);

    try {
      const details = await getPlaceDetails(prediction.place_id);
      if (details) {
        const addressData = extractAddressComponents(details);
        setSelectedAddress(addressData);
        onAddressSelect(addressData);
      }
    } catch (error) {
      console.error("Erreur sélection adresse:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <Label htmlFor={id} className={vc.label}>
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </Label>
      )}
      <div className="relative mt-1">
        {variant === "prominent" && (
          <MapPin className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-primary" />
        )}
        <Input
          ref={inputRef}
          id={id}
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={(e) => handleTextChange(e.target.value)}
          onFocus={() => {
            if (query.length >= 2 && predictions.length > 0) {
              setShowPredictions(true);
            } else if (query.length >= 2 && !isLoading) {
              // Déclencher une recherche si on a déjà du texte
              searchAddresses(query);
            }
          }}
          disabled={disabled}
          autoComplete="off"
          aria-invalid={!!error}
          className={`pr-10 ${vc.input} ${error ? "border-red-400" : ""}`}
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <Loader2 className={`w-4 h-4 animate-spin ${vc.icon}`} />
          </div>
        )}
        {!isLoading && selectedAddress && variant !== "prominent" && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <MapPin className="w-4 h-4 text-green-500" />
          </div>
        )}
      </div>

      {/* Suggestions */}
      {showPredictions && predictions.length > 0 && (
        <div className={`absolute z-50 w-full mt-1 border rounded-md shadow-lg max-h-72 overflow-y-auto ${vc.list}`}>
          {predictions.map((prediction) => (
            <button
              key={prediction.place_id}
              type="button"
              onClick={() => handleSelectPrediction(prediction)}
              className={`w-full px-4 py-3 text-left transition-colors border-b last:border-b-0 ${vc.option}`}
            >
              <div className="flex items-start gap-3">
                <MapPin className={`w-4 h-4 mt-0.5 flex-shrink-0 ${vc.icon}`} />
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${vc.main}`}>
                    {prediction.structured_formatting.main_text}
                  </p>
                  <p className={`text-xs mt-0.5 ${vc.secondary}`}>
                    {prediction.structured_formatting.secondary_text}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
    </div>
  );
}
