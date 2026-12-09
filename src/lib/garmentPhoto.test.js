import { describe, expect, it } from "vitest";
import { garmentBox, zoomFrame } from "./garmentPhoto.js";

function img(w, h, bg, fg, rect) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = rect && x >= rect[0] && y >= rect[1] && x < rect[2] && y < rect[3] ? fg : bg;
    data.set([c[0], c[1], c[2], c[3] ?? 255], (y * w + x) * 4);
  }
  return { data, width: w, height: h };
}

describe("onde está a roupa na foto", () => {
  it("acha a roupa em foto sem fundo (transparente)", () => {
    expect(garmentBox(img(100, 100, [0, 0, 0, 0], [10, 10, 10], [20, 30, 60, 90]))).toEqual({ x: 20, y: 30, w: 40, h: 60 });
  });
  it("acha roupa clara em fundo branco pelo contraste", () => {
    expect(garmentBox(img(100, 120, [255, 255, 255], [225, 225, 225], [40, 50, 70, 90]))).toEqual({ x: 40, y: 50, w: 30, h: 40 });
  });
  it("tolera fundo com variação de luz (como foto de celular)", () => {
    const im = img(100, 120, [214, 200, 182], [30, 30, 30], [30, 40, 70, 100]);
    for (let y = 0; y < 120; y++) for (let x = 0; x < 100; x++) {
      const i = (y * 100 + x) * 4; if (x >= 30 && x < 70 && y >= 40 && y < 100) continue;
      const shade = Math.round(y / 5) + ((x * 7 + y * 13) % 21) - 10; // degradê + ruído forte (foto de celular)
      im.data[i] -= shade; im.data[i + 1] -= shade; im.data[i + 2] -= shade;
    }
    expect(garmentBox(im)).toEqual({ x: 30, y: 40, w: 40, h: 60 });
  });
  it("sem roupa reconhecível: a foto inteira", () => {
    expect(garmentBox(img(20, 30, [255, 255, 255], [0, 0, 0], null))).toEqual({ x: 0, y: 0, w: 20, h: 30 });
  });
});

describe("zoom leve que nunca corta a roupa", () => {
  const box = { x: 40, y: 50, w: 30, h: 40 };
  it("no começo mostra a foto inteira", () => {
    expect(zoomFrame(100, 120, box, 0)).toEqual({ x: 0, y: 0, w: 100, h: 120 });
  });
  it("no máximo fica justo na roupa, com uma margem pequena", () => {
    const f = zoomFrame(100, 120, box, 1);
    expect(f.x).toBeLessThanOrEqual(40); expect(f.y).toBeLessThanOrEqual(50);
    expect(f.x + f.w).toBeGreaterThanOrEqual(70); expect(f.y + f.h).toBeGreaterThanOrEqual(90);
    expect(f.w).toBeLessThan(40); expect(f.h).toBeLessThan(50);
  });
  it("em qualquer ponto do zoom a roupa inteira continua dentro", () => {
    for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const f = zoomFrame(100, 120, box, t);
      expect(f.x <= 40 && f.y <= 50 && f.x + f.w >= 70 && f.y + f.h >= 90).toBe(true);
    }
  });
});
