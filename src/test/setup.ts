import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
import i18n from "../lib/i18n";

i18n.changeLanguage("en");

// Pure-logic suites opt into the node environment, where there is no DOM.
if (typeof window !== "undefined") {
  afterEach(() => {
    cleanup();
    delete (window as { phantom?: unknown }).phantom;
  });
}
