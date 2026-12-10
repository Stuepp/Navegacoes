import { describe, expect, it } from "vitest";
import { getLocalizedText } from "../localizeEntity";

describe("getLocalizedText", () => {
  const sample = {
    name: "Viagem à Índia",
    description: "Primeira expedição marítima.",
    source_locale: "pt-BR",
    translations: {
      en: {
        name: "Voyage to India",
        description: "First maritime expedition.",
      },
      es: {
        name: "Viaje a la India",
      },
    },
  };

  it("returns translated value when target locale has a non-empty entry", () => {
    expect(getLocalizedText(sample, "name", "en")).toBe("Voyage to India");
    expect(getLocalizedText(sample, "name", "es")).toBe("Viaje a la India");
  });

  it("falls back to base field when locale or field translation is missing", () => {
    expect(getLocalizedText(sample, "description", "es")).toBe(
      "Primeira expedição marítima."
    );
    expect(getLocalizedText(sample, "name", "pt-BR")).toBe("Viagem à Índia");
  });

  it("handles null or undefined entities safely", () => {
    expect(getLocalizedText<typeof sample>(null, "name", "en")).toBe("");
    expect(getLocalizedText<typeof sample>(undefined, "name", "es")).toBe("");
  });
});
