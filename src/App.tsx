import { lazy, Suspense } from "react";
import { FlaskConical } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguageToggle } from "./components/LanguageToggle";
import { ThemeToggle } from "./components/ThemeToggle";

// The panels pull in @solana/web3.js; the heading paints before they arrive.
const Web3Lab = lazy(() => import("./components/lab/Web3Lab"));

export default function App() {
  const { t } = useTranslation();
  return (
    <>
      <a href="#main" className="skip-link">
        {t("app.skip")}
      </a>
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
          <span className="flex items-center gap-2 font-semibold">
            <FlaskConical className="size-5 text-primary" aria-hidden />
            Phantom Lab
          </span>
          <div className="flex items-center gap-1">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl px-5 pt-12 pb-8 outline-none sm:px-8 md:pt-20">
        <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
          {t("web3lab.heading")}
        </h1>
        <p className="mt-4 mb-14 max-w-[62ch] text-lg text-muted-foreground">{t("web3lab.intro")}</p>
        <Suspense fallback={<div className="min-h-[100svh]" aria-busy="true" />}>
          <Web3Lab />
        </Suspense>
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-2 px-5 py-6 text-sm text-muted-foreground sm:px-8">
          <span>{t("app.author")}</span>
          <a
            className="underline underline-offset-4 hover:text-foreground"
            href="https://jonalgarza.github.io/porfolio/"
          >
            {t("app.portfolio")}
          </a>
        </div>
      </footer>
    </>
  );
}
