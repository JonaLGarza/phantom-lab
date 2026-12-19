import { afterEach, describe, expect, it, vi } from "vitest";
import i18n, { detectLang } from "../i18n";

describe("detectLang", () => {
  it("prefers ?lang= over the stored choice and the browser", () => {
    expect(detectLang("?lang=es", "en", "en-US")).toBe("es");
    expect(detectLang("?lang=en", "es", "es-MX")).toBe("en");
  });

  it("falls back to the stored choice, then the browser language", () => {
    expect(detectLang("?lang=fr", "es", "en-US")).toBe("es");
    expect(detectLang("", null, "es-MX")).toBe("es");
    expect(detectLang("", "de", "pt-BR")).toBe("en");
    expect(detectLang("", null, undefined)).toBe("en");
  });
});

describe("language changes", () => {
  // Newer Node versions shadow jsdom's localStorage, so provide one explicitly.
  afterEach(() => vi.unstubAllGlobals());

  it("update <html lang>, the title and the stored choice", async () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    });
    await i18n.changeLanguage("es");
    expect(document.documentElement.lang).toBe("es");
    expect(document.title).toMatch(/wallet Phantom/);
    expect(localStorage.getItem("phantom-lab:lang")).toBe("es");
    await i18n.changeLanguage("en");
    expect(document.documentElement.lang).toBe("en");
  });

  it("still works when storage is unavailable", async () => {
    vi.stubGlobal("localStorage", undefined);
    await i18n.changeLanguage("es");
    expect(document.documentElement.lang).toBe("es");
    await i18n.changeLanguage("en");
  });
});
