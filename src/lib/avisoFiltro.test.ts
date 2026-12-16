import { describe, expect, it } from "vitest";
import { textoAvisoFiltro } from "./avisoFiltro";

describe("textoAvisoFiltro", () => {
  it("sem escola acrescentada", () => {
    expect(textoAvisoFiltro(1)).toBe("Exibindo 1 escola filtrada");
    expect(textoAvisoFiltro(5)).toBe("Exibindo 5 escolas filtradas");
  });

  it("com a escola em foco acrescentada", () => {
    expect(textoAvisoFiltro(1, 1)).toBe("Exibindo 1 escola filtrada + 1");
    expect(textoAvisoFiltro(5, 1)).toBe("Exibindo 5 escolas filtradas + 1");
  });
});
