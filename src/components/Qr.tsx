import qrcode from 'qrcode-generator';
import { useMemo } from 'react';

/** QR code drawn in the browser (no outside service). Used for the UPI payment with the exact amount and on certificates. */
export function qrDataUrl(text: string, cell = 6, margin = 4) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createDataURL(cell, margin);
}

export function Qr({ text, size = 220, label }: { text: string; size?: number; label: string }) {
  const src = useMemo(() => (text ? qrDataUrl(text, 8, 4) : ''), [text]);
  if (!src) return null;
  return <img src={src} width={size} height={size} alt={label} style={{ imageRendering: 'pixelated', background: '#fff' }} />;
}
