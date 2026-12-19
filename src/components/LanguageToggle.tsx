import { Languages } from "lucide-react";
import { useTranslation } from "react-i18next";

export function LanguageToggle() {
  const { t, i18n } = useTranslation();
  const target = t("app.switch_lang");
  return (
    <button
      type="button"
      lang={target}
      onClick={() => i18n.changeLanguage(target)}
      className="inline-flex h-10 items-center gap-2 rounded-md px-2.5 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
    >
      <Languages className="size-[18px]" aria-hidden />
      {t("app.switch_to")}
    </button>
  );
}
