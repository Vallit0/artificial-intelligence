import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Download, ImagePlus, RefreshCcw, Share2, SwitchCamera, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PHOTO_FRAMES, renderPhotoCard, type PhotoFrameBrand, type PhotoFrameId } from "@/lib/wrapped-photo-frame";
import { sfx } from "@/lib/wrapped-sfx";

/**
 * Cabina de fotos del Wrapped: cámara en vivo (selfie espejada) dentro de un
 * marco de marca con íconos de arcilla, cuenta regresiva 3-2-1, flash, y la
 * foto final compuesta en formato historia (1080×1920) lista para guardar o
 * mandar al menú nativo de compartir. Si no hay cámara o no dan permiso, se
 * puede subir una foto de la galería.
 */

interface Props {
  open: boolean;
  onClose: () => void;
  brand: PhotoFrameBrand;
  shareText: string;
}

type Stage = "live" | "countdown" | "result" | "nocam";

export default function PhotoBooth({ open, onClose, brand, shareText }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [frame, setFrame] = useState<PhotoFrameId>("celebracion");
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [stage, setStage] = useState<Stage>("live");
  const [count, setCount] = useState(0);
  const [flash, setFlash] = useState(false);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const F = PHOTO_FRAMES.find((f) => f.id === frame) ?? PHOTO_FRAMES[0];

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(async (mode: "user" | "environment") => {
    stop();
    if (!navigator.mediaDevices?.getUserMedia) { setStage("nocam"); setNote("Este navegador no permite usar la cámara. Puedes subir una foto."); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 1920 } }, audio: false });
      streamRef.current = s;
      if (videoRef.current) { videoRef.current.srcObject = s; await videoRef.current.play().catch(() => {}); }
      setStage("live"); setNote(null);
    } catch {
      setStage("nocam");
      setNote("No pudimos abrir la cámara (permiso denegado o sin cámara). Puedes subir una foto de la galería.");
    }
  }, [stop]);

  useEffect(() => {
    if (!open) { stop(); return; }
    setBlob(null); setStage("live");
    startCamera(facing);
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!blob) { setUrl(null); return; }
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);

  const compose = useCallback(async (src: CanvasImageSource, mirror: boolean) => {
    setBusy(true);
    try {
      const b = await renderPhotoCard(src, frame, brand, { mirror });
      setBlob(b); setStage("result");
    } catch { setNote("No se pudo generar la foto."); }
    finally { setBusy(false); }
  }, [frame, brand]);

  const shoot = useCallback(() => {
    if (stage !== "live") return;
    setStage("countdown");
    let n = 3; setCount(n); sfx.tick();
    const id = window.setInterval(() => {
      n -= 1;
      if (n > 0) { setCount(n); sfx.tick(); return; }
      window.clearInterval(id);
      sfx.shutter();
      setFlash(true); window.setTimeout(() => setFlash(false), 220);
      const v = videoRef.current;
      if (v) compose(v, facing === "user");
    }, 900);
  }, [stage, compose, facing]);

  const onFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    const img = new Image();
    img.onload = () => { compose(img, false); URL.revokeObjectURL(img.src); };
    img.src = URL.createObjectURL(f);
    e.target.value = "";
  }, [compose]);

  const retake = useCallback(() => { setBlob(null); setStage(streamRef.current ? "live" : "nocam"); sfx.tick(); }, []);
  const flip = useCallback(() => { const m = facing === "user" ? "environment" : "user"; setFacing(m); startCamera(m); sfx.tick(); }, [facing, startCamera]);

  const fileName = `mi-foto-wrapped-${frame}.png`;
  const file = useMemo(() => (blob ? new File([blob], fileName, { type: "image/png" }) : null), [blob, fileName]);

  const save = useCallback(() => {
    if (!blob) return;
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = fileName; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    sfx.pop();
    setNote("Foto guardada. En iPhone, mantén presionada la imagen para guardarla en Fotos.");
  }, [blob, fileName]);

  const share = useCallback(async () => {
    if (!file) return;
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: `${brand.marca} · ${brand.marcaSub}`, text: shareText }); return; }
      save();
    } catch { /* cancelado */ }
  }, [file, brand, shareText, save]);

  const close = useCallback(() => { stop(); onClose(); }, [stop, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div key="booth" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-[70] flex flex-col bg-card" style={{ fontFamily: "'Roboto', 'Segoe UI', system-ui, sans-serif" }}>
          {/* Cabecera */}
          <div className="flex items-center justify-between px-4 pt-3 pb-2" style={{ paddingTop: "calc(12px + env(safe-area-inset-top, 0px))" }}>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">Foto del Wrapped</p>
              <p className="text-[15px] font-bold text-foreground">{stage === "result" ? "¡Quedó así!" : "Elige tu marco y sonríe"}</p>
            </div>
            <Button type="button" variant="outline" size="icon" onClick={close} className="rounded-full" aria-label="Cerrar"><X className="w-4 h-4" /></Button>
          </div>

          {/* Marcos */}
          <div className="flex gap-2 px-4 pb-2">
            {PHOTO_FRAMES.map((f) => (
              <button key={f.id} type="button" onClick={() => { setFrame(f.id); sfx.tick(); }} className={cn("flex-1 flex items-center gap-2 rounded-2xl border px-3 py-2 text-left transition-colors", frame === f.id ? "border-primary bg-primary/10" : "border-border bg-card")}>
                <span className="w-7 h-7 rounded-full shrink-0 border border-border" style={{ background: `linear-gradient(160deg, ${f.swatch[0]}, ${f.swatch[1]})` }} />
                <span className={cn("text-[12px] font-bold leading-tight", frame === f.id ? "text-primary" : "text-foreground")}>{f.label}</span>
              </button>
            ))}
          </div>

          {/* Visor */}
          <div className="relative flex-1 min-h-0 mx-4 mb-3 rounded-[28px] overflow-hidden" style={{ background: `linear-gradient(160deg, ${F.bg[0]}, ${F.bg[1]})`, boxShadow: "0 24px 48px -24px rgba(46,45,130,.35), inset -8px -8px 18px rgba(122,82,209,.12), inset 8px 8px 18px rgba(255,255,255,1)" }}>
            {stage === "result" && url ? (
              <img src={url} alt="Tu foto del Wrapped" className="absolute inset-0 w-full h-full object-contain" />
            ) : (
              <>
                <div className="absolute inset-[26px] rounded-[22px] overflow-hidden bg-black/80 shadow-[0_0_0_10px_rgba(255,255,255,.9)]">
                  <video ref={videoRef} playsInline muted autoPlay className={cn("w-full h-full object-cover", facing === "user" && "scale-x-[-1]", stage === "nocam" && "hidden")} />
                  {stage === "nocam" && (
                    <div className="absolute inset-0 grid place-items-center p-6 text-center text-white/90 text-[14px]">
                      <div className="flex flex-col items-center gap-3">
                        <Camera className="w-8 h-8 opacity-70" />
                        <p>{note ?? "Sin cámara disponible."}</p>
                        <Button type="button" variant="secondary" onClick={() => fileRef.current?.click()} className="rounded-full"><ImagePlus className="w-4 h-4 mr-2" /> Subir una foto</Button>
                      </div>
                    </div>
                  )}
                </div>
                {/* íconos del marco en vista previa */}
                {F.icons.map((ic, i) => (
                  <motion.img key={ic.name + i} src={`${brand.iconBase}/${ic.name}.png`} alt="" aria-hidden className="absolute pointer-events-none drop-shadow-[0_12px_18px_rgba(46,45,130,.3)]"
                    style={{ left: `${(ic.x / 1080) * 100}%`, top: `${((ic.y - 330) / 1200) * 100}%`, width: `${(ic.size / 1080) * 100}%`, rotate: `${ic.rot ?? 0}deg` }}
                    animate={{ y: [0, -6, 0] }} transition={{ duration: 3.6 + i * 0.4, repeat: Infinity, ease: "easeInOut" }} />
                ))}
                <AnimatePresence>
                  {stage === "countdown" && (
                    <motion.div key={count} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 1.6, opacity: 0 }} transition={{ duration: 0.35 }} className="absolute inset-0 grid place-items-center pointer-events-none">
                      <span className="text-white font-black drop-shadow-[0_8px_30px_rgba(0,0,0,.5)]" style={{ fontSize: 140 }}>{count}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
                {flash && <div className="absolute inset-0 bg-white" />}
              </>
            )}
            {busy && <div className="absolute inset-0 grid place-items-center bg-card/60 text-[14px] font-medium text-foreground">Preparando tu foto…</div>}
          </div>

          {/* Acciones */}
          <div className="px-4 pb-4 flex flex-col gap-2" style={{ paddingBottom: "calc(16px + env(safe-area-inset-bottom, 0px))" }}>
            {stage === "result" ? (
              <>
                <div className="flex gap-2">
                  <Button type="button" onClick={share} className="rounded-full font-bold flex-1 h-12 wr-clay-btn"><Share2 className="w-4 h-4 mr-2" /> Compartir</Button>
                  <Button type="button" variant="outline" onClick={save} className="rounded-full font-bold flex-1 h-12"><Download className="w-4 h-4 mr-2" /> Guardar</Button>
                </div>
                <Button type="button" variant="ghost" onClick={retake} className="rounded-full"><RefreshCcw className="w-4 h-4 mr-2" /> Otra foto</Button>
              </>
            ) : (
              <div className="flex items-center justify-center gap-4">
                <Button type="button" variant="outline" size="icon" onClick={() => fileRef.current?.click()} className="rounded-full w-12 h-12" aria-label="Subir foto"><ImagePlus className="w-5 h-5" /></Button>
                <button type="button" onClick={shoot} disabled={stage !== "live"} className="w-[76px] h-[76px] rounded-full bg-primary text-primary-foreground grid place-items-center wr-clay-btn disabled:opacity-50 active:scale-95 transition-transform" aria-label="Tomar foto">
                  <Camera className="w-8 h-8" />
                </button>
                <Button type="button" variant="outline" size="icon" onClick={flip} disabled={stage === "nocam"} className="rounded-full w-12 h-12" aria-label="Cambiar cámara"><SwitchCamera className="w-5 h-5" /></Button>
              </div>
            )}
            <p className="text-[12px] text-muted-foreground text-center min-h-[16px]">{note ?? (stage === "result" ? "Formato historia, lista para Instagram, WhatsApp o Facebook." : "La foto se procesa en tu teléfono; no se sube a ningún servidor.")}</p>
          </div>
          <input ref={fileRef} type="file" accept="image/*" capture="user" className="hidden" onChange={onFile} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
