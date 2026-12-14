/**
 * Genera la imagen compartible del Wrapped (formato historia, 1080×1920) con
 * Canvas, en el cliente. Es lo que se manda al menú nativo de compartir del
 * teléfono (Instagram, estados de WhatsApp, Facebook) o se descarga.
 *
 * Mismo lenguaje visual que la página: fondo blanco, manchas suaves de color
 * de marca, Roboto, logo arriba y pie con la URL.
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
}

export interface ShareCardBrand {
  logoSrc: string;
  marca: string; // "Centro de Negocios Wrapped"
  evento: string; // "Torneo de la Excelencia 2026"
  url: string; // texto del pie
}

const W = 1080;
const H = 1920;
const FONT = "Roboto, 'Segoe UI', system-ui, sans-serif";

const COLORS = {
  ink: "#231f3a",
  muted: "#6f6a85",
  primary: "#7a52d1",
  turquoise: "#3fb8af",
  lime: "#8bc53f",
  gold: "#e2a53a",
  coral: "#f08a6b",
  card: "#ffffff",
  border: "#e8e4f2",
};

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

function gradientText(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, COLORS.primary);
  g.addColorStop(0.55, COLORS.turquoise);
  g.addColorStop(1, COLORS.lime);
  return g;
}

/** Dibuja la tarjeta y devuelve un Blob PNG. */
export async function renderShareCard(spec: ShareCardSpec, brand: ShareCardBrand): Promise<Blob> {
  try { await (document as Document & { fonts?: FontFaceSet }).fonts?.load(`900 120px ${FONT}`); } catch { /* sin FontFaceSet */ }
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");

  // Fondo
  ctx.fillStyle = COLORS.card;
  ctx.fillRect(0, 0, W, H);
  blob(ctx, 980, 220, 520, COLORS.primary, 0.16);
  blob(ctx, 120, 1700, 520, COLORS.turquoise, 0.14);
  blob(ctx, 900, 1500, 420, COLORS.lime, 0.1);
  blob(ctx, 160, 700, 360, COLORS.coral, 0.08);

  const PAD = 96;
  const maxW = W - PAD * 2;
  let y = 150;

  // Logo + marca
  const logo = await loadImage(brand.logoSrc);
  if (logo) {
    const lh = 170;
    const lw = (logo.width / logo.height) * lh;
    ctx.drawImage(logo, W / 2 - lw / 2, y, lw, lh);
    y += lh + 36;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `900 60px ${FONT}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(brand.marca, W / 2, y + 44);
  y += 84;

  // Píldora del evento
  ctx.font = `700 30px ${FONT}`;
  const pillW = ctx.measureText(brand.evento.toUpperCase()).width + 64;
  roundRect(ctx, W / 2 - pillW / 2, y, pillW, 60, 30);
  ctx.fillStyle = "rgba(122,82,209,0.12)";
  ctx.fill();
  ctx.fillStyle = COLORS.primary;
  ctx.fillText(brand.evento.toUpperCase(), W / 2, y + 41);
  y += 60;

  // Tarjeta central
  const cardTop = y + 90;
  const cardBottom = H - 290;
  roundRect(ctx, PAD - 24, cardTop, maxW + 48, cardBottom - cardTop, 48);
  ctx.save();
  ctx.shadowColor = "rgba(46,45,130,0.14)";
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 24;
  ctx.fillStyle = COLORS.card;
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Contenido (alineado a la izquierda, centrado verticalmente dentro de la tarjeta)
  const innerX = PAD + 24;
  const innerW = maxW - 48;
  ctx.textAlign = "left";

  type Block = { h: number; draw: (yy: number) => void };
  const blocks: Block[] = [];

  if (spec.photo) {
    const r = 120;
    const img = spec.photo.src ? await loadImage(spec.photo.src) : null;
    blocks.push({
      h: r * 2 + 40,
      draw: (yy) => {
        const cx = innerX + r, cy = yy + r;
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.closePath();
        const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
        g.addColorStop(0, COLORS.primary); g.addColorStop(0.5, COLORS.turquoise); g.addColorStop(1, COLORS.lime);
        ctx.fillStyle = g; ctx.fill();
        if (img) { ctx.clip(); const s = Math.max((r * 2) / img.width, (r * 2) / img.height); ctx.drawImage(img, cx - (img.width * s) / 2, cy - (img.height * s) / 2, img.width * s, img.height * s); }
        else { ctx.fillStyle = "#fff"; ctx.font = `900 84px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(spec.photo!.initials, cx, cy + 4); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; }
        ctx.restore();
        ctx.beginPath(); ctx.arc(cx, cy, r + 6, 0, Math.PI * 2); ctx.strokeStyle = spec.accent ?? COLORS.gold; ctx.lineWidth = 10; ctx.stroke();
      },
    });
  }

  if (spec.eyebrow) {
    const t = spec.eyebrow.toUpperCase();
    blocks.push({
      h: 70,
      draw: (yy) => {
        ctx.font = `700 28px ${FONT}`;
        const pw = ctx.measureText(t).width + 52;
        roundRect(ctx, innerX, yy, pw, 54, 27);
        ctx.fillStyle = "rgba(122,82,209,0.12)"; ctx.fill();
        ctx.fillStyle = COLORS.primary; ctx.fillText(t, innerX + 26, yy + 38);
      },
    });
  }

  // Titular: tamaño según longitud
  const hlSize = spec.headline.length <= 6 ? 220 : spec.headline.length <= 14 ? 120 : spec.headline.length <= 30 ? 92 : 72;
  ctx.font = `900 ${hlSize}px ${FONT}`;
  const hlLines = wrap(ctx, spec.headline, innerW);
  const hlLH = hlSize * 1.05;
  blocks.push({
    h: hlLines.length * hlLH + 24,
    draw: (yy) => {
      ctx.font = `900 ${hlSize}px ${FONT}`;
      ctx.fillStyle = spec.accent ?? (spec.headline.length <= 6 ? gradientText(ctx, innerX, yy, innerW) : COLORS.ink);
      hlLines.forEach((l, i) => ctx.fillText(l, innerX, yy + hlSize * 0.88 + i * hlLH));
    },
  });

  if (spec.sub) {
    ctx.font = `700 52px ${FONT}`;
    const ls = wrap(ctx, spec.sub, innerW);
    blocks.push({
      h: ls.length * 62 + 20,
      draw: (yy) => { ctx.font = `700 52px ${FONT}`; ctx.fillStyle = COLORS.ink; ls.forEach((l, i) => ctx.fillText(l, innerX, yy + 48 + i * 62)); },
    });
  }

  if (spec.lines?.length) {
    ctx.font = `400 38px ${FONT}`;
    const all = spec.lines.flatMap((l) => [...wrap(ctx, l, innerW), ""]);
    all.pop();
    blocks.push({
      h: all.length * 50 + 10,
      draw: (yy) => { ctx.font = `400 38px ${FONT}`; ctx.fillStyle = COLORS.muted; all.forEach((l, i) => ctx.fillText(l, innerX, yy + 38 + i * 50)); },
    });
  }

  const total = blocks.reduce((a, b) => a + b.h, 0) + (blocks.length - 1) * 28;
  let yy = Math.max(cardTop + 72, cardTop + (cardBottom - cardTop - total) / 2);
  for (const b of blocks) { b.draw(yy); yy += b.h + 28; }

  // Pie
  ctx.textAlign = "center";
  ctx.font = `700 34px ${FONT}`;
  ctx.fillStyle = COLORS.primary;
  ctx.fillText(brand.url, W / 2, H - 150);
  ctx.font = `500 28px ${FONT}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText("Margarita · tu coach de IA", W / 2, H - 100);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), "image/png"));
}
