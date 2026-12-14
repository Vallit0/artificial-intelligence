import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, Facebook, Instagram, Link2, Loader2, MessageCircle, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { renderShareCard, type ShareCardBrand, type ShareCardSpec } from "@/lib/wrapped-share-card";

/**
 * Hoja inferior para compartir una pantalla del Wrapped.
 *
 * Genera una imagen en formato historia (1080×1920) y la ofrece de tres formas:
 *  1. Menú nativo del teléfono (Web Share API con archivo): ahí aparecen
 *     Instagram (historias), WhatsApp (estados) y Facebook. Es la vía principal.
 *  2. Enlaces directos de respaldo: WhatsApp (texto + link) y Facebook (link).
 *     Instagram no acepta contenido desde la web, así que en escritorio se
 *     descarga la imagen para subirla a mano.
 *  3. Descargar la imagen / copiar el enlace.
 */

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spec: ShareCardSpec | null;
  brand: ShareCardBrand;
  shareUrl: string;
  shareText: string;
  fileName?: string;
}

export default function ShareSheet({ open, onOpenChange, spec, brand, shareUrl, shareText, fileName = "wrapped-academia-excelencia.png" }: Props) {
  const [blob, setBlob] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const canShareFiles = useMemo(() => {
    if (typeof navigator === "undefined" || !navigator.share || !navigator.canShare) return false;
    try { return navigator.canShare({ files: [new File([new Blob()], "x.png", { type: "image/png" })] }); } catch { return false; }
  }, []);

  // Renderiza la tarjeta cada vez que se abre con una pantalla distinta.
  useEffect(() => {
    if (!open || !spec) return;
    let cancelled = false;
    setBusy(true); setNote(null); setBlob(null);
    renderShareCard(spec, brand)
      .then((b) => { if (!cancelled) setBlob(b); })
      .catch(() => { if (!cancelled) setNote("No se pudo generar la imagen en este navegador."); })
      .finally(() => { if (!cancelled) setBusy(false); });
    return () => { cancelled = true; };
  }, [open, spec, brand]);

  useEffect(() => {
    if (!blob) { setPreview(null); return; }
    const url = URL.createObjectURL(blob);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  const file = useMemo(() => (blob ? new File([blob], fileName, { type: "image/png" }) : null), [blob, fileName]);

  const download = useCallback(() => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, [blob, fileName]);

  const nativeShare = useCallback(async () => {
    if (!file) return;
    try {
      if (canShareFiles) { await navigator.share({ files: [file], title: brand.marca, text: `${shareText} ${shareUrl}` }); return; }
      if (navigator.share) { await navigator.share({ title: brand.marca, text: shareText, url: shareUrl }); return; }
      download();
      setNote("Tu navegador no permite compartir imágenes directamente: la descargamos para que la subas desde la app.");
    } catch { /* el usuario canceló */ }
  }, [file, canShareFiles, brand.marca, shareText, shareUrl, download]);

  const instagram = useCallback(async () => {
    if (canShareFiles && file) { await nativeShare(); return; }
    download();
    setNote("Instagram no recibe imágenes desde la web. Ya descargamos la historia: ábrela en Instagram y súbela como historia.");
  }, [canShareFiles, file, nativeShare, download]);

  const whatsapp = useCallback(() => {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`, "_blank", "noopener");
    setNote("Para el estado de WhatsApp usa «Compartir imagen» y elige WhatsApp → Mi estado.");
  }, [shareText, shareUrl]);

  const facebook = useCallback(() => {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`, "_blank", "noopener,width=640,height=560");
  }, [shareText, shareUrl]);

  const copy = useCallback(async () => {
    try { await navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { setNote(shareUrl); }
  }, [shareUrl]);

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-w-[520px] mx-auto" style={{ fontFamily: "'Roboto', 'Segoe UI', system-ui, sans-serif" }}>
        <DrawerHeader className="text-left pb-2">
          <DrawerTitle className="flex items-center gap-2"><Share2 className="w-4 h-4 text-primary" /> Compartir esta pantalla</DrawerTitle>
          <DrawerDescription>Formato historia, listo para Instagram, estados de WhatsApp y Facebook.</DrawerDescription>
        </DrawerHeader>

        <div className="px-4 pb-6 flex flex-col gap-4">
          <div className="flex gap-4 items-stretch">
            {/* Vista previa */}
            <div className="relative shrink-0 w-[120px] aspect-[9/16] rounded-xl overflow-hidden bg-muted border border-border shadow-sm">
              {preview ? (
                <img key={preview} src={preview} alt="Vista previa de la historia" className="w-full h-full object-cover animate-fade-in" />
              ) : (
                <div className="absolute inset-0 grid place-items-center text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin" /></div>
              )}
            </div>

            {/* Acciones principales */}
            <div className="flex-1 flex flex-col gap-2">
              <Button type="button" onClick={nativeShare} disabled={!file || busy} className="rounded-xl font-bold justify-start h-11">
                <Share2 className="w-4 h-4 mr-2" /> Compartir imagen
              </Button>
              <p className="text-[12px] text-muted-foreground -mt-1 px-1">
                {canShareFiles ? "Abre el menú del teléfono: elige Instagram, WhatsApp (Mi estado) o Facebook." : "En computadora se descarga la imagen; en el celular abre el menú nativo."}
              </p>
              <div className="grid grid-cols-3 gap-2 mt-1">
                <Social onClick={instagram} disabled={!file} label="Instagram" className="bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]"><Instagram className="w-5 h-5" /></Social>
                <Social onClick={whatsapp} label="WhatsApp" className="bg-[#25D366]"><MessageCircle className="w-5 h-5" /></Social>
                <Social onClick={facebook} label="Facebook" className="bg-[#1877F2]"><Facebook className="w-5 h-5" /></Social>
              </div>
            </div>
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
    <button type="button" onClick={onClick} disabled={disabled} className="group flex flex-col items-center gap-1.5 disabled:opacity-50" aria-label={label}>
      <span className={cn("grid place-items-center w-12 h-12 rounded-2xl text-white shadow-md transition-transform group-active:scale-95 group-hover:scale-105", className)}>{children}</span>
      <span className="text-[11px] font-medium text-foreground">{label}</span>
    </button>
  );
}
