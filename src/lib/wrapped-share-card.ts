/**
 * Genera la imagen compartible del Wrapped con Canvas, en el cliente. Es lo que
 * se manda a Instagram / WhatsApp / Facebook o se descarga.
 *
 * Soporta varios estilos (claro, oscuro, degradado, dorado) y dos formatos:
 * historia (1080×1920) y publicación cuadrada (1080×1080).
 */

export interface ShareCardSpec {
  /** Texto pequeño en mayúsculas sobre el titular (ej. "Margarita escuchó"). */
  eyebrow?: string;
  /** Titular grande (nombre, cifra, frase corta). */
  headline: string;
  /** Línea bajo el titular. */
  sub?: string;
  /** Renglones adicionales (lista, cita…). */
  lines?: string[];
  /** Foto redonda opcional (ganador). Si no carga, se dibujan las iniciales. */
  photo?: { src?: string; initials: string };
  /** Color de acento del titular. */
  accent?: string;
  /** Ícono 3D principal (nombre de archivo en `brand.iconBase`, sin .png). Se dibuja sobre la esquina de la tarjeta. */
  icon?: string;
  /** Ícono pequeño por renglón de `lines` (misma longitud; undefined = sin ícono). */
  lineIcons?: Array<string | undefined>;
}

export interface ShareCardBrand {
  logoSrc: string;
  marca: string; // "Wrapped"
  marcaSub: string; // "Academia de la Excelencia"
  evento: string; // "Torneo de la Excelencia 2026"
  url: string; // texto del pie
  /** Carpeta de los íconos 3D (p. ej. "/torneo-2026/clay"). */
  iconBase?: string;
}

export type ShareThemeId = "claro" | "oscuro" | "gradiente" | "dorado";
export type ShareFormat = "historia" | "cuadrado";

export interface ShareCardOptions {
  theme: ShareThemeId;
  format: ShareFormat;
}

interface Theme {
  id: ShareThemeId;
  label: string;
  /** Colores para la muestra en la UI (de arriba a abajo). */
  swatch: [string, string];
  bg: string | string[]; // color plano o degradado vertical
  blobs: Array<[string, number]>; // color + alpha
  card: string;
  cardBorder: string;
  cardShadow: string;
  ink: string; // texto principal dentro de la tarjeta
  muted: string;
  headerInk: string; // marca sobre el fondo
  headerSub: string;
  pillBg: string;
  pillFg: string;
  /** Píldora dentro de la tarjeta (si no se indica, usa pillBg/pillFg). */
  cardPillBg?: string;
  cardPillFg?: string;
  footer: string;
  footerSub: string;
  /** Degradado del titular corto (cifras, año). */
  headlineGradient: [string, string, string];
}

const PRIMARY = "#7a52d1", TURQ = "#3fb8af", LIME = "#8bc53f", GOLD = "#e2a53a", CORAL = "#f08a6b", INK = "#231f3a";

export const SHARE_THEMES: Theme[] = [
  {
    id: "claro", label: "Claro", swatch: ["#ffffff", "#ece6fa"],
    bg: "#ffffff", blobs: [[PRIMARY, 0.16], [TURQ, 0.14], [LIME, 0.1], [CORAL, 0.08]],
    card: "#ffffff", cardBorder: "#e8e4f2", cardShadow: "rgba(46,45,130,0.14)",
    ink: INK, muted: "#6f6a85", headerInk: INK, headerSub: PRIMARY,
    pillBg: "rgba(122,82,209,0.12)", pillFg: PRIMARY, footer: PRIMARY, footerSub: "#6f6a85",
    headlineGradient: [PRIMARY, TURQ, LIME],
  },
  {
    id: "oscuro", label: "Oscuro", swatch: ["#141a33", "#2b1a4d"],
    bg: ["#0f1430", "#1d1540"], blobs: [[PRIMARY, 0.45], [TURQ, 0.3], [GOLD, 0.18], [CORAL, 0.14]],
    card: "rgba(255,255,255,0.07)", cardBorder: "rgba(255,255,255,0.14)", cardShadow: "rgba(0,0,0,0.4)",
    ink: "#f8f3e8", muted: "rgba(248,243,232,0.72)", headerInk: "#f8f3e8", headerSub: "#b9a6ee",
    pillBg: "rgba(255,255,255,0.12)", pillFg: "#d8cdf8", footer: "#d8cdf8", footerSub: "rgba(248,243,232,0.6)",
    headlineGradient: ["#c4b0ff", "#7ee2db", "#c6ef8a"],
  },
  {
    id: "gradiente", label: "Degradado", swatch: [PRIMARY, LIME],
    bg: [PRIMARY, TURQ, LIME], blobs: [["#ffffff", 0.22], ["#ffffff", 0.14]],
    card: "rgba(255,255,255,0.94)", cardBorder: "rgba(255,255,255,0.6)", cardShadow: "rgba(20,14,45,0.28)",
    ink: INK, muted: "#5f5a78", headerInk: "#ffffff", headerSub: "rgba(255,255,255,0.85)",
    pillBg: "rgba(255,255,255,0.22)", pillFg: "#ffffff", cardPillBg: "rgba(122,82,209,0.12)", cardPillFg: PRIMARY, footer: "#ffffff", footerSub: "rgba(255,255,255,0.8)",
    headlineGradient: [PRIMARY, TURQ, "#5aa83a"],
  },
  {
    id: "dorado", label: "Dorado", swatch: ["#fff7e6", GOLD],
    bg: ["#fffaf0", "#fdeccd"], blobs: [[GOLD, 0.28], [CORAL, 0.16], ["#ffd27a", 0.22]],
    card: "#ffffff", cardBorder: "#f1dfb9", cardShadow: "rgba(170,110,20,0.18)",
    ink: "#3a2a12", muted: "#8a7352", headerInk: "#3a2a12", headerSub: "#b47a16",
    pillBg: "rgba(226,165,58,0.18)", pillFg: "#9a6610", footer: "#9a6610", footerSub: "#8a7352",
    headlineGradient: ["#b47a16", GOLD, "#f0c36a"],
  },
];

export const SHARE_FORMATS: Array<{ id: ShareFormat; label: string; hint: string }> = [
  { id: "historia", label: "Historia", hint: "9:16 · Instagram, WhatsApp, Facebook" },
  { id: "cuadrado", label: "Publicación", hint: "1:1 · feed de Instagram y Facebook" },
];

const FONT = "Roboto, 'Segoe UI', system-ui, sans-serif";

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width <= maxWidth || !cur) cur = t;
    else { out.push(cur); cur = w; }
  }
  if (cur) out.push(cur);
  return out;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function blob(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

function linear(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, stops: string[]) {
  const g = ctx.createLinearGradient(x, y, x + w, y);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

/** Dibuja la tarjeta y devuelve un Blob PNG. */
export async function renderShareCard(spec: ShareCardSpec, brand: ShareCardBrand, opts: ShareCardOptions = { theme: "claro", format: "historia" }): Promise<Blob> {
  const T = SHARE_THEMES.find((t) => t.id === opts.theme) ?? SHARE_THEMES[0];
  const square = opts.format === "cuadrado";
  const W = 1080;
  const H = square ? 1080 : 1920;
  // En el cuadrado todo se compacta un poco.
  const k = square ? 0.78 : 1;

  try { await (document as Document & { fonts?: FontFaceSet }).fonts?.load(`900 120px ${FONT}`); } catch { /* sin FontFaceSet */ }
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");

  // Fondo
  if (Array.isArray(T.bg)) {
    const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
    T.bg.forEach((c, i) => g.addColorStop(i / (T.bg.length - 1), c));
    ctx.fillStyle = g;
  } else ctx.fillStyle = T.bg;
  ctx.fillRect(0, 0, W, H);
  const bl = T.blobs;
  blob(ctx, 980, H * 0.11, 520, bl[0][0], bl[0][1]);
  blob(ctx, 120, H * 0.9, 520, bl[1][0], bl[1][1]);
  if (bl[2]) blob(ctx, 900, H * 0.78, 420, bl[2][0], bl[2][1]);
  if (bl[3]) blob(ctx, 160, H * 0.36, 360, bl[3][0], bl[3][1]);

  const PAD = 96;
  const maxW = W - PAD * 2;
  let y = square ? 64 : 150;

  // Logo + marca
  const logo = await loadImage(brand.logoSrc);
  if (logo) {
    const lh = square ? 110 : 170;
    const lw = (logo.width / logo.height) * lh;
    ctx.drawImage(logo, W / 2 - lw / 2, y, lw, lh);
    y += lh + (square ? 22 : 36);
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const marcaSize = square ? 64 : 84;
  ctx.font = `900 ${marcaSize}px ${FONT}`;
  const marcaW = ctx.measureText(brand.marca).width;
  ctx.fillStyle = T.id === "gradiente" ? "#ffffff" : linear(ctx, W / 2 - marcaW / 2, y, marcaW, T.headlineGradient);
  ctx.fillText(brand.marca, W / 2, y + marcaSize * 0.78);
  y += marcaSize * 0.78 + 14;
  ctx.font = `700 ${square ? 24 : 30}px ${FONT}`;
  ctx.fillStyle = T.headerSub;
  // espaciado de letras a mano (letterSpacing no está en todos los navegadores)
  const subTxt = brand.marcaSub.toUpperCase().split("").join(" ");
  ctx.fillText(subTxt, W / 2, y + 26);
  y += 26 + (square ? 18 : 26);

  // Píldora del evento
  ctx.font = `700 ${square ? 24 : 30}px ${FONT}`;
  const ev = brand.evento.toUpperCase();
  const pillH = square ? 48 : 60;
  const pillW = ctx.measureText(ev).width + 64;
  roundRect(ctx, W / 2 - pillW / 2, y, pillW, pillH, pillH / 2);
  ctx.fillStyle = T.pillBg; ctx.fill();
  ctx.fillStyle = T.pillFg; ctx.fillText(ev, W / 2, y + pillH * 0.68);
  y += pillH;

  // Tarjeta central
  const cardTop = y + (square ? 40 : 90);
  const cardBottom = H - (square ? 150 : 290);
  roundRect(ctx, PAD - 24, cardTop, maxW + 48, cardBottom - cardTop, 48);
  ctx.save();
  ctx.shadowColor = T.cardShadow; ctx.shadowBlur = 60; ctx.shadowOffsetY = 24;
  ctx.fillStyle = T.card; ctx.fill();
  ctx.restore();
  ctx.strokeStyle = T.cardBorder; ctx.lineWidth = 2; ctx.stroke();

  // Contenido
  const innerX = PAD + 24;
  const innerW = maxW - 48;
  ctx.textAlign = "left";
  type Block = { h: number; draw: (yy: number) => void };
  const photoImg = spec.photo?.src ? await loadImage(spec.photo.src) : null;
  const iconUrl = (n?: string) => (n && brand.iconBase ? `${brand.iconBase}/${n}.png` : null);
  const mainIcon = iconUrl(spec.icon) ? await loadImage(iconUrl(spec.icon)!) : null;
  const lineIconImgs: Array<HTMLImageElement | null> = spec.lineIcons
    ? await Promise.all(spec.lineIcons.map((n) => (iconUrl(n) ? loadImage(iconUrl(n)!) : Promise.resolve(null))))
    : [];
  const drawIcon = (img: HTMLImageElement, x: number, y: number, size: number, shadow = 22) => {
    ctx.save();
    ctx.shadowColor = "rgba(46,45,130,0.28)"; ctx.shadowBlur = shadow; ctx.shadowOffsetY = shadow * 0.6;
    ctx.drawImage(img, x, y, size, size);
    ctx.restore();
  };

  const build = (k: number): Block[] => {
    const blocks: Block[] = [];
    if (spec.photo) {
      const r = Math.round(120 * k);
      blocks.push({
        h: r * 2 + 30,
        draw: (yy) => {
          const cx = innerX + r, cy = yy + r;
          ctx.save();
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.closePath();
          const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
          g.addColorStop(0, PRIMARY); g.addColorStop(0.5, TURQ); g.addColorStop(1, LIME);
          ctx.fillStyle = g; ctx.fill();
          if (photoImg) { ctx.clip(); const sc = Math.max((r * 2) / photoImg.width, (r * 2) / photoImg.height); ctx.drawImage(photoImg, cx - (photoImg.width * sc) / 2, cy - (photoImg.height * sc) / 2, photoImg.width * sc, photoImg.height * sc); }
          else { ctx.fillStyle = "#fff"; ctx.font = `900 ${Math.round(84 * k)}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(spec.photo!.initials, cx, cy + 4); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; }
          ctx.restore();
          ctx.beginPath(); ctx.arc(cx, cy, r + 6, 0, Math.PI * 2); ctx.strokeStyle = spec.accent ?? GOLD; ctx.lineWidth = 10; ctx.stroke();
        },
      });
    }
    if (spec.eyebrow) {
      const t = spec.eyebrow.toUpperCase();
      const fs = Math.round(28 * k), ph = Math.round(54 * k);
      blocks.push({
        h: ph + 16,
        draw: (yy) => {
          ctx.font = `700 ${fs}px ${FONT}`;
          const pw = Math.min(innerW, ctx.measureText(t).width + 52);
          roundRect(ctx, innerX, yy, pw, ph, ph / 2);
          ctx.fillStyle = T.cardPillBg ?? T.pillBg; ctx.fill();
          ctx.fillStyle = T.cardPillFg ?? T.pillFg; ctx.fillText(t, innerX + 26, yy + ph * 0.7);
        },
      });
    }
    const L = spec.headline.length;
    const hlSize = Math.round((L <= 6 ? 220 : L <= 14 ? 120 : L <= 30 ? 92 : 72) * k);
    ctx.font = `900 ${hlSize}px ${FONT}`;
    const hlLines = wrap(ctx, spec.headline, innerW);
    const hlLH = hlSize * 1.05;
    blocks.push({
      h: hlLines.length * hlLH + 16,
      draw: (yy) => {
        ctx.font = `900 ${hlSize}px ${FONT}`;
        ctx.fillStyle = spec.accent ?? (L <= 6 ? linear(ctx, innerX, yy, innerW, T.headlineGradient) : T.ink);
        hlLines.forEach((l, i) => ctx.fillText(l, innerX, yy + hlSize * 0.88 + i * hlLH));
      },
    });
    if (spec.sub) {
      const fs = Math.round(52 * k), lh = Math.round(62 * k);
      ctx.font = `700 ${fs}px ${FONT}`;
      const ls = wrap(ctx, spec.sub, innerW);
      blocks.push({ h: ls.length * lh + 12, draw: (yy) => { ctx.font = `700 ${fs}px ${FONT}`; ctx.fillStyle = T.ink; ls.forEach((l, i) => ctx.fillText(l, innerX, yy + fs * 0.92 + i * lh)); } });
    }
    if (spec.lines?.length) {
      const fs = Math.round(38 * k), lh = Math.round(50 * k);
      const hasIcons = lineIconImgs.some(Boolean);
      const ico = Math.round(fs * 1.5);
      const indent = hasIcons ? ico + 18 : 0;
      ctx.font = `400 ${fs}px ${FONT}`;
      type Row = { t: string; img?: HTMLImageElement | null };
      let rows: Row[] = spec.lines.flatMap((l, li) => {
        const ws = wrap(ctx, l, innerW - indent);
        return [...ws.map((t, wi): Row => ({ t, img: wi === 0 ? lineIconImgs[li] : null })), { t: "" }];
      });
      rows.pop();
      const maxLines = square ? 7 : 14;
      if (rows.length > maxLines) rows = [...rows.slice(0, maxLines - 1), { t: "…" }];
      blocks.push({
        h: rows.length * lh + 6,
        draw: (yy) => {
          ctx.font = `400 ${fs}px ${FONT}`; ctx.fillStyle = T.muted;
          rows.forEach((r, i) => {
            const ty = yy + fs + i * lh;
            if (r.img) drawIcon(r.img, innerX, ty - fs * 0.95 - (ico - fs) / 2, ico, 10);
            ctx.fillStyle = T.muted;
            ctx.fillText(r.t, innerX + indent, ty);
          });
        },
      });
    }
    return blocks;
  };

  // Escala hasta que el contenido quepa en la tarjeta (sobre todo en el cuadrado).
  const avail = cardBottom - cardTop - 96;
  let kk = k, blocks = build(kk), gap = Math.round(28 * kk);
  let total = blocks.reduce((a, b) => a + b.h, 0) + (blocks.length - 1) * gap;
  while (total > avail && kk > 0.42) {
    kk -= 0.06; blocks = build(kk); gap = Math.round(28 * kk);
    total = blocks.reduce((a, b) => a + b.h, 0) + (blocks.length - 1) * gap;
  }
  let yy = cardTop + Math.max(48, (cardBottom - cardTop - total) / 2);
  for (const b of blocks) { b.draw(yy); yy += b.h + gap; }

  // Ícono principal asomando por la esquina superior derecha de la tarjeta
  if (mainIcon) {
    const sz = Math.round((square ? 210 : 270) * (kk / k));
    drawIcon(mainIcon, PAD + maxW + 24 - sz * 0.66, cardTop - sz * 0.42, sz, 30);
  }

  // Pie
  ctx.textAlign = "center";
  ctx.font = `700 ${square ? 30 : 34}px ${FONT}`;
  ctx.fillStyle = T.footer;
  ctx.fillText(brand.url, W / 2, H - (square ? 78 : 150));
  ctx.font = `500 ${square ? 24 : 28}px ${FONT}`;
  ctx.fillStyle = T.footerSub;
  ctx.fillText("Margarita · tu coach de IA", W / 2, H - (square ? 40 : 100));

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), "image/png"));
}
