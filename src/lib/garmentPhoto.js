// Tratamento das fotos de roupa (sem internet): reconhece o fundo, tira fundo liso, enquadra e avalia a qualidade.
// Trabalha com { data: Uint8ClampedArray RGBA, width, height } (o mesmo formato do ImageData do canvas).

const dist = (d, i, c) => Math.max(Math.abs(d[i] - c[0]), Math.abs(d[i + 1] - c[1]), Math.abs(d[i + 2] - c[2]));
const median = (list) => { const s = [...list].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0; };

function borderIndexes(width, height) {
  const out = [];
  for (let x = 0; x < width; x++) { out.push(x); out.push((height - 1) * width + x); }
  for (let y = 1; y < height - 1; y++) { out.push(y * width); out.push(y * width + width - 1); }
  return out;
}

// kind: "transparent" (já recortada) | "plain" (fundo liso, dá para tirar) | "complex" (fundo variado)
export function analyzeBackground({ data, width, height }) {
  const border = borderIndexes(width, height);
  const opaque = border.filter((p) => data[p * 4 + 3] >= 16);
  if (opaque.length < border.length * 0.4) return { kind: "transparent", color: null };
  const color = [0, 1, 2].map((c) => median(opaque.map((p) => data[p * 4 + c])));
  const close = opaque.filter((p) => dist(data, p * 4, color) <= 40).length;
  return { kind: close >= opaque.length * 0.85 ? "plain" : "complex", color };
}

// Tira (deixa transparente) o fundo liso que encosta nas bordas. Muda a imagem; devolve a fração removida.
export function removeBackground(image, color, tolerance = 42) {
  const { data, width, height } = image;
  const total = width * height;
  const gone = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0, tail = 0;
  const isBg = (p) => data[p * 4 + 3] < 16 || dist(data, p * 4, color) <= tolerance;
  for (const p of borderIndexes(width, height)) if (!gone[p] && isBg(p)) { gone[p] = 1; queue[tail++] = p; }
  while (head < tail) {
    const p = queue[head++];
    const x = p % width, y = (p - x) / width;
    const next = [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, y > 0 ? p - width : -1, y < height - 1 ? p + width : -1];
    for (const q of next) if (q >= 0 && !gone[q] && isBg(q)) { gone[q] = 1; queue[tail++] = q; }
  }
  for (let p = 0; p < total; p++) if (gone[p]) data[p * 4 + 3] = 0;
  // borda suave: pixels da peça encostados no fundo e parecidos com ele ficam meio transparentes
  for (let p = 0; p < total; p++) {
    if (gone[p]) continue;
    const x = p % width;
    const touches = (x > 0 && gone[p - 1]) || (x < width - 1 && gone[p + 1]) || (p >= width && gone[p - width]) || (p + width < total && gone[p + width]);
    if (!touches) continue;
    const d = dist(data, p * 4, color);
    if (d < tolerance * 2) data[p * 4 + 3] = Math.min(data[p * 4 + 3], Math.round(255 * (d - tolerance) / tolerance) + 64);
  }
  return { removed: tail / total };
}

// Caixa do que não é transparente.
export function contentBox({ data, width, height }, alpha = 16) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (data[(y * width + x) * 4 + 3] < alpha) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// Enquadra a caixa com zoom (1 = justo na peça; <1 afasta e deixa sobra; >1 aproxima e corta), mantendo o centro.
export function frameBox(box, zoom = 1) {
  const w = Math.round(box.w / zoom), h = Math.round(box.h / zoom);
  return { x: Math.round(box.x + box.w / 2 - w / 2), y: Math.round(box.y + box.h / 2 - h / 2), w, h };
}

// Nitidez: variação do laplaciano no cinza (só onde a peça aparece).
export function sharpness({ data, width, height }) {
  const g = new Float32Array(width * height);
  for (let p = 0; p < g.length; p++) g[p] = 0.299 * data[p * 4] + 0.587 * data[p * 4 + 1] + 0.114 * data[p * 4 + 2];
  let n = 0, sum = 0, sum2 = 0;
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
    const p = y * width + x;
    if (data[p * 4 + 3] < 200) continue;
    const v = 4 * g[p] - g[p - 1] - g[p + 1] - g[p - width] - g[p + width];
    n++; sum += v; sum2 += v * v;
  }
  if (!n) return 0;
  const mean = sum / n;
  return sum2 / n - mean * mean;
}

export const MIN_SIDE = 400;
export const MIN_SHARPNESS = 3; // calibrado em fotos reais: tecido liso nítido fica ~4+, foto borrada ~1–2

// Avisos para a pessoa (vazio = foto no padrão).
export function photoReport({ background, removed, contentW, contentH, sharpness: sharp }) {
  const msgs = [];
  if (background === "complex" && !removed) msgs.push("Não consegui tirar o fundo: ele tem muitos detalhes. Para ficar no padrão, fotografe a peça esticada numa superfície lisa (parede, lençol ou cartolina).");
  if (Math.min(contentW, contentH) < MIN_SIDE) msgs.push("Resolução baixa: a foto pode ficar granulada. Se puder, use uma foto maior ou mais de perto.");
  if (sharp < MIN_SHARPNESS) msgs.push("A foto parece desfocada. Tente com mais luz e o celular parado.");
  return msgs;
}

// Caixa do que difere do fundo (mesmo pouco): serve para cortar as sobras quando o fundo não pôde sair.
export function subjectBox({ data, width, height }, color, tolerance = 10) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (dist(data, (y * width + x) * 4, color) <= tolerance) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
