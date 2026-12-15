import { describe, expect, it } from "vitest";
import {
  buildMultilingualPayload,
  getFilledLocales,
  getMissingLocales,
  initMultilingualValues,
} from "../multilingualForm";

describe("multilingualForm", () => {
  it("initializes values from root fields + source_locale + translations", () => {
    const entity = {
      name: "Vasco da Gama",
      description: "Navegador português",
      source_locale: "pt-BR",
      translations: {
        "pt-BR": { name: "Vasco da Gama", description: "Navegador português" },
        en: { name: "Vasco da Gama", description: "Portuguese navigator" },
      },
    };

    const values = initMultilingualValues(entity, ["name", "description"]);
    expect(values["pt-BR"]).toEqual({
      name: "Vasco da Gama",
      description: "Navegador português",
    });
    expect(values.en).toEqual({
      name: "Vasco da Gama",
      description: "Portuguese navigator",
    });
    expect(values.es).toEqual({
      name: "",
      description: "",
    });
  });

  it("falls back to pt-BR when source_locale is missing", () => {
    const entity = {
      name: "Lisboa",
      description: "Porto de partida",
    };

    const values = initMultilingualValues(entity, ["name", "description"]);
    expect(values["pt-BR"]).toEqual({
      name: "Lisboa",
      description: "Porto de partida",
    });
    expect(values.en).toEqual({ name: "", description: "" });
  });

  it("detects missing and filled locales accurately", () => {
    const values = initMultilingualValues(
      {
        name: "Calecute",
        description: "Porto na Índia",
        source_locale: "pt-BR",
        translations: {
          en: { name: "Calicut", description: "" },
        },
      },
      ["name", "description"]
    );

    expect(getFilledLocales(values, ["name", "description"])).toEqual(["pt-BR", "en"]);
    expect(getMissingLocales(values, ["name", "description"])).toEqual(["en", "es"]);
  });

  it("builds payload preferring complete primary locale and preserving translations", () => {
    const values = initMultilingualValues(null, ["name", "description"]);
    values.en = { name: "Caravel", description: "Lateen-rigged vessel" };
    values["pt-BR"] = { name: "", description: "" };
    values.es = { name: "Carabela", description: "Embarcación ligera" };

    const payload = buildMultilingualPayload(
      values,
      ["name", "description"],
      "pt-BR",
      ["name", "description"]
    );

    expect(payload.source_locale).toBe("en");
    expect(payload.name).toBe("Caravel");
    expect(payload.description).toBe("Lateen-rigged vessel");
    expect(payload.translations).toEqual({
      en: { name: "Caravel", description: "Lateen-rigged vessel" },
      es: { name: "Carabela", description: "Embarcación ligera" },
    });
  });
});
