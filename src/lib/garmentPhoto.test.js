import { describe, expect, it } from "vitest";
import { frameBox } from "./garmentPhoto.js";

describe("ajuste do tamanho da peça na foto", () => {
  it("enquadra com o zoom pedido, mantendo o centro", () => {
    const box = { x: 20, y: 30, w: 40, h: 60 };
    expect(frameBox(box, 1)).toEqual(box);
    expect(frameBox(box, 0.5)).toEqual({ x: 0, y: 0, w: 80, h: 120 }); // afastar: sobra em volta
    expect(frameBox(box, 2)).toEqual({ x: 30, y: 45, w: 20, h: 30 }); // aproximar: corta as bordas
  });
});
