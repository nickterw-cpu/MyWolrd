// Ajuste da foto da peça: enquadra a caixa com zoom (1 = foto inteira; <1 afasta e deixa sobra; >1 aproxima e corta), mantendo o centro.
export function frameBox(box, zoom = 1) {
  const w = Math.round(box.w / zoom), h = Math.round(box.h / zoom);
  return { x: Math.round(box.x + box.w / 2 - w / 2), y: Math.round(box.y + box.h / 2 - h / 2), w, h };
}
