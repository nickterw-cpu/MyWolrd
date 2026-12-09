// Ajuste da foto da peça: zoom leve que aproxima a roupa sem nunca cortá-la.

const dist = (d, i, c) => Math.max(Math.abs(d[i] - c[0]), Math.abs(d[i + 1] - c[1]), Math.abs(d[i + 2] - c[2]));
const median = (list) => { const s = [...list].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0; };

// Caixa da roupa: em foto sem fundo, o que não é transparente; senão, o que difere da cor das bordas.
export function garmentBox({ data, width, height }) {
  const border = [];
  for (let x = 0; x < width; x++) border.push(x, (height - 1) * width + x);
  for (let y = 1; y < height - 1; y++) border.push(y * width, y * width + width - 1);
  const transparentEdges = border.filter((p) => data[p * 4 + 3] < 16).length > border.length * 0.6;
  const color = transparentEdges ? null : [0, 1, 2].map((c) => median(border.map((p) => data[p * 4 + c])));
  // o próprio fundo varia (luz, ruído): ignora variações do tamanho das que aparecem nas bordas
  const tolerance = color ? Math.max(14, border.map((p) => dist(data, p * 4, color)).sort((a, b) => a - b)[Math.floor(border.length * 0.95)] + 6) : 0;
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    const isGarment = transparentEdges ? data[i + 3] >= 16 : data[i + 3] >= 16 && dist(data, i, color) > tolerance;
    if (!isGarment) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return x1 < 0 ? { x: 0, y: 0, w: width, h: height } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// t de 0 (foto inteira) a 1 (justo na roupa com margem de 5%). Sempre contém a roupa inteira.
export function zoomFrame(width, height, box, t) {
  const m = Math.round(Math.max(box.w, box.h) * 0.05);
  const tight = { x: Math.max(0, box.x - m), y: Math.max(0, box.y - m) };
  tight.w = Math.min(width, box.x + box.w + m) - tight.x;
  tight.h = Math.min(height, box.y + box.h + m) - tight.y;
  const k = Math.min(1, Math.max(0, t));
  const x = Math.floor(tight.x * k), y = Math.floor(tight.y * k);
  const right = Math.ceil(width + (tight.x + tight.w - width) * k), bottom = Math.ceil(height + (tight.y + tight.h - height) * k);
  return { x, y, w: right - x, h: bottom - y };
}
