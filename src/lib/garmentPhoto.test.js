import { describe, expect, it } from "vitest";
import { analyzeBackground, removeBackground, contentBox, frameBox, sharpness, photoReport, subjectBox } from "./garmentPhoto.js";

// Imagem RGBA de teste: fundo de uma cor e um retângulo (a "peça") de outra.
function img(w, h, bg, fg, rect, noise = 0) {
  const data = new Uint8ClampedArray(w * h * 4);
  let seed = 1;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - 0.5) * 2 * noise; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const inside = rect && x >= rect[0] && y >= rect[1] && x < rect[2] && y < rect[3];
    const c = inside ? fg : bg;
    const i = (y * w + x) * 4;
    data[i] = c[0] + rnd(); data[i + 1] = c[1] + rnd(); data[i + 2] = c[2] + rnd(); data[i + 3] = c[3] ?? 255;
  }
  return { data, width: w, height: h };
}

describe("fundo da foto", () => {
  it("reconhece fundo transparente, liso e variado", () => {
    expect(analyzeBackground(img(40, 50, [0, 0, 0, 0], [200, 0, 0], [10, 10, 30, 40])).kind).toBe("transparent");
    const plain = analyzeBackground(img(40, 50, [235, 232, 228], [20, 20, 20], [10, 10, 30, 40], 6));
    expect(plain.kind).toBe("plain");
    const busy = img(40, 50, [0, 0, 0], [0, 0, 0], null);
    for (let i = 0; i < busy.data.length; i += 4) { busy.data[i] = (i * 37) % 255; busy.data[i + 1] = (i * 91) % 255; busy.data[i + 2] = (i * 13) % 255; }
    expect(analyzeBackground(busy).kind).toBe("complex");
  });

  it("tira o fundo liso ligado às bordas e mantém a peça", () => {
    const im = img(40, 50, [240, 240, 240], [30, 60, 160], [10, 10, 30, 40], 5);
    const { removed } = removeBackground(im, analyzeBackground(im).color);
    expect(im.data[3]).toBe(0); // canto virou transparente
    expect(im.data[(20 * 40 + 20) * 4 + 3]).toBe(255); // meio da peça continua
    expect(removed).toBeGreaterThan(0.5);
  });

  it("tira fundo preto também (como as fotos que vieram escuras)", () => {
    const im = img(30, 30, [0, 0, 0], [140, 20, 40], [8, 8, 22, 22]);
    removeBackground(im, analyzeBackground(im).color);
    expect(im.data[3]).toBe(0);
    expect(im.data[(15 * 30 + 15) * 4 + 3]).toBe(255);
  });
});

describe("enquadramento", () => {
  it("acha a caixa da peça e enquadra com o zoom pedido", () => {
    const im = img(100, 100, [0, 0, 0, 0], [10, 10, 10], [20, 30, 60, 90]);
    expect(contentBox(im)).toEqual({ x: 20, y: 30, w: 40, h: 60 });
    expect(frameBox({ x: 20, y: 30, w: 40, h: 60 }, 1)).toEqual({ x: 20, y: 30, w: 40, h: 60 });
    const far = frameBox({ x: 20, y: 30, w: 40, h: 60 }, 0.5); // afastar: sobra em volta, mesmo centro
    expect(far).toEqual({ x: 0, y: 0, w: 80, h: 120 });
    const near = frameBox({ x: 20, y: 30, w: 40, h: 60 }, 2); // aproximar: corta as bordas
    expect(near).toEqual({ x: 30, y: 45, w: 20, h: 30 });
  });
});

describe("qualidade", () => {
  it("foto nítida pontua mais que foto lisa/borrada", () => {
    const sharp = img(40, 40, [255, 255, 255], [0, 0, 0], null);
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) if ((x + y) % 2) { const i = (y * 40 + x) * 4; sharp.data[i] = sharp.data[i + 1] = sharp.data[i + 2] = 0; }
    const flat = img(40, 40, [128, 128, 128], [0, 0, 0], null);
    expect(sharpness(sharp)).toBeGreaterThan(sharpness(flat));
  });

  it("avisa resolução baixa, foto borrada e fundo que não deu para tirar", () => {
    const msgs = photoReport({ background: "complex", removed: false, contentW: 200, contentH: 260, sharpness: 2 });
    expect(msgs.join(" ")).toMatch(/fundo/i);
    expect(msgs.join(" ")).toMatch(/resolução/i);
    expect(msgs.join(" ")).toMatch(/desfocada/i);
    expect(photoReport({ background: "plain", removed: true, contentW: 700, contentH: 900, sharpness: 400 })).toEqual([]);
  });
});

describe("peça clara em fundo claro", () => {
  it("acha a peça pelo contraste mesmo sem conseguir tirar o fundo (para cortar as sobras)", () => {
    const im = img(100, 120, [255, 255, 255], [236, 236, 236], [40, 50, 70, 90]);
    expect(subjectBox(im, [255, 255, 255])).toEqual({ x: 40, y: 50, w: 30, h: 40 });
    expect(subjectBox(img(20, 20, [255, 255, 255], [0, 0, 0], null), [255, 255, 255])).toBe(null);
  });
});
