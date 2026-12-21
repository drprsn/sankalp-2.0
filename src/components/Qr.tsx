import qrcode from 'qrcode-generator';
import { useMemo } from 'react';

/** QR code drawn in the browser (no outside service). Used for the UPI payment with the exact amount and on certificates. */
export function qrDataUrl(text: string, cell = 6, margin = 4) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createDataURL(cell, margin);
}

/**
 * Sharp, easy-to-scan QR: whole pixels per module (never scaled to an odd size, so no blurred or uneven squares) and a
 * white quiet zone of 4 modules around it, as scanners expect. `size` is the smallest width wanted on screen.
 */
export function qrSharp(text: string, size: number) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount() + 8; // modules + quiet zone (4 on each side)
  const cell = Math.max(3, Math.ceil(size / n));
  return { src: q.createDataURL(cell, cell * 4), px: n * cell };
}

export function Qr({ text, size = 220, label }: { text: string; size?: number; label: string }) {
  const q = useMemo(() => (text ? qrSharp(text, size) : null), [text, size]);
  if (!q) return null;
  return <img src={q.src} width={q.px} height={q.px} alt={label} style={{ imageRendering: 'pixelated', background: '#fff', maxWidth: '100%', height: 'auto' }} />;
}
