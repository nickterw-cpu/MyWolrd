// Recorte da roupa numa foto com modelo: a IA (segformer de roupas) devolve uma máscara por parte;
// aqui escolhemos as partes de roupa e apagamos o resto (pessoa, pele, cabelo, fundo).

const PART_NAMES = {
  "Upper-clothes": "Blusa / parte de cima", Dress: "Vestido", Skirt: "Saia", Pants: "Calça / short",
  Belt: "Cinto", "Left-shoe": "Sapatos", "Right-shoe": "Sapatos", Bag: "Bolsa", Scarf: "Lenço", Hat: "Chapéu", Sunglasses: "Óculos",
};

const CATEGORY_PART = {
  Blusas: "Blusa / parte de cima", Camisetas: "Blusa / parte de cima", Croppeds: "Blusa / parte de cima", Casacos: "Blusa / parte de cima",
  Jaquetas: "Blusa / parte de cima", "Roupas esportivas": "Blusa / parte de cima", Calças: "Calça / short", Shorts: "Calça / short",
  Saias: "Saia", Vestidos: "Vestido", Macacões: "Vestido", Sapatos: "Sapatos", Bolsas: "Bolsa",
};

const area = (mask) => { let n = 0; for (let i = 0; i < mask.data.length; i += mask.channels || 1) if (mask.data[i] > 127) n++; return n / (mask.width * mask.height); };

export function garmentParts(segments) {
  const byName = new Map();
  for (const seg of segments || []) {
    const name = PART_NAMES[seg.label];
    if (!name || !seg.mask) continue;
    const part = byName.get(name) || { name, labels: [], area: 0 };
    part.labels.push(seg.label);
    part.area += area(seg.mask);
    byName.set(name, part);
  }
  return [...byName.values()].filter((p) => p.area > 0).sort((a, b) => b.area - a.area);
}

export function defaultPart(parts, category) {
  if (!parts.length) return null;
  return parts.find((p) => p.name === CATEGORY_PART[category]) || parts[0];
}

// Apaga (alpha 0) o que não está nas partes escolhidas. Muda a imagem; devolve a fração que ficou.
export function cutOutParts(image, segments, labels) {
  const { data, width, height } = image;
  const masks = (segments || []).filter((s) => labels.includes(s.label) && s.mask).map((s) => s.mask);
  let kept = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const on = masks.some((m) => {
      const mx = Math.min(m.width - 1, Math.floor((x * m.width) / width)), my = Math.min(m.height - 1, Math.floor((y * m.height) / height));
      return m.data[(my * m.width + mx) * (m.channels || 1)] > 127;
    });
    if (on) kept++; else data[(y * width + x) * 4 + 3] = 0;
  }
  return kept / (width * height);
}
