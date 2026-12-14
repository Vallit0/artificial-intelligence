/**
 * Marco de la "foto del Wrapped": compone en Canvas (1080×1920, formato
 * historia) la foto del usuario dentro de un marco de marca con íconos 3D de
 * arcilla a los lados, logo, "Wrapped · Academia de la Excelencia" y el evento.
 */

export type PhotoFrameId = "celebracion" | "campeones" | "margarita";

export interface PhotoFrameBrand {
  logoSrc: string;
  iconBase: string; // "/torneo-2026/clay"
  marca: string;
  marcaSub: string;
  evento: string;
  url: string;
}

interface FrameIcon { name: string; x: number; y: number; size: number; rot?: number }
interface FrameDef {
  id: PhotoFrameId;
  label: string;
  swatch: [string, string];
  bg: [string, string];
  pill: [string, string]; // fondo, texto
  tagline: string;
  icons: FrameIcon[];
  blobs: Array<[number, number, number, string]>; // x, y, r, color
}

const PRIMARY = "#7a52d1", TURQ = "#3fb8af", LIME = "#8bc53f", GOLD = "#e2a53a", CORAL = "#f08a6b", INK = "#231f3a";

export const PHOTO_FRAMES: FrameDef[] = [
  {
    id: "celebracion", label: "Celebración", swatch: ["#ece6fa", "#dff3f1"], bg: ["#f7f4fd", "#e6f6f4"],
    pill: ["rgba(122,82,209,0.12)", PRIMARY], tagline: "¡Lo celebramos juntos!",
    icons: [
      { name: "confeti", x: 40, y: 250, size: 230, rot: -14 }, { name: "chispas", x: 830, y: 290, size: 200, rot: 12 },
      { name: "estrella", x: 60, y: 1380, size: 150, rot: -10 }, { name: "cohete", x: 850, y: 1330, size: 190, rot: -18 },
    ],
    blobs: [[980, 200, 420, PRIMARY], [120, 1750, 420, TURQ], [900, 1650, 320, LIME]],
  },
  {
    id: "campeones", label: "Campeones", swatch: ["#fff7e6", GOLD], bg: ["#fffaf0", "#fdeccd"],
    pill: ["rgba(226,165,58,0.18)", "#9a6610"], tagline: "Torneo de la Excelencia · Campeones",
    icons: [
      { name: "trofeo", x: 40, y: 250, size: 240, rot: -8 }, { name: "medalla-1", x: 850, y: 280, size: 190, rot: 10 },
      { name: "medalla-2", x: 50, y: 1360, size: 150, rot: -8 }, { name: "medalla-3", x: 880, y: 1380, size: 150, rot: 8 },
    ],
    blobs: [[980, 200, 420, GOLD], [120, 1750, 420, CORAL], [900, 1650, 320, "#ffd27a"]],
  },
  {
    id: "margarita", label: "Con Margarita", swatch: [PRIMARY, TURQ], bg: ["#efe9fb", "#e2f4f1"],
    pill: ["rgba(63,184,175,0.16)", "#1f7f79"], tagline: "Practicamos juntos con Margarita, tu coach de IA",
    icons: [
      { name: "audifonos", x: 40, y: 250, size: 220, rot: -10 }, { name: "microfono", x: 850, y: 270, size: 200, rot: 14 },
      { name: "globo", x: 60, y: 1380, size: 150, rot: -6 }, { name: "corazon", x: 870, y: 1360, size: 160, rot: 8 },
    ],
    blobs: [[980, 200, 420, TURQ], [120, 1750, 420, PRIMARY], [900, 1650, 320, LIME]],
  },
];

const W = 1080, H = 1920;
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
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}

function sourceSize(src: CanvasImageSource): [number, number] {
  const v = src as HTMLVideoElement;
  if ("videoWidth" in v && v.videoWidth) return [v.videoWidth, v.videoHeight];
  const i = src as HTMLImageElement;
  if ("naturalWidth" in i && i.naturalWidth) return [i.naturalWidth, i.naturalHeight];
  const c = src as HTMLCanvasElement;
  return [c.width || 1, c.height || 1];
}

/** Compone la foto con el marco elegido y devuelve un PNG. `mirror` para selfies. */
export async function renderPhotoCard(src: CanvasImageSource, frameId: PhotoFrameId, brand: PhotoFrameBrand, opts: { mirror?: boolean } = {}): Promise<Blob> {
  const F = PHOTO_FRAMES.find((f) => f.id === frameId) ?? PHOTO_FRAMES[0];
  try { await (document as Document & { fonts?: FontFaceSet }).fonts?.load(`900 80px ${FONT}`); } catch { /* sin FontFaceSet */ }
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");

  // Fondo degradado + manchas
  const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
  g.addColorStop(0, F.bg[0]); g.addColorStop(1, F.bg[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  F.blobs.forEach(([x, y, r, c]) => blob(ctx, x, y, r, c, 0.22));

  // Cabecera: logo + marca
  const logo = await loadImage(brand.logoSrc);
  let y = 70;
  if (logo) { const lh = 120; const lw = (logo.width / logo.height) * lh; ctx.drawImage(logo, W / 2 - lw / 2, y, lw, lh); y += lh + 14; }
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  ctx.font = `900 72px ${FONT}`;
  const mw = ctx.measureText(brand.marca).width;
  const mg = ctx.createLinearGradient(W / 2 - mw / 2, 0, W / 2 + mw / 2, 0);
  mg.addColorStop(0, PRIMARY); mg.addColorStop(0.55, TURQ); mg.addColorStop(1, LIME);
  ctx.fillStyle = mg; ctx.fillText(brand.marca, W / 2, y + 58); y += 58 + 12;
  ctx.font = `700 26px ${FONT}`; ctx.fillStyle = PRIMARY;
  ctx.fillText(brand.marcaSub.toUpperCase().split("").join(" "), W / 2, y + 24); y += 24;

  // Ventana de la foto (marco de arcilla blanco)
  const px = 90, py = 330, pw = 900, ph = 1200, r = 56;
  ctx.save();
  ctx.shadowColor = "rgba(46,45,130,0.25)"; ctx.shadowBlur = 60; ctx.shadowOffsetY = 26;
  roundRect(ctx, px - 22, py - 22, pw + 44, ph + 44, r + 18);
  ctx.fillStyle = "#ffffff"; ctx.fill();
  ctx.restore();
  // luz/sombra interna del marco (clay)
  ctx.save();
  roundRect(ctx, px - 22, py - 22, pw + 44, ph + 44, r + 18); ctx.clip();
  const ig = ctx.createLinearGradient(px - 22, py - 22, px + pw + 22, py + ph + 22);
  ig.addColorStop(0, "rgba(255,255,255,1)"); ig.addColorStop(1, "rgba(122,82,209,0.10)");
  ctx.fillStyle = ig; ctx.fillRect(px - 22, py - 22, pw + 44, ph + 44);
  ctx.restore();
  // foto (cover)
  ctx.save();
  roundRect(ctx, px, py, pw, ph, r); ctx.clip();
  const [sw, sh] = sourceSize(src);
  const s = Math.max(pw / sw, ph / sh);
  const dw = sw * s, dh = sh * s;
  const dx = px + (pw - dw) / 2, dy = py + (ph - dh) / 2;
  if (opts.mirror) { ctx.translate(px + pw, 0); ctx.scale(-1, 1); ctx.drawImage(src, (px + pw) - dx - dw, dy, dw, dh); }
  else ctx.drawImage(src, dx, dy, dw, dh);
  ctx.restore();

  // Píldora del evento sobre la foto (abajo)
  ctx.font = `700 28px ${FONT}`;
  const ev = brand.evento.toUpperCase();
  const pwid = ctx.measureText(ev).width + 70;
  roundRect(ctx, W / 2 - pwid / 2, py + ph - 92, pwid, 60, 30);
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.18)"; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8; ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.restore();
  ctx.fillStyle = F.pill[1]; ctx.fillText(ev, W / 2, py + ph - 51);

  // Íconos 3D en los costados (sobre el marco)
  const imgs = await Promise.all(F.icons.map((ic) => loadImage(`${brand.iconBase}/${ic.name}.png`)));
  F.icons.forEach((ic, i) => {
    const img = imgs[i]; if (!img) return;
    ctx.save();
    ctx.translate(ic.x + ic.size / 2, ic.y + ic.size / 2);
    ctx.rotate(((ic.rot ?? 0) * Math.PI) / 180);
    ctx.shadowColor = "rgba(46,45,130,0.3)"; ctx.shadowBlur = 34; ctx.shadowOffsetY = 20;
    ctx.drawImage(img, -ic.size / 2, -ic.size / 2, ic.size, ic.size);
    ctx.restore();
  });

  // Pie
  ctx.textAlign = "center";
  ctx.font = `700 40px ${FONT}`; ctx.fillStyle = INK;
  ctx.fillText(F.tagline, W / 2, py + ph + 120);
  ctx.font = `700 30px ${FONT}`; ctx.fillStyle = PRIMARY;
  ctx.fillText(brand.url, W / 2, py + ph + 180);
  ctx.font = `500 26px ${FONT}`; ctx.fillStyle = "#6f6a85";
  ctx.fillText(new Date().toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" }), W / 2, py + ph + 226);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), "image/png"));
}
