"use client";

import { AlertCircle, Home, RefreshCw, Scissors } from "lucide-react";
import { useTranslations } from "next-intl";
import { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/** Écran de repli (composant fonction : les hooks next-intl sont interdits dans une classe). */
function ErrorFallback({
  onReset,
  onGoHome,
}: {
  onReset: () => void;
  onGoHome: () => void;
}) {
  const t = useTranslations("common.errorPages.error");
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FEFCF9] px-4">
      <div className="w-full max-w-md">
        <div className="rounded-2xl bg-white p-8 shadow-lg">
          {/* Logo/Icon */}
          <div className="mb-6 flex justify-center">
            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-[#F0F4F1] blur-xl"></div>
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-[#F0F4F1]">
                <Scissors className="h-10 w-10 text-[#53745D]" />
              </div>
            </div>
          </div>

          {/* Error Icon */}
          <div className="mb-6 flex justify-center">
            <div className="rounded-full bg-red-50 p-3">
              <AlertCircle className="h-8 w-8 text-red-500" />
            </div>
          </div>

          {/* Title */}
          <h1 className="mb-3 text-center text-2xl font-bold text-gray-900">
            {t("title")}
          </h1>

          {/* Message */}
          <p className="mb-2 text-center text-gray-600">
            {t("description")}
          </p>
          <p className="mb-8 text-center text-sm text-gray-500">
            {t("reassurance")}
          </p>

          {/* Actions */}
          <div className="space-y-3">
            <button
              onClick={onReset}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#53745D] px-6 py-3 font-medium text-white transition-all hover:bg-[#4A6854] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#53745D] focus:ring-offset-2"
            >
              <RefreshCw className="h-4 w-4" />
              {t("retry")}
            </button>
            <button
              onClick={onGoHome}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-6 py-3 font-medium text-gray-700 transition-all hover:bg-gray-50 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-2"
            >
              <Home className="h-4 w-4" />
              {t("backHome")}
            </button>
          </div>

          {/* Help Text */}
          <p className="mt-6 text-center text-xs text-gray-400">
            {t("help")}
          </p>
        </div>
      </div>
    </div>
  );
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("❌ Erreur capturée par ErrorBoundary:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  handleGoHome = () => {
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      return (
        <ErrorFallback onReset={this.handleReset} onGoHome={this.handleGoHome} />
      );
    }

    return this.props.children;
  }
}
