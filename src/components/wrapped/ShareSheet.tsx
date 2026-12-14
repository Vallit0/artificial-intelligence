import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, Facebook, Instagram, Link2, Loader2, MessageCircle, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { renderShareCard, SHARE_FORMATS, SHARE_THEMES, type ShareCardBrand, type ShareCardSpec, type ShareFormat, type ShareThemeId } from "@/lib/wrapped-share-card";
import { sfx } from "@/lib/wrapped-sfx";

/**
 * Hoja inferior para compartir el Wrapped.
 *
 * - Se elige qué pantalla compartir (todas están disponibles, no sólo la actual),
 *   el estilo de la tarjeta (claro, oscuro, degradado, dorado) y el formato
 *   (historia 9:16 o publicación 1:1). La vista previa se regenera al cambiar.
 * - "Compartir imagen" usa el menú nativo del teléfono con el archivo adjunto
 *   (Web Share API): ahí se puede mandar directo a historias de Instagram,
 *   estados de WhatsApp o Facebook con la imagen ya puesta.
 * - Los botones de cada red abren la app correspondiente. Instagram y Facebook
 *   no aceptan una imagen desde la web, así que en Android la guardamos antes
 *   (queda en la galería) y en iPhone se recomienda "Compartir imagen".
 */

export interface ShareItem {
  label: string;
  spec: ShareCardSpec;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: ShareItem[];
  initialIndex: number;
  brand: ShareCardBrand;
  shareUrl: string;
  shareText: string;
}

const FONT = "'Roboto', 'Segoe UI', system-ui, sans-serif";
const IS_IOS = typeof navigator !== "undefined" && /iPhone|iPad|iPod/i.test(navigator.userAgent);
const IS_MOBILE = typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

/** Abre un deep link de app y, si no hay app que lo atienda, cae a la web. */
function openApp(deepLink: string, webUrl: string) {
  if (!IS_MOBILE) { window.open(webUrl, "_blank", "noopener"); return; }
  let left = false;
  const onHide = () => { left = true; };
  document.addEventListener("visibilitychange", onHide, { once: true });
  window.setTimeout(() => {
    document.removeEventListener("visibilitychange", onHide);
    if (!left && document.visibilityState === "visible") window.location.href = webUrl;
  }, 1400);
  window.location.href = deepLink;
}

export default function ShareSheet({ open, onOpenChange, items, initialIndex, brand, shareUrl, shareText }: Props) {
  const [index, setIndex] = useState(initialIndex);
  const [theme, setTheme] = useState<ShareThemeId>("claro");
  const [format, setFormat] = useState<ShareFormat>("historia");
  const [blob, setBlob] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Al abrir, parte de la pantalla actual.
  useEffect(() => { if (open) { setIndex(initialIndex); setNote(null); } }, [open, initialIndex]);

  const canShareFiles = useMemo(() => {
    if (typeof navigator === "undefined" || !navigator.share || !navigator.canShare) return false;
    try { return navigator.canShare({ files: [new File([new Blob()], "x.png", { type: "image/png" })] }); } catch { return false; }
  }, []);

  const item = items[Math.max(0, Math.min(items.length - 1, index))];
  const fileName = `wrapped-academia-excelencia-${format}-${index + 1}.png`;

  // Regenera la tarjeta cuando cambia pantalla, estilo o formato.
  useEffect(() => {
    if (!open || !item) return;
    let cancelled = false;
    setBusy(true); setBlob(null);
    renderShareCard(item.spec, brand, { theme, format })
      .then((b) => { if (!cancelled) setBlob(b); })
      .catch(() => { if (!cancelled) setNote("No se pudo generar la imagen en este navegador."); })
      .finally(() => { if (!cancelled) setBusy(false); });
    return () => { cancelled = true; };
  }, [open, item, brand, theme, format]);

  useEffect(() => {
    if (!blob) { setPreview(null); return; }
    const url = URL.createObjectURL(blob);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  const file = useMemo(() => (blob ? new File([blob], fileName, { type: "image/png" }) : null), [blob, fileName]);
  const fullText = `${shareText} ${shareUrl}`;

  const download = useCallback(() => {
    if (!blob) return false;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return true;
  }, [blob, fileName]);

  const nativeShare = useCallback(async () => {
    if (!file) return;
    try {
      if (canShareFiles) { await navigator.share({ files: [file], title: `${brand.marca} · ${brand.marcaSub}`, text: fullText }); return; }
      if (navigator.share) { await navigator.share({ title: `${brand.marca} · ${brand.marcaSub}`, text: shareText, url: shareUrl }); return; }
      download();
      setNote("Este navegador no comparte imágenes directamente: la descargamos para que la subas desde la app.");
    } catch { /* el usuario canceló */ }
  }, [file, canShareFiles, brand, fullText, shareText, shareUrl, download]);

  const instagram = useCallback(() => {
    if (!IS_MOBILE) {
      download();
      setNote("Instagram no recibe imágenes desde la computadora. Ya descargamos la tarjeta: súbela desde la app o desde instagram.com.");
      window.open("https://www.instagram.com/", "_blank", "noopener");
      return;
    }
    if (!IS_IOS) download(); // en Android queda en la galería y se puede elegir en la historia
    setNote(IS_IOS
      ? "Se abre Instagram. Para llevar la imagen ya puesta usa «Compartir imagen» → Instagram."
      : "Se abre Instagram. La tarjeta ya quedó guardada en tu galería: elígela para tu historia.");
    openApp("instagram://story-camera", "https://www.instagram.com/");
  }, [download]);

  const whatsapp = useCallback(() => {
    setNote("Para publicarla como estado usa «Compartir imagen» → WhatsApp → Mi estado.");
    openApp(`whatsapp://send?text=${encodeURIComponent(fullText)}`, `https://wa.me/?text=${encodeURIComponent(fullText)}`);
  }, [fullText]);

  const facebook = useCallback(() => {
    const web = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`;
    if (!IS_MOBILE) { window.open(web, "_blank", "noopener,width=640,height=560"); return; }
    if (!IS_IOS) download();
    setNote("Se abre Facebook con el enlace. Para subir la imagen a tu historia usa «Compartir imagen» → Facebook.");
    openApp(`fb://facewebmodal/f?href=${encodeURIComponent(web)}`, web);
  }, [shareUrl, shareText, download]);

  const copy = useCallback(async () => {
    try { await navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { setNote(shareUrl); }
  }, [shareUrl]);

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-w-[520px] mx-auto max-h-[92vh]" style={{ fontFamily: FONT }}>
        <DrawerHeader className="text-left pb-1">
          <DrawerTitle className="flex items-center gap-2"><Share2 className="w-4 h-4 text-primary" /> Compartir</DrawerTitle>
          <DrawerDescription>Elige la pantalla, el estilo y el formato. Luego mándala a tus redes.</DrawerDescription>
        </DrawerHeader>

        <div className="px-4 pb-5 flex flex-col gap-3 overflow-y-auto">
          {/* Pantalla */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {items.map((it, i) => (
              <button key={i} type="button" onClick={() => { sfx.tick(); setIndex(i); }} className={cn("shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors", i === index ? "bg-primary text-primary-foreground border-primary" : "bg-card text-foreground border-border hover:border-primary/40")}>
                {i + 1}. {it.label}
              </button>
            ))}
          </div>

          <div className="flex gap-4 items-start">
            {/* Vista previa */}
            <div className={cn("relative shrink-0 rounded-xl overflow-hidden bg-muted border border-border shadow-sm transition-all", format === "historia" ? "w-[124px] aspect-[9/16]" : "w-[150px] aspect-square")}>
              {preview && <img key={preview} src={preview} alt="Vista previa" className="w-full h-full object-cover animate-fade-in" />}
              {(busy || !preview) && <div className="absolute inset-0 grid place-items-center text-muted-foreground bg-muted/60"><Loader2 className="w-5 h-5 animate-spin" /></div>}
            </div>

            <div className="flex-1 flex flex-col gap-3 min-w-0">
              {/* Estilo */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground mb-1.5">Estilo</p>
                <div className="flex gap-2">
                  {SHARE_THEMES.map((t) => (
                    <button key={t.id} type="button" onClick={() => { sfx.tick(); setTheme(t.id); }} className="flex flex-col items-center gap-1" aria-label={t.label} aria-pressed={theme === t.id}>
                      <span className={cn("w-9 h-9 rounded-full border-2 transition-transform", theme === t.id ? "border-primary scale-110 shadow-md" : "border-border")} style={{ background: `linear-gradient(160deg, ${t.swatch[0]}, ${t.swatch[1]})` }} />
                      <span className={cn("text-[10px]", theme === t.id ? "text-primary font-bold" : "text-muted-foreground")}>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              {/* Formato */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground mb-1.5">Formato</p>
                <div className="inline-flex rounded-full border border-border p-0.5 bg-muted/60">
                  {SHARE_FORMATS.map((f) => (
                    <button key={f.id} type="button" onClick={() => { sfx.tick(); setFormat(f.id); }} title={f.hint} className={cn("rounded-full px-3 py-1 text-[12px] font-medium transition-colors", format === f.id ? "bg-card text-primary shadow-sm" : "text-muted-foreground")}>{f.label}</button>
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">{SHARE_FORMATS.find((f) => f.id === format)?.hint}</p>
              </div>
            </div>
          </div>

          {/* Enviar */}
          <Button type="button" onClick={nativeShare} disabled={!file || busy} className="rounded-xl font-bold h-11 w-full">
            <Share2 className="w-4 h-4 mr-2" /> Compartir imagen {canShareFiles ? "(Instagram, WhatsApp, Facebook…)" : ""}
          </Button>
          <div className="grid grid-cols-3 gap-2">
            <Social onClick={instagram} disabled={!file} label="Abrir Instagram" className="bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]"><Instagram className="w-5 h-5" /></Social>
            <Social onClick={whatsapp} label="Abrir WhatsApp" className="bg-[#25D366]"><MessageCircle className="w-5 h-5" /></Social>
            <Social onClick={facebook} label="Abrir Facebook" className="bg-[#1877F2]"><Facebook className="w-5 h-5" /></Social>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={download} disabled={!blob} className="rounded-xl flex-1">
              <Download className="w-4 h-4 mr-2" /> Descargar
            </Button>
            <Button type="button" variant="outline" onClick={copy} className="rounded-xl flex-1">
              {copied ? <Check className="w-4 h-4 mr-2 text-lime" /> : <Copy className="w-4 h-4 mr-2" />} {copied ? "Copiado" : "Copiar enlace"}
            </Button>
          </div>
          <p className="text-[12px] text-muted-foreground flex items-start gap-1.5 min-h-[18px]">
            {note ? <><Link2 className="w-3.5 h-3.5 mt-0.5 shrink-0" /> <span>{note}</span></> : <span className="truncate">{shareUrl}</span>}
          </p>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function Social({ children, label, className, onClick, disabled }: React.PropsWithChildren<{ label: string; className?: string; onClick: () => void; disabled?: boolean }>) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="group flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-2 py-2 disabled:opacity-50 hover:border-primary/40 transition-colors" aria-label={label}>
      <span className={cn("grid place-items-center w-8 h-8 rounded-lg text-white shadow-sm transition-transform group-active:scale-95", className)}>{children}</span>
      <span className="text-[12px] font-medium text-foreground leading-tight">{label.replace("Abrir ", "")}</span>
    </button>
  );
}
