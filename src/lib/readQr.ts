import jsQR from 'jsqr';

/** Reads the text inside a QR code image (a data: URL or a File), in the browser. Returns null if no QR code is found.
 *  Tries the full image and a few sizes, because phone screenshots are large and the QR is often a small part of them. */
export async function readQr(src: string | File): Promise<string | null> {
  const url = typeof src === 'string' ? src : URL.createObjectURL(src);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    for (const max of [1600, 1000, 2400, 700]) {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true }); if (!g) return null;
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h);
      const r = jsQR(d.data, w, h, { inversionAttempts: 'attemptBoth' });
      if (r?.data) return r.data;
    }
    return null;
  } catch { return null; } finally { if (typeof src !== 'string') URL.revokeObjectURL(url); }
}
/** Name of the payee written in a UPI QR (pn=…), for a quick check in the admin panel. */
export const upiName = (t: string) => { try { return decodeURIComponent((t.match(/[?&]pn=([^&]*)/) || [])[1] || '').replace(/\+/g, ' '); } catch { return ''; } };
export const upiId = (t: string) => { try { return decodeURIComponent((t.match(/[?&]pa=([^&]*)/) || [])[1] || ''); } catch { return ''; } };
