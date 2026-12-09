import { describe, expect, it } from "vitest";
import { garmentParts, defaultPart, cutOutParts } from "./garmentSegments.js";

const mask = (w, h, fill) => { const data = new Uint8ClampedArray(w * h); for (let i = 0; i < w * h; i++) data[i] = fill(i % w, Math.floor(i / w)) ? 255 : 0; return { data, width: w, height: h, channels: 1 }; };

describe("partes de roupa reconhecidas na foto", () => {
  const segs = [
    { label: "Background", mask: mask(10, 10, (x, y) => y < 2) },
    { label: "Face", mask: mask(10, 10, (x, y) => y === 2) },
    { label: "Upper-clothes", mask: mask(10, 10, (x, y) => y >= 3 && y < 6) },
    { label: "Pants", mask: mask(10, 10, (x, y) => y >= 6 && y < 8) },
    { label: "Left-shoe", mask: mask(10, 10, (x, y) => y === 9 && x < 5) },
    { label: "Right-shoe", mask: mask(10, 10, (x, y) => y === 9 && x >= 5) },
  ];

  it("lista só as roupas, em português, juntando os dois sapatos, da maior para a menor", () => {
    const parts = garmentParts(segs);
    expect(parts.map((p) => p.name)).toEqual(["Blusa / parte de cima", "Calça / short", "Sapatos"]);
    expect(parts[2].labels).toEqual(["Left-shoe", "Right-shoe"]);
  });

  it("sugere a parte que combina com a categoria da peça (ou a maior)", () => {
    const parts = garmentParts(segs);
    expect(defaultPart(parts, "Calças").name).toBe("Calça / short");
    expect(defaultPart(parts, "Croppeds").name).toBe("Blusa / parte de cima");
    expect(defaultPart(parts, "Acessórios").name).toBe("Blusa / parte de cima");
    expect(defaultPart([], "Calças")).toBe(null);
  });

  it("deixa transparente tudo que não é a roupa escolhida (modelo, pele, fundo)", () => {
    const data = new Uint8ClampedArray(10 * 10 * 4).fill(255);
    const image = { data, width: 10, height: 10 };
    const kept = cutOutParts(image, segs, ["Upper-clothes"]);
    expect(kept).toBeCloseTo(0.3);
    expect(data[(4 * 10 + 4) * 4 + 3]).toBe(255); // blusa fica
    expect(data[(2 * 10 + 4) * 4 + 3]).toBe(0); // rosto sai
    expect(data[(7 * 10 + 4) * 4 + 3]).toBe(0); // calça sai
  });

  it("funciona mesmo se a máscara vier em outro tamanho", () => {
    const image = { data: new Uint8ClampedArray(20 * 20 * 4).fill(255), width: 20, height: 20 };
    cutOutParts(image, [{ label: "Dress", mask: mask(10, 10, (x) => x < 5) }], ["Dress"]);
    expect(image.data[(10 * 20 + 3) * 4 + 3]).toBe(255);
    expect(image.data[(10 * 20 + 15) * 4 + 3]).toBe(0);
  });
});
