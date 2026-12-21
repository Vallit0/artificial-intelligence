import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import confetti from "canvas-confetti";
import { Camera, Check, ChevronDown, Hand, MessageCircle, PartyPopper, Play, Pointer, RotateCcw, Share2, Sparkles, Trophy, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { wrapped2026, type WrappedEscenario, type WrappedGanador } from "@/data/wrapped2026";
import logoSenoriales from "@/assets/logo-senoriales.png";
import AICompanionOrb from "@/components/AICompanionOrb";
import LiveTranscript from "@/components/LiveTranscript";
import StatCard from "@/components/StatCard";
import FeatureBadge from "@/components/FeatureBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import ShareSheet, { type ShareItem } from "@/components/wrapped/ShareSheet";
import PhotoBooth from "@/components/wrapped/PhotoBooth";
import type { PhotoFrameBrand } from "@/lib/wrapped-photo-frame";
import type { ShareCardBrand } from "@/lib/wrapped-share-card";
import { sfx } from "@/lib/wrapped-sfx";

/**
 * /wrapped — "Wrapped" del Torneo de la Excelencia (estilo Spotify Wrapped),
 * con el lenguaje visual de la UI de Margarita: fondo blanco, tokens del tema
 * (primary / turquoise / lime / gold / accent), tarjetas `Card`, orbe real
 * `AICompanionOrb`, burbujas de `LiveTranscript`, `StatCard`, `Progress`,
 * `Avatar`, `Badge` y `Button`. Tipografía Roboto sólo en esta página.
 *
 * Es interactivo: cada pantalla pide un gesto (deslizar, tocar para revelar,
 * responder un mini quiz, avanzar frases, aplaudir al podio en Cifras, tocar a
 * Margarita). Todo el contenido (cifras reales de ElevenLabs incluidas) viene
 * de `src/data/wrapped2026.ts`.
 *
 * Parámetros de URL: `?auto=1` salta la compuerta (silenciado), `?slide=N`
 * arranca en una pantalla concreta, `?still=1` pinta todo sin animaciones ni
 * bloqueos "toca para revelar" (para capturas/QA), `?share=1` abre la hoja de compartir,
 * `?foto=1` abre la cabina de fotos y `?tab=pais|sedes|meses` fija la pestaña de la
 * pantalla "El año".
 */

const W = wrapped2026;
const FONT = "'Roboto', 'Segoe UI', system-ui, sans-serif";
const STILL = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("still") === "1";
const CONFETTI = ["#a855f7", "#ec4899", "#facc15", "#06b6d4"]; // mismos que LevelUpAnimation
const CLAY = "/torneo-2026/clay"; // íconos 3D (Microsoft Fluent Emoji, MIT) usados como piezas de arcilla

/** Claymorphism: superficies abombadas con luz arriba-izquierda y sombra interna abajo-derecha. */
const CLAY_CSS = `
.wr-clay{border-radius:26px!important;border:0!important;background:linear-gradient(145deg,#ffffff 0%,#f6f3fc 100%)!important;box-shadow:0 22px 44px -22px rgba(46,45,130,.32),inset -8px -8px 18px rgba(122,82,209,.12),inset 8px 8px 18px rgba(255,255,255,1)!important}
.wr-clay-tint{border-radius:26px!important;border:0!important;box-shadow:0 22px 44px -22px rgba(46,45,130,.32),inset -8px -8px 18px rgba(46,45,130,.14),inset 8px 8px 18px rgba(255,255,255,.75)!important}
.wr-clay-pill{border:0!important;box-shadow:inset -4px -4px 8px rgba(122,82,209,.16),inset 4px 4px 8px rgba(255,255,255,.95),0 10px 20px -12px rgba(46,45,130,.35)!important}
.wr-clay-btn{box-shadow:inset -6px -6px 12px rgba(0,0,0,.2),inset 6px 6px 12px rgba(255,255,255,.35),0 18px 34px -14px rgba(122,82,209,.65)!important}
.wr-clay-btn-light{box-shadow:inset -5px -5px 10px rgba(122,82,209,.14),inset 5px 5px 10px rgba(255,255,255,1),0 14px 28px -14px rgba(46,45,130,.35)!important;border:0!important;background:linear-gradient(145deg,#fff,#f3effc)!important}
.wr-clay-step{box-shadow:inset -10px -10px 20px rgba(0,0,0,.18),inset 10px 10px 20px rgba(255,255,255,.4),0 18px 30px -14px rgba(46,45,130,.4)!important}
.wr-clay-blob{position:absolute;pointer-events:none;box-shadow:inset -14px -14px 28px rgba(46,45,130,.12),inset 14px 14px 28px rgba(255,255,255,.95),0 26px 46px -26px rgba(46,45,130,.3)}
.wr-clay-img{filter:drop-shadow(0 16px 22px rgba(46,45,130,.28))}
`;

/* ---------- colores por puesto (tokens del tema) ---------- */
const PLACE = {
  1: { text: "text-gold", soft: "bg-gold/15", ring: "ring-gold", label: "Campeona", corto: "1er lugar" },
  2: { text: "text-muted-foreground", soft: "bg-muted", ring: "ring-muted-foreground/40", label: "Segundo lugar", corto: "2do lugar" },
  3: { text: "text-accent", soft: "bg-accent/15", ring: "ring-accent", label: "Tercer lugar", corto: "3er lugar" },
} as const;
const PLACE_SUFFIX: Record<1 | 2 | 3, string> = { 1: "ra", 2: "do", 3: "er" };

/* ---------- variantes ---------- */
const EASE = [0.22, 1, 0.36, 1] as const;
const stagger = (children = 0.1, delay = 0.05): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: children, delayChildren: delay } },
});
const rise: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: EASE } },
};
const pop: Variants = {
  hidden: { opacity: 0, scale: 0.7 },
  show: { opacity: 1, scale: 1, transition: { type: "spring", damping: 14, stiffness: 180 } },
};
const growY: Variants = {
  hidden: { scaleY: 0 },
  show: { scaleY: 1, transition: { duration: 0.9, ease: EASE } },
};
const wordReveal: Variants = {
  hidden: { y: "-115%" },
  show: { y: "0%", transition: { duration: 0.7, ease: EASE } },
};

/* ---------- helpers ---------- */
const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");

const fmt = (n: number) => n.toLocaleString("es-MX");

/** Confeti desde la posición de un elemento (para "aplaudir" tocando). */
function confettiFrom(el: HTMLElement | null, opts: confetti.Options = {}) {
  const r = el?.getBoundingClientRect();
  const origin = r ? { x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height / 3) / window.innerHeight } : { y: 0.6 };
  confetti({ particleCount: 60, spread: 70, startVelocity: 32, origin, colors: CONFETTI, zIndex: 60, ...opts });
}

/** Título cinético: cada palabra baja desde una máscara, en orden (igual que en /intro). */
function Kinetic({ text, className, style }: { text: string; className?: string; style?: React.CSSProperties }) {
  return (
    <motion.span variants={stagger(0.08, 0)} className={cn("flex flex-wrap gap-x-[0.28em]", className)} style={style}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-flex overflow-hidden leading-[1.06] pb-[0.14em] -mb-[0.14em]">
          <motion.span variants={wordReveal} className="inline-block">{w}</motion.span>
        </span>
      ))}
    </motion.span>
  );
}

function CountUp({ to, active, duration = 1400 }: { to: number; active: boolean; duration?: number }) {
  const reduced = useReducedMotion();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!active) { setV(0); return; }
    if (reduced) { setV(to); return; }
    let raf = 0;
    let start: number | null = null;
    const step = (ts: number) => {
      if (start === null) start = ts;
      const t = Math.min(1, (ts - start) / duration);
      setV(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active, to, reduced, duration]);
  return <span className="tabular-nums">{fmt(v)}</span>;
}

/** Pieza decorativa: ícono 3D de arcilla que flota despacio. */
interface Deco { src: string; className: string; size?: number; delay?: number; rotate?: number }
function ClayDeco({ d }: { d: Deco }) {
  const reduced = useReducedMotion();
  return (
    <motion.img
      aria-hidden src={`${CLAY}/${d.src}.png`} alt=""
      className={cn("absolute pointer-events-none select-none wr-clay-img z-[5]", d.className)}
      style={{ width: d.size ?? 84, height: d.size ?? 84, rotate: d.rotate ?? 0 }}
      initial={{ opacity: 0, scale: 0.6, y: 10 }}
      animate={reduced ? { opacity: 1, scale: 1, y: 0 } : { opacity: 1, scale: 1, y: [0, -10, 0], rotate: [d.rotate ?? 0, (d.rotate ?? 0) + 6, d.rotate ?? 0] }}
      transition={reduced ? { duration: 0.4 } : { opacity: { duration: 0.5, delay: d.delay ?? 0.3 }, scale: { type: "spring", damping: 12, stiffness: 160, delay: d.delay ?? 0.3 }, y: { duration: 4.2, repeat: Infinity, ease: "easeInOut", delay: d.delay ?? 0 }, rotate: { duration: 5.5, repeat: Infinity, ease: "easeInOut", delay: d.delay ?? 0 } }}
    />
  );
}

/** Burbuja de arcilla pastel que respira y cambia de forma lentamente. */
function ClayBlob({ className, color = "#ece6fa", size = 180 }: { className: string; color?: string; size?: number }) {
  const reduced = useReducedMotion();
  return (
    <motion.i
      aria-hidden className={cn("wr-clay-blob block", className)}
      style={{ width: size, height: size, background: `linear-gradient(145deg, #ffffff 0%, ${color} 100%)` }}
      animate={reduced ? undefined : { borderRadius: ["42% 58% 55% 45% / 50% 40% 60% 50%", "55% 45% 42% 58% / 45% 55% 45% 55%", "42% 58% 55% 45% / 50% 40% 60% 50%"], scale: [1, 1.05, 1] }}
      transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

/** Fondo suave: dos manchas de color de marca, muy tenues sobre blanco. */
function Blobs({ a = "bg-primary", b = "bg-turquoise" }: { a?: string; b?: string }) {
  const reduced = useReducedMotion();
  return (
    <>
      <motion.div aria-hidden className={cn("absolute rounded-full opacity-[0.14] blur-3xl", a)} style={{ width: "70vw", maxWidth: 340, aspectRatio: "1", right: "-20%", top: "-6%" }}
        animate={reduced ? undefined : { x: [0, -20, 0], y: [0, 24, 0] }} transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div aria-hidden className={cn("absolute rounded-full opacity-[0.12] blur-3xl", b)} style={{ width: "60vw", maxWidth: 300, aspectRatio: "1", left: "-22%", bottom: "-8%" }}
        animate={reduced ? undefined : { x: [0, 18, 0], y: [0, -20, 0] }} transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }} />
    </>
  );
}

/* ---------- pantalla genérica ---------- */
function Slide({ children, active, label, className, blobs, hint = "Desliza hacia abajo", center, deco, blob }: React.PropsWithChildren<{ active: boolean; label: string; className?: string; blobs?: [string, string]; hint?: string | false; center?: boolean; deco?: Deco[]; blob?: { className: string; color?: string; size?: number } }>) {
  const reduced = useReducedMotion();
  return (
    <section aria-label={label} className={cn("relative flex-1 overflow-hidden flex flex-col px-5 bg-card", className)} style={{ paddingTop: 72, paddingBottom: 84 }}>
      {blobs && <Blobs a={blobs[0]} b={blobs[1]} />}
      {blob && <ClayBlob {...blob} />}
      {active && deco?.map((d) => <ClayDeco key={d.src + d.className} d={d} />)}
      <motion.div variants={stagger()} initial={STILL ? "show" : "hidden"} animate={active || STILL ? "show" : "hidden"} className={cn("relative z-10 my-auto flex flex-col gap-4", center && "items-center text-center")}>
        {children}
      </motion.div>
      {hint && (
        <div className="absolute left-0 right-0 z-10 text-center text-[11px] uppercase tracking-[0.14em] text-muted-foreground pointer-events-none" style={{ bottom: "calc(60px + env(safe-area-inset-bottom, 0px))" }}>
          {hint}
          <motion.div animate={reduced ? undefined : { y: [0, 6, 0] }} transition={{ duration: 1.6, repeat: Infinity }}><ChevronDown className="w-4 h-4 mx-auto mt-0.5" /></motion.div>
        </div>
      )}
    </section>
  );
}

const Eyebrow = ({ children, className }: React.PropsWithChildren<{ className?: string }>) => (
  <motion.div variants={rise} className="self-start">
    <Badge variant="secondary" className={cn("rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] bg-primary/10 text-primary border-0 hover:bg-primary/10 wr-clay-pill", className)}>
      {children}
    </Badge>
  </motion.div>
);

const H2 = ({ text, size = "clamp(28px, 8.5vw, 40px)", className }: { text: string; size?: string; className?: string }) => (
  <Kinetic text={text} className={cn("font-black tracking-[-0.01em] text-foreground", className)} style={{ fontSize: size }} />
);

/** Logotipo de la pieza: "Wrapped" con degradado de marca que brilla, y la academia debajo. */
function Marca({ size = "md", className }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const reduced = useReducedMotion();
  const big = { sm: "clamp(30px, 8vw, 36px)", md: "clamp(44px, 12vw, 56px)", lg: "clamp(56px, 15vw, 72px)" }[size];
  const small = { sm: "text-[11px]", md: "text-[12px]", lg: "text-[13px]" }[size];
  return (
    <div className={cn("flex flex-col items-center text-center leading-none", className)}>
      <motion.span
        className="font-black tracking-[-0.03em] bg-clip-text text-transparent"
        style={{ fontSize: big, backgroundImage: "linear-gradient(100deg, hsl(var(--primary)) 0%, hsl(var(--turquoise)) 35%, hsl(var(--lime)) 50%, hsl(var(--turquoise)) 65%, hsl(var(--primary)) 100%)", backgroundSize: "250% 100%" }}
        animate={reduced ? undefined : { backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        {W.marca}
      </motion.span>
      <span className={cn("mt-1.5 font-bold uppercase tracking-[0.18em] text-primary", small)}>{W.marcaSub}</span>
    </div>
  );
}

/** Chispas que salen al revelar algo (decorativas, sin interacción). */
function Sparkles2({ show }: { show: boolean }) {
  const reduced = useReducedMotion();
  if (!show || reduced) return null;
  const pts = [[-40, -30], [50, -46], [-62, 24], [70, 18], [-10, -70], [20, 60]];
  return (
    <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-20">
      {pts.map(([x, y], i) => (
        <motion.i key={i} className="absolute block w-2 h-2 rounded-full" style={{ background: ["hsl(var(--gold))", "hsl(var(--primary))", "hsl(var(--turquoise))", "hsl(var(--accent))"][i % 4] }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }} animate={{ x: x * 2.2, y: y * 2.2, opacity: 0, scale: 1.6 }} transition={{ duration: 0.9, ease: "easeOut", delay: i * 0.04 }} />
      ))}
    </span>
  );
}

/** Avatar del ganador: foto si existe; iniciales sobre degradado de marca si no. */
function Foto({ g, size = 104, className }: { g: WrappedGanador; size?: number; className?: string }) {
  return (
    <Avatar className={cn("ring-4 ring-offset-2 ring-offset-card shadow-lg", PLACE[g.lugar].ring, className)} style={{ width: size, height: size }}>
      <AvatarImage src={g.foto} alt={g.nombre} className="object-cover" />
      <AvatarFallback className="bg-gradient-to-br from-primary via-turquoise to-lime text-white font-black" style={{ fontSize: size * 0.32 }}>
        {initials(g.nombre)}
      </AvatarFallback>
    </Avatar>
  );
}

/** Orbe de Margarita recortado a su tamaño visible (el componente reserva 1.5× de halo). */
function Orb({ size = "sm", className, ...rest }: React.ComponentProps<typeof AICompanionOrb>) {
  const box = { sm: 80, md: 120, lg: 200 }[size];
  return (
    <div className={cn("relative shrink-0 grid place-items-center", className)} style={{ width: box, height: box }}>
      <AICompanionOrb size={size} {...rest} className="absolute" />
    </div>
  );
}

/** Margarita tocable: al picarla reacciona (comportamiento del propio orbe) y suelta una frase. */
function MargaritaTocable({ size = "md", className }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  const frases = ["¡Ey, eso hace cosquillas!", "¿Listos para practicar?", "Sigan deslizando 👇", "Yo también estoy emocionada."];
  const poke = () => {
    sfx.pop();
    setMsg(frases[Math.floor(Math.random() * frases.length)]);
    window.setTimeout(() => setMsg(null), 1600);
  };
  return (
    <div className={cn("relative", className)}>
      <Orb size={size} excited interactive onPoke={poke} />
      <AnimatePresence>
        {msg && (
          <motion.div key={msg} initial={{ opacity: 0, y: 6, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} className="absolute left-full top-1/3 ml-1 whitespace-nowrap rounded-2xl rounded-bl-md bg-muted px-3 py-1.5 text-[13px] text-foreground shadow-sm">
            {msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Bloque que se revela al tocar. Mientras no se toca, el contenido se ve
 * desenfocado detrás de una pastilla "Toca para revelar". Se reinicia al salir
 * de la pantalla para que vuelva a sorprender si regresan.
 */
function TapToReveal({ active, hint, children, onReveal }: { active: boolean; hint: string; children: (open: boolean) => React.ReactNode; onReveal?: () => void }) {
  const [open, setOpen] = useState(STILL);
  const reduced = useReducedMotion();
  useEffect(() => { if (!active && !STILL) setOpen(false); }, [active]);
  const [burst, setBurst] = useState(false);
  const reveal = () => { sfx.reveal(); setOpen(true); setBurst(true); onReveal?.(); window.setTimeout(() => setBurst(false), 1000); };
  return (
    <motion.div variants={rise} className="relative">
      <Sparkles2 show={burst} />
      <motion.div animate={{ opacity: open ? 1 : 0.35, filter: open ? "blur(0px)" : "blur(10px)", scale: open ? 1 : 0.98 }} transition={{ duration: 0.6, ease: EASE }} className={cn(!open && "pointer-events-none select-none")} aria-hidden={!open}>
        {children(open)}
      </motion.div>
      <AnimatePresence>
        {!open && (
          <motion.button key="cover" type="button" onClick={reveal} exit={{ opacity: 0, scale: 1.1 }} transition={{ duration: 0.3 }} className="absolute inset-0 z-10 grid place-items-center" aria-label={hint}>
            <span className="inline-flex items-center gap-2 rounded-full bg-card px-5 py-3 text-[14px] font-bold text-primary wr-clay-btn-light">
              <motion.span animate={reduced ? undefined : { scale: [1, 1.2, 1], rotate: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 1.4 }} className="inline-flex"><Pointer className="w-4 h-4" /></motion.span>
              {hint}
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* ====================== pantallas con interacción ====================== */

function CifrasSlide({ active }: { active: boolean }) {
  return (
    <Slide active={active} label="Cifras" blobs={["bg-turquoise", "bg-lime"]} deco={[{ src: "audifonos", className: "right-4 top-[14%]", size: 92, rotate: -8 }, { src: "grafica", className: "right-8 bottom-[16%]", size: 70, delay: 0.6, rotate: 6 }]} blob={{ className: "-right-16 top-[30%]", color: "#dff3f1", size: 200 }}>
      <motion.div variants={pop} className="self-start -ml-2"><Orb size="sm" energy speaking /></motion.div>
      <Eyebrow>Durante el torneo, Margarita escuchó…</Eyebrow>
      <TapToReveal active={active} hint="Toca para revelar la cifra">
        {(open) => (
          <div className="flex flex-col gap-4">
            <div className="font-black leading-[.95] tracking-[-0.03em] text-primary" style={{ fontSize: "clamp(68px, 21vw, 100px)" }}>
              <CountUp to={W.actividad.practicas} active={active && open} />
            </div>
            <div className="font-black tracking-[-0.01em] text-foreground" style={{ fontSize: "clamp(22px, 6.5vw, 30px)" }}>prácticas con consultores</div>
            <div className="grid grid-cols-2 gap-3">
              <Card className="rounded-2xl wr-clay">
                <CardContent className="p-4">
                  <StatCard
                    value={<span className="text-turquoise"><CountUp to={W.actividad.horas} active={active && open} /><span className="text-[18px] ml-1">h</span></span>}
                    label={`de conversación, ${fmt(W.actividad.minutos)} minutos`}
                    className="[&>p:first-child]:text-[34px] [&>p:first-child]:md:text-[34px]"
                  />
                </CardContent>
              </Card>
              <Card className="rounded-2xl wr-clay">
                <CardContent className="p-4">
                  <StatCard
                    value={<span className="text-accent"><CountUp to={W.actividad.diaPico.practicas} active={active && open} /></span>}
                    label={`prácticas en un solo día, el ${W.actividad.diaPico.fecha}`}
                    className="[&>p:first-child]:text-[34px] [&>p:first-child]:md:text-[34px]"
                  />
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </TapToReveal>
      <motion.div variants={rise} className="flex flex-wrap gap-2">
        {W.actividad.sedes.map((s) => <FeatureBadge key={s} className="px-3 py-1 text-[12px] wr-clay-pill">{s}</FeatureBadge>)}
      </motion.div>
      <PodioMini active={active} />
      <motion.p variants={rise} className="text-[12px] text-muted-foreground">Fuente: conversaciones con los agentes de Margarita, del 19 de agosto al 23 de septiembre.</motion.p>
    </Slide>
  );
}

/**
 * El año completo en la plataforma (no sólo el torneo): toca para revelar los
 * minutos del año y luego pestañas País / Sedes / Meses. Cifras de `W.anual`
 * (base de datos de producción, mismo corte que el Excel del informe anual).
 */
type AnioTab = "pais" | "sedes" | "meses";
const ANIO_TABS: Array<{ id: AnioTab; label: string }> = [
  { id: "pais", label: "Por país" },
  { id: "sedes", label: "Por sede" },
  { id: "meses", label: "Mes a mes" },
];
function AnioSlide({ active }: { active: boolean }) {
  const A = W.anual;
  // `?tab=pais|sedes|meses` fija la pestaña inicial (para capturas/QA).
  const initialTab = useMemo<AnioTab>(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    return ANIO_TABS.some((x) => x.id === t) ? (t as AnioTab) : "pais";
  }, []);
  const [tab, setTab] = useState<AnioTab>(initialTab);
  useEffect(() => { if (!active) setTab(initialTab); }, [active, initialTab]);
  const maxSede = A.sedesDetalle[0]?.minutos ?? 1;
  const maxMes = Math.max(...A.meses.map((m) => m.minutos));
  const pct = (n: number) => Math.round((100 * n) / A.minutos);
  const flag = (p: "GT" | "MX") => A.paisesDetalle.find((x) => x.codigo === p)?.bandera;
  const panel = "flex flex-col gap-2.5";
  return (
    <Slide active={active} label="El año" blobs={["bg-primary", "bg-gold"]} deco={[{ src: "calendario", className: "right-4 top-[11%]", size: 92, rotate: -6 }, { src: "grafica", className: "left-3 bottom-[10%]", size: 64, delay: 0.6, rotate: 8 }]} blob={{ className: "-left-16 top-[26%]", color: "#fdeccd", size: 190 }}>
      <Eyebrow>Y en todo 2026…</Eyebrow>
      <TapToReveal active={active} hint="Toca para ver el año completo">
        {(open) => (
          <div className="flex flex-col gap-4">
            <div className="font-black leading-[.95] tracking-[-0.03em] text-primary" style={{ fontSize: "clamp(58px, 18vw, 88px)" }}>
              <CountUp to={A.minutos} active={active && open} />
            </div>
            <div className="font-black tracking-[-0.01em] text-foreground" style={{ fontSize: "clamp(20px, 6vw, 28px)" }}>minutos practicando con Margarita</div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { v: A.asesores, l: "asesores en la plataforma", c: "text-primary" },
                { v: A.practicaron, l: "ya practicaron conmigo", c: "text-turquoise" },
                { v: A.sesiones, l: "sesiones de práctica", c: "text-accent" },
              ].map((s) => (
                <Card key={s.l} className="rounded-2xl wr-clay">
                  <CardContent className="p-3">
                    <StatCard value={<span className={s.c}><CountUp to={s.v} active={active && open} /></span>} label={s.l} className="[&>p:first-child]:text-[24px] [&>p:first-child]:md:text-[24px] [&>p:last-child]:text-[11px]" />
                  </CardContent>
                </Card>
              ))}
            </div>
            <div role="tablist" aria-label="Ver el año por" className="inline-flex self-start gap-1 p-1 rounded-full bg-muted wr-clay-pill">
              {ANIO_TABS.map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => { if (tab !== t.id) { sfx.tick(); setTab(t.id); } }} className={cn("rounded-full px-3 py-1.5 text-[12px] font-bold transition-colors", tab === t.id ? "bg-primary text-primary-foreground wr-clay-btn" : "text-muted-foreground hover:text-foreground")}>
                  {t.label}
                </button>
              ))}
            </div>
            <AnimatePresence mode="wait">
              {tab === "pais" && (
                <motion.div key="pais" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3, ease: EASE }} className={panel}>
                  {A.paisesDetalle.map((p, i) => (
                    <motion.div key={p.codigo} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.1 }}>
                      <Card className="rounded-2xl wr-clay">
                        <CardContent className="p-3.5 flex flex-col gap-2">
                          <div className="flex items-center gap-2.5">
                            <img src={p.bandera} alt="" className="w-8 h-6 rounded-md object-cover shadow-sm" />
                            <div className="flex-1 leading-tight">
                              <div className="font-bold text-[15px] text-foreground">{p.nombre}</div>
                              <div className="text-[11px] text-muted-foreground">{p.sedes} {p.sedes === 1 ? "sede" : "sedes"} · {fmt(p.asesores)} asesores · {fmt(p.practicaron)} practicaron</div>
                            </div>
                            <div className="text-right leading-tight">
                              <div className="font-black tabular-nums text-[20px] text-primary">{fmt(p.minutos)}</div>
                              <div className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">minutos · {pct(p.minutos)}%</div>
                            </div>
                          </div>
                          <Progress value={(p.minutos / A.minutos) * 100} className="h-2.5 bg-muted [&>div]:duration-1000 [&>div]:ease-out [&>div]:bg-gradient-to-r [&>div]:from-primary [&>div]:to-turquoise" />
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                  <p className="text-[11px] text-muted-foreground">Además, {fmt(A.sinSede.asesores)} asesores de los primeros meses ({fmt(A.sinSede.minutos)} min) aún no tenían sede asignada.</p>
                </motion.div>
              )}
              {tab === "sedes" && (
                <motion.ol key="sedes" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3, ease: EASE }} className={cn(panel, "list-none m-0 p-0 gap-2")}>
                  {A.sedesDetalle.map((s, i) => (
                    <motion.li key={s.nombre} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.06 }}>
                      <div className="flex items-baseline justify-between gap-3 text-[14px]">
                        <span className={cn("flex items-center gap-2 font-medium text-foreground", i === 0 && "text-[16px] font-bold")}>
                          <span className="w-5 text-right tabular-nums text-muted-foreground text-[12px]">{i + 1}.</span>
                          <img src={flag(s.pais)} alt={s.pais} className="w-5 h-3.5 rounded-[3px] object-cover" />
                          {s.nombre}
                          <span className="text-[11px] font-normal text-muted-foreground">{s.practicaron}/{s.asesores}</span>
                        </span>
                        <span className={cn("font-black tabular-nums", i === 0 ? "text-primary" : "text-foreground")}>{fmt(s.minutos)}<span className="text-[10px] font-medium text-muted-foreground ml-1">min</span></span>
                      </div>
                      <Progress value={(s.minutos / maxSede) * 100} className={cn("h-2 mt-1 bg-muted [&>div]:duration-1000 [&>div]:ease-out", i === 0 ? "[&>div]:bg-gradient-to-r [&>div]:from-primary [&>div]:to-accent" : "[&>div]:bg-gradient-to-r [&>div]:from-turquoise [&>div]:to-primary")} />
                    </motion.li>
                  ))}
                  <p className="text-[11px] text-muted-foreground mt-1">Junto a cada sede: asesores que practicaron / asesores registrados.</p>
                </motion.ol>
              )}
              {tab === "meses" && (
                <motion.div key="meses" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3, ease: EASE }} className={panel}>
                  <div className="flex items-end gap-1.5 h-[150px]">
                    {A.meses.map((m, i) => {
                      const pico = m.minutos === maxMes;
                      return (
                        <div key={m.mes} className="flex-1 h-full flex flex-col justify-end items-center gap-1">
                          <span className={cn("text-[10px] font-bold tabular-nums", pico ? "text-primary" : "text-muted-foreground")}>{m.minutos >= 1000 ? `${(m.minutos / 1000).toFixed(1)}k` : m.minutos}</span>
                          <motion.div initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.08 + i * 0.06, duration: 0.6, ease: EASE }} className={cn("w-full rounded-t-xl origin-bottom wr-clay-step", pico ? "bg-gradient-to-b from-primary to-accent" : m.parcial ? "bg-gradient-to-b from-muted to-muted-foreground/30" : "bg-gradient-to-b from-turquoise to-primary/70")} style={{ height: `${Math.max(6, (m.minutos / maxMes) * 100)}%` }} aria-label={`${m.mes}: ${fmt(m.minutos)} minutos`} />
                          <span className={cn("text-[10px] uppercase tracking-wide", pico ? "font-bold text-primary" : "text-muted-foreground")}>{m.mes}</span>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[12px] text-muted-foreground">
                    El pico fue <strong className="text-foreground">{A.mesPico.nombre}</strong>, el mes del torneo: {fmt(A.mesPico.minutos)} minutos y {A.mesPico.activos} asesores activos. El día más intenso del año: el {A.diaPico.fecha}, con {A.diaPico.sesiones} sesiones. Diciembre va al corte del 21.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </TapToReveal>
      <motion.p variants={rise} className="text-[12px] text-muted-foreground">Fuente: {A.fuente} · {A.periodo}.</motion.p>
    </Slide>
  );
}

/** Mini quiz: ¿cuál fue el escenario más practicado? Luego se muestra el ranking. */
function EscenariosSlide({ active }: { active: boolean }) {
  const [pick, setPick] = useState<WrappedEscenario | null>(null);
  const top = W.escenarios[0];
  const maxPracticas = top.practicas;
  // Las 3 opciones más practicadas, en orden distinto al ranking para no delatar la respuesta.
  const opciones = useMemo(() => {
    const [a, b, c] = W.escenarios.slice(0, 3);
    return [b, c, a];
  }, []);
  useEffect(() => { if (!active) setPick(null); }, [active]);
  const acierto = pick === top;
  return (
    <Slide active={active} label="Escenarios" blobs={["bg-gold", "bg-turquoise"]} deco={[{ src: "telefono", className: "right-5 top-[12%]", size: 88, rotate: 10 }, { src: "megafono", className: "left-4 bottom-[12%]", size: 64, delay: 0.5, rotate: -10 }]} blob={{ className: "-left-20 top-[8%]", color: "#fdeccd", size: 190 }}>
      <Eyebrow>{pick ? "Lo que más practicaron" : "Mini quiz"}</Eyebrow>
      <AnimatePresence mode="wait">
        {!pick ? (
          <motion.div key="q" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.4, ease: EASE }} className="flex flex-col gap-4">
            <H2 text="¿Cuál creen que fue el escenario más practicado?" size="clamp(24px, 7vw, 32px)" />
            <motion.p variants={rise} className="text-[14px] text-muted-foreground">Toquen una opción.</motion.p>
            <div className="flex flex-col gap-2.5">
              {opciones.map((o, i) => (
                <motion.div key={o.nombre} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.1 }}>
                  <Button type="button" variant="outline" onClick={() => { setPick(o); if (o === top) sfx.success(); else sfx.fail(); }} className="w-full h-auto justify-start gap-3 rounded-2xl px-4 py-3.5 text-left text-[15px] font-medium whitespace-normal wr-clay-btn-light">
                    <span className="grid place-items-center w-7 h-7 shrink-0 rounded-full bg-primary/10 text-primary font-bold text-[13px]">{"ABC"[i]}</span>
                    {o.nombre}
                  </Button>
                </motion.div>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div key="r" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="flex flex-col gap-4">
            <div className={cn("inline-flex self-start items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-bold", acierto ? "bg-lime/20 text-foreground" : "bg-accent/15 text-foreground")}>
              {acierto ? <Check className="w-4 h-4 text-lime" /> : <Sparkles className="w-4 h-4 text-accent" />}
              {acierto ? "¡Acertaron!" : `Casi. Fue “${top.nombre}”.`}
            </div>
            <H2 text="Los escenarios favoritos" size="clamp(26px, 7.5vw, 36px)" />
            <ol className="list-none m-0 p-0 flex flex-col gap-3">
              {W.escenarios.map((e, i) => (
                <motion.li key={e.nombre} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.1 }}>
                  <div className="flex items-baseline justify-between gap-3 text-[14px]">
                    <span className={cn("font-medium text-foreground", i === 0 && "text-[16px] font-bold", e === pick && !acierto && "underline decoration-accent decoration-2 underline-offset-4")}>{i + 1}. {e.nombre}</span>
                    <span className={cn("font-black tabular-nums", i === 0 ? "text-primary" : "text-foreground")}>{fmt(e.practicas)}</span>
                  </div>
                  <Progress
                    value={(e.practicas / maxPracticas) * 100}
                    className={cn("h-2.5 mt-1.5 bg-muted [&>div]:duration-1000 [&>div]:ease-out", i === 0 ? "[&>div]:bg-gradient-to-r [&>div]:from-primary [&>div]:to-accent" : "[&>div]:bg-gradient-to-r [&>div]:from-turquoise [&>div]:to-primary")}
                  />
                </motion.li>
              ))}
            </ol>
            <p className="text-[13px] text-muted-foreground">
              La objeción más practicada: <strong className="text-foreground">“{W.actividad.objecionMasPracticada}”</strong>.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </Slide>
  );
}

/** Frases reales: el mismo transcriptor de la pantalla de práctica; cada toque trae la siguiente frase. */
function FrasesSlide({ active }: { active: boolean }) {
  const [shown, setShown] = useState(0);
  const total = W.frases.length;
  useEffect(() => {
    if (!active) { setShown(0); return; }
    const t = window.setTimeout(() => setShown(1), 500); // la primera llega sola; el resto, con un toque
    return () => window.clearTimeout(t);
  }, [active]);
  const last = W.frases[shown - 1];
  const done = shown >= total;
  const messages = useMemo(
    () => W.frases.slice(0, shown).map((f, i) => ({ id: String(i), text: f.texto, isUser: f.quien === "consultor", timestamp: new Date() })),
    [shown],
  );
  return (
    <Slide active={active} label="Frases" blobs={["bg-turquoise", "bg-primary"]} hint={done ? "Desliza hacia abajo" : false} deco={[{ src: "globo", className: "left-3 top-[9%]", size: 60, rotate: -8 }, { src: "microfono", className: "right-4 bottom-[13%]", size: 72, delay: 0.5, rotate: 12 }]}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-col gap-3">
          <Eyebrow>Lo que escuchó Margarita</Eyebrow>
          <H2 text="Frases reales de las prácticas" size="clamp(24px, 7vw, 32px)" />
        </div>
        <motion.div variants={pop}>
          <Orb size="sm" speaking={!!last && last.quien === "margarita"} listening={!!last && last.quien === "consultor"} />
        </motion.div>
      </div>
      <motion.div variants={rise}>
        <Card className="rounded-2xl wr-clay overflow-hidden">
          <div className="px-4 py-2 border-b border-border flex items-center justify-between text-[12px] font-medium text-muted-foreground">
            <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-lime animate-pulse" /> Transcripción en vivo</span>
            <span className="tabular-nums">{shown}/{total}</span>
          </div>
          <div className="h-[38vh] max-h-[360px]">
            <LiveTranscript messages={messages} />
          </div>
        </Card>
      </motion.div>
      <motion.div variants={rise} className="flex items-center justify-between gap-3">
        <p className="text-[12px] text-muted-foreground">Derecha: consultores. Izquierda: Margarita.</p>
        <Button type="button" onClick={() => { sfx.pop(); setShown((s) => Math.min(total, s + 1)); }} disabled={done} className={cn("rounded-full font-bold shrink-0 wr-clay-btn", !done && "animate-pulse")}>
          <MessageCircle className="w-4 h-4 mr-2" /> {done ? "Eso fue todo" : "Siguiente frase"}
        </Button>
      </motion.div>
    </Slide>
  );
}

/**
 * Podio compacto dentro de la pantalla "Cifras": los tres ganadores del torneo
 * en una tarjeta; tocar a cada uno aplaude (confeti + aplausos).
 */
function PodioMini({ active }: { active: boolean }) {
  const reduced = useReducedMotion();
  const [aplausos, setAplausos] = useState(0);
  useEffect(() => { if (!active) setAplausos(0); }, [active]);
  const ganadores = useMemo(() => [...W.ganadores].sort((a, b) => a.lugar - b.lugar), []);
  const aplaudir = (e: React.MouseEvent<HTMLButtonElement>, g: WrappedGanador) => {
    if (g.lugar === 1) sfx.fanfare(); else sfx.applause(12);
    setAplausos((n) => n + 1);
    if (!reduced) confettiFrom(e.currentTarget, { particleCount: g.lugar === 1 ? 90 : 50, spread: 80 });
  };
  return (
    <motion.div variants={rise}>
      <Card className="rounded-2xl wr-clay">
        <CardContent className="p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              <Trophy className="w-4 h-4 text-gold" /> El podio del torneo
            </div>
            <span className="text-[11px] text-muted-foreground flex items-center gap-1"><Hand className="w-3.5 h-3.5 text-primary" />{aplausos === 0 ? "Toca para aplaudir" : `${aplausos} ${aplausos === 1 ? "aplauso" : "aplausos"}`}</span>
          </div>
          <ol className="list-none m-0 p-0 flex flex-col gap-2">
            {ganadores.map((g) => {
              const p = PLACE[g.lugar];
              return (
                <li key={g.lugar}>
                  <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={(e) => aplaudir(e, g)} className={cn("w-full flex items-center gap-3 rounded-2xl px-2.5 py-2 text-left", p.soft)} aria-label={`Aplaudir a ${g.nombre}, ${p.corto}`}>
                    <span className={cn("font-black leading-none tabular-nums w-9 text-center", p.text)} style={{ fontSize: 26 }}>{g.lugar}<span className="align-top text-[0.4em] font-bold">{PLACE_SUFFIX[g.lugar]}</span></span>
                    <Foto g={g} size={g.lugar === 1 ? 44 : 38} />
                    <span className="flex-1 min-w-0 leading-tight">
                      <span className={cn("block font-bold text-foreground truncate", g.lugar === 1 ? "text-[15px]" : "text-[14px]")}>{g.nombre}</span>
                      <span className="block text-[11px] text-muted-foreground truncate">{p.label} · {g.sede.replace("División Élite de ", "")}</span>
                    </span>
                    <img src={`${CLAY}/medalla-${g.lugar}.png`} alt="" className="w-8 h-8 shrink-0 wr-clay-img" />
                  </motion.button>
                </li>
              );
            })}
          </ol>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/**
 * Transición líquida: desde el botón pulsado brotan tres gotas de color que se
 * funden (filtro "goo") hasta cubrir la pantalla; aparece la marca "Wrapped" y
 * luego el fluido se contrae hacia el centro descubriendo la portada.
 */
function LiquidReveal({ origin, onDone }: { origin: { x: number; y: number }; onDone: () => void }) {
  const D = 2 * Math.hypot(Math.max(window.innerWidth, 520), window.innerHeight) + 200;
  const drops = [
    { c: "hsl(var(--lime))", d: 0.95, delay: 0 },
    { c: "hsl(var(--turquoise))", d: 1.1, delay: 0.08 },
    { c: "hsl(var(--primary))", d: 1.25, delay: 0.16 }, // la última queda encima: morado de marca
  ];
  useEffect(() => { const t = window.setTimeout(onDone, 2600); return () => window.clearTimeout(t); }, [onDone]);
  return (
    <motion.div
      className="absolute inset-0 z-[60] pointer-events-none overflow-hidden"
      initial={{ clipPath: "circle(160% at 50% 50%)" }}
      animate={{ clipPath: ["circle(160% at 50% 50%)", "circle(160% at 50% 50%)", "circle(0% at 50% 50%)"] }}
      transition={{ duration: 2.6, times: [0, 0.72, 1], ease: [0.76, 0, 0.24, 1] }}
    >
      <svg width="0" height="0" className="absolute"><filter id="wr-goo"><feGaussianBlur in="SourceGraphic" stdDeviation="14" result="b" /><feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11" /></filter></svg>
      <div className="absolute inset-0" style={{ filter: "url(#wr-goo)" }}>
        {drops.map((g, i) => (
          <motion.span
            key={i} aria-hidden className="absolute block"
            style={{ left: origin.x, top: origin.y, width: D, height: D, marginLeft: -D / 2, marginTop: -D / 2, background: g.c }}
            initial={{ scale: 0, borderRadius: "45% 55% 52% 48% / 55% 45% 55% 45%" }}
            animate={{ scale: 1, borderRadius: ["45% 55% 52% 48% / 55% 45% 55% 45%", "55% 45% 48% 52% / 45% 55% 45% 55%", "50% 50% 50% 50% / 50% 50% 50% 50%"] }}
            transition={{ scale: { duration: g.d, delay: g.delay, ease: [0.22, 1, 0.36, 1] }, borderRadius: { duration: g.d, delay: g.delay } }}
          />
        ))}
      </div>
      {/* Marca sobre el fluido */}
      <motion.div
        className="absolute inset-0 grid place-items-center text-center"
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: [0, 1, 1, 0], scale: [0.6, 1, 1.04, 1.25] }}
        transition={{ duration: 2.6, times: [0.22, 0.4, 0.72, 0.9], ease: "easeOut" }}
      >
        <div className="flex flex-col items-center gap-3">
          <img src={logoSenoriales} alt="" className="h-24 w-auto drop-shadow-[0_12px_24px_rgba(0,0,0,.25)] brightness-0 invert" />
          <span className="font-black tracking-[-0.03em] text-white drop-shadow-[0_8px_24px_rgba(0,0,0,.25)]" style={{ fontSize: "clamp(56px, 16vw, 80px)", lineHeight: 1 }}>{W.marca}</span>
          <span className="text-[13px] font-bold uppercase tracking-[0.2em] text-white/90">{W.marcaSub}</span>
        </div>
      </motion.div>
    </motion.div>
  );
}

/** Botón "Compartir" de cada pantalla (abajo a la izquierda, misma fila que los controles). */
function SlideShare({ onClick }: { onClick: () => void }) {
  return (
    <div className="absolute left-3 z-30" style={{ bottom: "calc(14px + env(safe-area-inset-bottom, 0px))" }}>
      <Button type="button" variant="outline" size="sm" onClick={onClick} className="rounded-full h-10 px-3.5 bg-card/90 backdrop-blur shadow-sm font-bold">
        <Share2 className="w-4 h-4 mr-1.5" /> Compartir
      </Button>
    </div>
  );
}

/* ====================================================================== */

export default function Wrapped() {
  const reduced = useReducedMotion();
  const deckRef = useRef<HTMLDivElement>(null);
  const musicRef = useRef<HTMLAudioElement | null>(null);

  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const autoStart = params.get("auto") === "1";
  const startSlide = Math.max(0, Number(params.get("slide") ?? 0) || 0);

  const [active, setActive] = useState(startSlide);
  const [started, setStarted] = useState(autoStart);
  const [muted, setMuted] = useState(autoStart);
  const [musicOk, setMusicOk] = useState(true);

  const hayMomentos = W.momentos.length > 0;

  // Orden de pantallas. Se numeran al renderizar con `next()`.
  // Portada, El camino, Cifras (con podio), El año, Escenarios, Frases, [Momentos], Cierre.
  const slideCount = 7 + (hayMomentos ? 1 : 0);

  useEffect(() => {
    const prev = document.title;
    document.title = `${W.marca} ${W.marcaSub} · ${W.titulo} ${W.anio}`;
    return () => { document.title = prev; };
  }, []);

  /* ---- música ---- */
  useEffect(() => {
    const music = new Audio(W.audio.musica);
    music.loop = true;
    music.preload = "auto";
    music.volume = 0.35;
    music.addEventListener("error", () => setMusicOk(false));
    musicRef.current = music;
    return () => { music.pause(); musicRef.current = null; };
  }, []);
  useEffect(() => { if (musicRef.current) musicRef.current.muted = muted; sfx.setEnabled(!muted); }, [muted]);
  const frameRef = useRef<HTMLDivElement>(null);
  // `?liquid=1` dispara la transición al cargar (sólo para revisarla/capturarla).
  const [liquid, setLiquid] = useState<{ x: number; y: number } | null>(() => (params.get("liquid") === "1" ? { x: 260, y: 640 } : null));
  const start = useCallback((e?: React.MouseEvent<HTMLElement>, silent = false) => {
    if (silent) setMuted(true);
    const m = musicRef.current;
    if (m && !muted && !silent) m.play().catch(() => setMusicOk(false)); // dentro del gesto del usuario
    sfx.unlock();
    if (!silent && !muted) sfx.liquid();
    if (reduced || !e) { setStarted(true); return; }
    const f = frameRef.current?.getBoundingClientRect();
    const r = e.currentTarget.getBoundingClientRect();
    setLiquid({ x: r.left + r.width / 2 - (f?.left ?? 0), y: r.top + r.height / 2 - (f?.top ?? 0) });
    window.setTimeout(() => setStarted(true), 900); // la compuerta se va cuando el fluido ya la tapó
  }, [muted, reduced]);
  const liquidDone = useCallback(() => setLiquid(null), []);

  /* ---- pantalla activa ---- */
  const sectionsOf = (deck: HTMLElement) => Array.from(deck.querySelectorAll<HTMLElement>("[data-slide]"));
  const scrollToSlide = useCallback((n: number, smooth: boolean) => {
    const deck = deckRef.current;
    if (!deck) return;
    const target = sectionsOf(deck)[Math.max(0, Math.min(slideCount - 1, n))];
    if (target) deck.scrollTo({ top: target.offsetTop, behavior: smooth ? "smooth" : "auto" });
  }, [slideCount]);

  useEffect(() => {
    if (startSlide > 0) scrollToSlide(startSlide, false);
  }, [startSlide, scrollToSlide]);

  // Pantalla activa = la que ocupa el centro del deck. Se calcula por scroll (no con
  // IntersectionObserver) para que funcione también si una pantalla es más alta que el deck.
  useEffect(() => {
    const deck = deckRef.current;
    if (!deck) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const center = deck.scrollTop + deck.clientHeight / 2;
      const sections = sectionsOf(deck);
      const hit = sections.find((s) => center >= s.offsetTop && center < s.offsetTop + s.offsetHeight) ?? sections[sections.length - 1];
      if (hit) setActive(Number(hit.dataset.slide));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    deck.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
    return () => { deck.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); if (raf) cancelAnimationFrame(raf); };
  }, [hayMomentos]);

  const go = useCallback((delta: number) => scrollToSlide(active + delta, !reduced), [active, scrollToSlide, reduced]);

  // Sonido suave al cambiar de pantalla (no en la primera ni antes de empezar)
  const prevActive = useRef(active);
  useEffect(() => {
    if (started && prevActive.current !== active) sfx.swipe();
    prevActive.current = active;
  }, [active, started]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (["ArrowDown", "PageDown", " "].includes(ev.key)) { ev.preventDefault(); go(1); }
      else if (["ArrowUp", "PageUp"].includes(ev.key)) { ev.preventDefault(); go(-1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  /* ---- compartir (imagen formato historia de la pantalla actual) ---- */
  const [shareOpen, setShareOpen] = useState(params.get("share") === "1");
  const shareUrl = useMemo(() => `${window.location.origin}/wrapped`, []);
  const brand = useMemo<ShareCardBrand>(() => ({ logoSrc: logoSenoriales, marca: W.marca, marcaSub: W.marcaSub, evento: `${W.titulo} ${W.anio}`, url: shareUrl.replace(/^https?:\/\//, ""), iconBase: CLAY }), [shareUrl]);
  const shareItems = useMemo<ShareItem[]>(() => {
    const top = W.escenarios[0];
    const items: ShareItem[] = [
      { label: "Portada", spec: { headline: String(W.anio), sub: W.titulo, lines: [W.coach.intro], icon: "chispas" } },
      { label: "El camino", spec: { eyebrow: "El camino", headline: "Cinco fechas, un podio", lines: W.hitos.map((h) => `${h.fecha}: ${h.texto}`), icon: "calendario", lineIcons: W.hitos.map((h) => (h.final ? "trofeo" : "estrella")) } },
      { label: "Cifras", spec: { eyebrow: "Durante el torneo, Margarita escuchó", headline: fmt(W.actividad.practicas), sub: "prácticas con consultores", lines: [`${W.actividad.horas} horas de conversación`, `${W.actividad.diaPico.practicas} prácticas en un solo día, el ${W.actividad.diaPico.fecha}`, ...[...W.ganadores].sort((a, b) => a.lugar - b.lugar).map((g) => `${PLACE[g.lugar].corto}: ${g.nombre} · ${g.sede.replace("División Élite de ", "")}`)], icon: "audifonos", lineIcons: ["reloj", "fuego", "medalla-1", "medalla-2", "medalla-3"] } },
      { label: "El año", spec: { eyebrow: "En todo 2026, con Margarita", headline: fmt(W.anual.minutos), sub: "minutos de práctica en la plataforma", lines: [`${fmt(W.anual.asesores)} asesores, ${fmt(W.anual.practicaron)} ya practicaron`, ...W.anual.paisesDetalle.map((p) => `${p.nombre}: ${fmt(p.minutos)} min · ${p.sedes} ${p.sedes === 1 ? "sede" : "sedes"}`), `Mes pico: ${W.anual.mesPico.nombre}, ${fmt(W.anual.mesPico.minutos)} min`], icon: "calendario", lineIcons: ["estrella", "globo", "globo", "fuego"] } },
      { label: "Escenarios", spec: { eyebrow: "Lo que más practicaron", headline: top.nombre, sub: `${fmt(top.practicas)} prácticas`, lines: W.escenarios.slice(1, 5).map((e, i) => `${i + 2}. ${e.nombre} · ${fmt(e.practicas)}`), icon: "telefono", lineIcons: ["grafica", "grafica", "grafica", "grafica"] } },
      { label: "Frases", spec: { eyebrow: "Lo que escuchó Margarita", headline: "Frases reales de las prácticas", lines: W.frases.slice(0, 3).map((f) => `“${f.texto}”`), icon: "microfono", lineIcons: W.frases.slice(0, 3).map(() => "globo") } },
    ];
    if (hayMomentos) items.push({ label: "Momentos", spec: { eyebrow: "Momentos", headline: "Lo que vivimos", lines: [`${W.titulo} ${W.anio}`], icon: "corazon" } });
    items.push({ label: "Cierre", spec: { eyebrow: "Margarita, tu coach de IA", headline: W.cierre.despedida, lines: [W.cierre.adelanto], icon: "confeti", lineIcons: ["cohete"] } });
    return items;
  }, [hayMomentos]);
  const [shareIndex, setShareIndex] = useState(0);
  const [boothOpen, setBoothOpen] = useState(params.get("foto") === "1");
  const photoBrand = useMemo<PhotoFrameBrand>(() => ({ logoSrc: logoSenoriales, iconBase: CLAY, marca: W.marca, marcaSub: W.marcaSub, evento: `${W.titulo} ${W.anio}`, url: shareUrl.replace(/^https?:\/\//, "") }), [shareUrl]);
  const openShare = useCallback((i: number) => { sfx.tick(); setShareIndex(i); setShareOpen(true); }, []);

  const celebrarCierre = (e: React.MouseEvent<HTMLButtonElement>) => {
    sfx.party();
    if (reduced) return;
    confettiFrom(e.currentTarget, { particleCount: 120, spread: 110 });
  };

  let idx = 0;
  const next = () => idx++;
  const sec = "relative min-h-full flex flex-col snap-start snap-always";
  /** Botón de compartir para la sección recién numerada (idx ya avanzó). */
  const shareBtn = () => { const i = idx - 1; return <SlideShare onClick={() => openShare(i)} />; };

  return (
    <div className="fixed inset-0 overflow-hidden bg-background text-foreground" style={{ fontFamily: FONT }}>
      <div ref={frameRef} className="relative h-full max-w-[520px] mx-auto bg-card sm:shadow-[0_0_0_1px_hsl(var(--border)),0_30px_80px_-20px_rgba(46,45,130,.25)]">
        <style>{CLAY_CSS}</style>
        <AnimatePresence>{liquid && <LiquidReveal key="liquid" origin={liquid} onDone={liquidDone} />}</AnimatePresence>
        {/* Cabecera: progreso tipo historias + logo */}
        <div className="absolute top-0 left-0 right-0 z-30 px-4" style={{ paddingTop: "calc(10px + env(safe-area-inset-top, 0px))" }}>
          <div className="flex gap-1" aria-hidden>
            {Array.from({ length: slideCount }).map((_, i) => (
              <span key={i} className="relative flex-1 h-[3px] rounded-full overflow-hidden bg-muted">
                <span className="absolute inset-0 origin-left bg-primary transition-transform duration-500" style={{ transform: i <= active ? "scaleX(1)" : "scaleX(0)" }} />
              </span>
            ))}
          </div>
          <div className="mt-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img src={logoSenoriales} alt="Centro de Negocios" className="h-8 w-auto" />
              <span className="text-[13px] font-black leading-tight bg-gradient-to-r from-primary via-turquoise to-lime bg-clip-text text-transparent">{W.marca}</span>
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground leading-tight hidden min-[380px]:inline">{W.marcaSub}</span>
            </div>
            <Badge variant="outline" className="rounded-full gap-1 border-border text-muted-foreground font-medium bg-card/80 backdrop-blur">
              <Trophy className="w-3 h-3 text-gold" /> {active + 1} / {slideCount}
            </Badge>
          </div>
        </div>

        {/* Controles */}
        <div className="absolute z-30 right-3 flex items-center gap-2" style={{ bottom: "calc(14px + env(safe-area-inset-bottom, 0px))" }}>
          <Button type="button" variant="outline" size="icon" onClick={() => setMuted((m) => !m)} className="rounded-full bg-card/90 backdrop-blur shadow-sm" aria-label={muted ? "Activar música" : "Silenciar"}>
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </Button>
          <Button type="button" variant="outline" size="icon" onClick={() => openShare(active)} className="rounded-full bg-card/90 backdrop-blur shadow-sm" aria-label="Compartir esta pantalla">
            <Share2 className="w-4 h-4" />
          </Button>
        </div>

        <ShareSheet open={shareOpen} onOpenChange={setShareOpen} items={shareItems} initialIndex={shareIndex} brand={brand} shareUrl={shareUrl} shareText={W.compartir.texto} />
        <PhotoBooth open={boothOpen} onClose={() => setBoothOpen(false)} brand={photoBrand} shareText={W.compartir.texto} />

        {/* Compuerta: el audio sólo arranca con un gesto del usuario */}
        <AnimatePresence>
          {!started && (
            <motion.div key="gate" exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.5 }} className="absolute inset-0 z-40 grid place-items-center bg-card/95 backdrop-blur-md">
              <motion.div variants={stagger(0.12)} initial="hidden" animate="show" className="flex flex-col items-center gap-3 text-center px-8">
                <motion.img variants={pop} src={logoSenoriales} alt="Centro de Negocios" className="h-32 max-h-[16vh] w-auto" />
                <motion.div variants={pop}><Marca size="lg" /></motion.div>
                <Kinetic text={`${W.titulo} ${W.anio}`} className="justify-center font-bold text-foreground text-balance" style={{ fontSize: "clamp(20px, 5.5vw, 26px)" }} />
                <motion.div variants={pop} className="mt-1"><MargaritaTocable size="md" /></motion.div>
                <motion.p variants={rise} className="text-[15px] text-muted-foreground max-w-[30ch]">¿Están listos? Suban el volumen y toquen <strong className="text-foreground">Empezar</strong>.</motion.p>
                <motion.div variants={rise} className="flex flex-col items-center gap-2 mt-1">
                  <Button type="button" size="lg" onClick={start} className="rounded-full px-8 font-bold animate-pulse hover:animate-none wr-clay-btn">
                    <Play className="w-4 h-4 mr-2" /> Empezar
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={(e) => start(e, true)} className="text-muted-foreground">
                    Ver sin sonido
                  </Button>
                </motion.div>
                {!musicOk && <p className="text-[12px] text-destructive">No se encontró la música de fondo.</p>}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pantallas */}
        <div ref={deckRef} className="h-full overflow-y-auto snap-y snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">

          {/* 0. Portada */}
          <section data-slide={next()} className={sec}>
            <Slide active={active === 0 && started} label="Portada" blobs={["bg-primary", "bg-lime"]} hint="Desliza hacia abajo para empezar" deco={[{ src: "chispas", className: "right-5 top-[12%]", size: 84, rotate: 10 }, { src: "estrella", className: "left-4 top-[36%]", size: 56, delay: 0.6, rotate: -14 }, { src: "cohete", className: "right-6 bottom-[22%]", size: 72, delay: 0.9, rotate: -20 }]} blob={{ className: "-left-20 top-[10%]", color: "#ece6fa", size: 200 }}>
              <motion.img variants={pop} src={logoSenoriales} alt="Centro de Negocios" className="h-28 max-h-[14vh] w-auto self-center" />
              <motion.div variants={pop} className="self-center"><Marca size="md" /></motion.div>
              <motion.div variants={rise} className="font-black leading-[.9] tracking-[-0.04em] bg-gradient-to-r from-primary via-turquoise to-lime bg-clip-text text-transparent" style={{ fontSize: "clamp(72px, 23vw, 112px)" }}>
                {W.anio}
              </motion.div>
              <Kinetic text={W.titulo} className="font-black tracking-[-0.01em] text-foreground" style={{ fontSize: "clamp(36px, 10.5vw, 52px)" }} />
              <motion.div variants={rise} className="flex items-center gap-1 -ml-3">
                <MargaritaTocable size="sm" />
                <Card className="rounded-2xl wr-clay flex-1">
                  <CardContent className="p-3.5 text-[14px] leading-relaxed text-foreground">{W.coach.intro}</CardContent>
                </Card>
              </motion.div>
            </Slide>
            {shareBtn()}
          </section>

          {/* 1. El camino */}
          <section data-slide={next()} className={sec}>
            <Slide active={active === 1} label="El camino" blobs={["bg-accent", "bg-primary"]} deco={[{ src: "calendario", className: "right-4 top-[12%]", size: 96, rotate: 6 }, { src: "fuego", className: "right-8 bottom-[14%]", size: 60, delay: 0.6, rotate: -6 }]} blob={{ className: "-right-16 top-[40%]", color: "#fde3da", size: 180 }}>
              <Eyebrow>El camino</Eyebrow>
              <H2 text="Cinco fechas, un podio" />
              <motion.ol variants={rise} className="relative list-none m-0 pl-[22px] flex flex-col gap-3.5 border-l-2 border-border">
                <motion.span variants={growY} aria-hidden className="absolute left-[-2px] top-0 bottom-0 w-[2px] origin-top bg-gradient-to-b from-primary via-turquoise to-lime" />
                {W.hitos.map((h) => (
                  <motion.li key={h.fecha} variants={rise} className="relative">
                    <span aria-hidden className={cn("absolute left-[-29px] top-[6px] w-3 h-3 rounded-full box-border border-2 border-primary", h.final ? "bg-primary shadow-[0_0_0_6px_hsl(var(--primary)/.15)]" : "bg-card")} />
                    <span className="block font-bold text-[18px] leading-[1.1] text-primary">{h.fecha}</span>
                    <span className="text-[14px] text-muted-foreground">{h.texto}</span>
                  </motion.li>
                ))}
              </motion.ol>
            </Slide>
            {shareBtn()}
          </section>

          {/* 2. Cifras reales (toca para revelar) + podio del torneo */}
          <section data-slide={next()} className={sec}>
            <CifrasSlide active={active === 2} />
            {shareBtn()}
          </section>

          {/* 3. El año completo en la plataforma (país / sedes / meses) */}
          <section data-slide={next()} className={sec}>
            <AnioSlide active={active === 3} />
            {shareBtn()}
          </section>

          {/* 4. Mini quiz + ranking de escenarios */}
          <section data-slide={next()} className={sec}>
            <EscenariosSlide active={active === 4} />
            {shareBtn()}
          </section>

          {/* 5. Frases (toca para la siguiente) */}
          <section data-slide={next()} className={sec}>
            <FrasesSlide active={active === 5} />
            {shareBtn()}
          </section>

          {/* Momentos (sólo si hay fotos) */}
          {hayMomentos && (
            <section data-slide={next()} className={sec}>
              <Slide active={active === 6} label="Momentos" blobs={["bg-primary", "bg-turquoise"]}>
                <Eyebrow>Momentos</Eyebrow>
                <H2 text="Lo que vivimos" />
                <motion.div variants={stagger(0.1)} className="grid grid-cols-2 gap-2.5">
                  {W.momentos.slice(0, 6).map((m, i) => (
                    <motion.figure key={m.src} variants={pop} className={cn("m-0 rounded-2xl overflow-hidden bg-muted border border-border", i === 0 && W.momentos.length % 2 === 1 && "col-span-2")} style={{ aspectRatio: i === 0 && W.momentos.length % 2 === 1 ? "16/9" : "1" }}>
                      <img src={m.src} alt={m.caption ?? ""} className="w-full h-full object-cover" loading="lazy" />
                    </motion.figure>
                  ))}
                </motion.div>
              </Slide>
              {shareBtn()}
            </section>
          )}

          {/* Cierre */}
          <section data-slide={next()} className={sec}>
            <Slide active={active === slideCount - 1} label="Cierre" blobs={["bg-turquoise", "bg-primary"]} hint={false} center deco={[{ src: "confeti", className: "right-4 top-[10%]", size: 96, rotate: 12 }, { src: "corazon", className: "left-4 top-[22%]", size: 64, delay: 0.6, rotate: -10 }]} blob={{ className: "-right-16 top-[28%]", color: "#dff3f1", size: 180 }}>
              <motion.div variants={rise} className="flex items-center gap-2">
                <Orb size="sm" speaking />
                <div className="text-left"><strong className="text-foreground">{W.coach.nombre}</strong><br /><span className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">{W.coach.rol}</span></div>
              </motion.div>
              <H2 text={W.cierre.titulo} size="clamp(20px, 6vw, 28px)" className="justify-center" />
              <motion.p variants={rise} className="text-[13px] leading-relaxed text-muted-foreground max-w-[40ch]">{W.cierre.texto}</motion.p>
              <motion.div variants={rise} className="w-full">
                <Card className="rounded-2xl wr-clay-tint bg-primary/10 text-left">
                  <CardContent className="p-3.5 text-[13px] text-foreground flex gap-2">
                    <Sparkles className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <span><strong className="text-primary">Aquí entre nosotros:</strong> {W.cierre.adelanto}</span>
                  </CardContent>
                </Card>
              </motion.div>
              <motion.p variants={rise} className="italic text-[19px] leading-[1.3] text-foreground">{W.cierre.despedida}</motion.p>
              <motion.div variants={pop} className="w-full">
                <button type="button" onClick={() => { sfx.pop(); setBoothOpen(true); }} className="w-full rounded-[26px] p-4 flex items-center gap-4 text-left wr-clay">
                  <span className="grid place-items-center w-14 h-14 rounded-full bg-primary text-primary-foreground shrink-0 wr-clay-btn"><Camera className="w-6 h-6" /></span>
                  <span className="flex-1">
                    <span className="block font-black text-[17px] text-foreground leading-tight">Tómense la foto del Wrapped</span>
                    <span className="block text-[13px] text-muted-foreground mt-0.5">Con marco de arcilla, lista para guardar y compartir.</span>
                  </span>
                  <img src={`${CLAY}/confeti.png`} alt="" className="w-12 h-12 wr-clay-img" />
                </button>
              </motion.div>
              <motion.div variants={rise} className="flex flex-wrap items-center justify-center gap-2">
                <Button type="button" onClick={celebrarCierre} className="rounded-full font-bold wr-clay-btn">
                  <PartyPopper className="w-4 h-4 mr-2" /> ¡Felicitar!
                </Button>
                <Button type="button" variant="outline" onClick={() => openShare(slideCount - 1)} className="rounded-full font-bold">
                  <Share2 className="w-4 h-4 mr-2" /> Compartir
                </Button>
                <Button type="button" variant="ghost" onClick={() => scrollToSlide(0, !reduced)} className="rounded-full">
                  <RotateCcw className="w-4 h-4 mr-2" /> Ver de nuevo
                </Button>
              </motion.div>
              <motion.img variants={pop} src={logoSenoriales} alt="Centro de Negocios" className="h-28 max-h-[14vh] w-auto mt-1" />
              <motion.div variants={pop}><Marca size="sm" /></motion.div>
            </Slide>
            {shareBtn()}
          </section>
        </div>
      </div>
    </div>
  );
}
