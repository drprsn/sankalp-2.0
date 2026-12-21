/**
 * Certificates are drawn on a canvas in the admin's browser: what the admin sees in the preview is exactly what is
 * saved as PDF and emailed. Six designs; each uses the same parts (logos, title, name, text, optional photo, the
 * Principal's and the Director's signatures, certificate ID and a QR code that opens the online check page).
 */
import { qrDataUrl } from '../components/Qr';

export type Signer = { key: string; name: string; title: string; image: string };
export type CertInput = {
  design: string; title: string; text: string; name: string; certId: string; verifyUrl: string; date: string;
  photo?: HTMLImageElement | null; signers: { name: string; title: string; img: HTMLImageElement | null }[];
  logos: { sankalp: HTMLImageElement | null; mvgr: HTMLImageElement | null; hr: HTMLImageElement | null; iic: HTMLImageElement | null };
};
export const DESIGNS: { id: string; label: string; note: string }[] = [
  { id: 'classic', label: 'Classic', note: 'Cream paper, navy and gold double border, serif' },
  { id: 'royal', label: 'Royal navy', note: 'Deep navy with gold frame — for finalists' },
  { id: 'gold', label: 'Gold seal', note: 'White with gold corners and a seal — for winners' },
  { id: 'modern', label: 'Modern band', note: 'Navy side band with photo — for organisers and faculty' },
  { id: 'tech', label: 'Hackathon tech', note: 'Dark grid with SANKALP yellow and cyan' },
  { id: 'minimal', label: 'Minimal', note: 'Clean white, thin lines, big name' },
];
export const W = 2000, H = 1414; // A4 landscape, ≈170 dpi

// Fonts are bundled with the site (no Google Fonts needed), so every certificate looks the same on every computer.
import serif700 from '@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff2?url';
import serif500i from '@fontsource/playfair-display/files/playfair-display-latin-500-italic.woff2?url';
import script400 from '@fontsource/great-vibes/files/great-vibes-latin-400-normal.woff2?url';
import sans400 from '@fontsource/inter/files/inter-latin-400-normal.woff2?url';
import sans500 from '@fontsource/inter/files/inter-latin-500-normal.woff2?url';
import sans600 from '@fontsource/inter/files/inter-latin-600-normal.woff2?url';
import disp700 from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2?url';
export const SERIF = '"CertSerif", Georgia, serif';
export const SANS = '"CertSans", Arial, sans-serif';
export const SCRIPT = '"CertScript", "CertSerif", Georgia, serif';
export const DISPLAY = '"CertDisplay", "CertSans", Arial, sans-serif';
let fontsReady: Promise<void> | null = null;
/** Loads the certificate fonts once before drawing. */
export function loadFonts() {
  if (fontsReady) return fontsReady;
  const faces: [string, string, FontFaceDescriptors][] = [
    ['CertSerif', serif700, { weight: '700' }], ['CertSerif', serif500i, { weight: '500', style: 'italic' }], ['CertScript', script400, {}],
    ['CertSans', sans400, { weight: '400' }], ['CertSans', sans500, { weight: '500' }], ['CertSans', sans600, { weight: '600' }], ['CertDisplay', disp700, { weight: '700' }],
  ];
  fontsReady = Promise.all(faces.map(([fam, url, d]) => new FontFace(fam, `url(${url})`, d).load().then((f) => { document.fonts.add(f); }).catch(() => null))).then(() => undefined);
  return fontsReady;
}
const imgCache = new Map<string, Promise<HTMLImageElement | null>>();
export function loadImg(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  if (!imgCache.has(src)) imgCache.set(src, new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }));
  return imgCache.get(src)!;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const out: string[] = [];
  text.split('\n').forEach((para) => {
    let line = '';
    para.split(/\s+/).filter(Boolean).forEach((w) => { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; });
    out.push(line);
  });
  return out;
}
/** Paragraph centred (or left) at x, starting at y; shrinks the font until it fits maxH. Returns the bottom y. */
function para(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, maxH: number, size: number, font: string, color: string, align: CanvasTextAlign = 'center') {
  let s = size; let lines: string[] = [];
  for (; s > 18; s -= 2) { ctx.font = `${s}px ${font}`; lines = wrap(ctx, text, maxW); if (lines.length * s * 1.5 <= maxH) break; }
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * s * 1.5));
  return y + lines.length * s * 1.5;
}
function fit(ctx: CanvasRenderingContext2D, text: string, maxW: number, size: number, font: string) { let s = size; do { ctx.font = font.replace('{s}', String(s)); s -= 2; } while (ctx.measureText(text).width > maxW && s > 20); return s + 2; }
function contain(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, x: number, y: number, w: number, h: number) {
  if (!img) return; const r = Math.min(w / img.width, h / img.height); const iw = img.width * r, ih = img.height * r;
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
}
function roundPhoto(ctx: CanvasRenderingContext2D, img: HTMLImageElement, cx: number, cy: number, r: number, ring: string) {
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
  const s = Math.max((2 * r) / img.width, (2 * r) / img.height); ctx.drawImage(img, cx - (img.width * s) / 2, cy - (img.height * s) / 2, img.width * s, img.height * s);
  ctx.restore(); ctx.lineWidth = 8; ctx.strokeStyle = ring; ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); ctx.stroke();
}
async function qrImg(url: string) { return loadImg(qrDataUrl(url, 6, 2)); }

/** Signatures (Principal and Director) side by side, centred around cx. */
function signatures(ctx: CanvasRenderingContext2D, c: CertInput, cx: number, y: number, gap: number, ink: string, sub: string) {
  const list = c.signers.filter((s) => s.name || s.img);
  const n = list.length || 2; const xs = list.length === 1 ? [cx] : Array.from({ length: n }, (_, i) => cx - gap / 2 + (gap / (n - 1)) * i);
  (list.length ? list : [{ name: '', title: 'Principal', img: null }, { name: '', title: 'Director', img: null }]).forEach((s, i) => {
    const x = xs[i];
    if (s.img) contain(ctx, s.img, x - 170, y - 120, 340, 110);
    ctx.strokeStyle = ink; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 190, y); ctx.lineTo(x + 190, y); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = ink; ctx.font = `600 30px ${SANS}`; ctx.fillText(s.name || ' ', x, y + 14);
    ctx.fillStyle = sub; ctx.font = `400 25px ${SANS}`; ctx.fillText(s.title || '', x, y + 52);
  });
}
function idBlock(ctx: CanvasRenderingContext2D, c: CertInput, qr: HTMLImageElement | null, x: number, y: number, ink: string, sub: string, align: 'left' | 'right' = 'left') {
  const q = 140; const qx = align === 'left' ? x : x - q;
  if (qr) { ctx.fillStyle = '#fff'; ctx.fillRect(qx - 8, y - 8, q + 16, q + 16); ctx.drawImage(qr, qx, y, q, q); }
  ctx.textAlign = align; ctx.textBaseline = 'top'; const tx = align === 'left' ? x + q + 22 : x - q - 22;
  ctx.fillStyle = ink; ctx.font = `600 24px ${SANS}`; ctx.fillText('Certificate ID: ' + c.certId, tx, y + 22);
  ctx.fillStyle = sub; ctx.font = `400 21px ${SANS}`; ctx.fillText('Issued: ' + c.date, tx, y + 58); ctx.fillText('Check online: scan the QR code', tx, y + 90);
}
function collab(ctx: CanvasRenderingContext2D, c: CertInput, y: number, color: string) {
  ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.font = `500 22px ${SANS}`;
  ctx.textAlign = 'right'; ctx.fillText('In collaboration with', W / 2 - 250, y); contain(ctx, c.logos.hr, W / 2 - 238, y - 28, 170, 56);
  ctx.textAlign = 'left'; ctx.fillText('In association with', W / 2 - 30, y); contain(ctx, c.logos.iic, W / 2 + 180, y - 30, 110, 60);
}
const COLLEGE = 'MVGR College of Engineering (Autonomous), Vizianagaram';
const EVENT_LINE = 'SANKALP 2.0 · 24-Hour Innovation Hackathon · 8–9 January 2027';

export async function drawCert(canvas: HTMLCanvasElement, c: CertInput) {
  await loadFonts();
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!; ctx.clearRect(0, 0, W, H);
  const qr = await qrImg(c.verifyUrl);
  const d = c.design;
  if (d === 'royal' || d === 'tech') {
    // ------------------------------------------------ dark designs
    const royal = d === 'royal';
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, royal ? '#0B1D3A' : '#0B0F17'); g.addColorStop(1, royal ? '#13284F' : '#111827'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (!royal) { ctx.strokeStyle = 'rgba(34,211,238,0.08)'; ctx.lineWidth = 1; for (let x = 0; x < W; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); } }
    const acc = royal ? '#D4AF37' : '#FACC15'; const acc2 = royal ? '#F5E6B3' : '#22D3EE';
    ctx.strokeStyle = acc; ctx.lineWidth = 10; ctx.strokeRect(50, 50, W - 100, H - 100); ctx.lineWidth = 2.5; ctx.strokeStyle = acc2; ctx.strokeRect(78, 78, W - 156, H - 156);
    if (!royal) { ctx.fillStyle = acc; [[50, 50], [W - 110, 50], [50, H - 110], [W - 110, H - 110]].forEach(([x, y]) => ctx.fillRect(x, y, 60, 60)); }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(130, 120, 300, 150, 18); ctx.fill(); ctx.beginPath(); ctx.roundRect(W - 430, 120, 300, 150, 18); ctx.fill();
    contain(ctx, c.logos.mvgr, 145, 130, 270, 130); contain(ctx, c.logos.sankalp, W - 415, 130, 270, 130);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = acc2; ctx.font = `600 28px ${SANS}`; ctx.fillText(COLLEGE.toUpperCase(), W / 2, 150);
    ctx.fillStyle = '#E5E7EB'; ctx.font = `500 26px ${SANS}`; ctx.fillText(EVENT_LINE, W / 2, 198);
    const ts = fit(ctx, c.title.toUpperCase(), 1150, 74, royal ? `700 {s}px ${SERIF}` : `700 {s}px ${DISPLAY}`); ctx.fillStyle = acc; ctx.fillText(c.title.toUpperCase(), W / 2, 300 + (74 - ts) / 2);
    ctx.fillStyle = '#CBD5E1'; ctx.font = `italic 500 36px ${SERIF}`; ctx.fillText('is proudly presented to', W / 2, 425);
    let nameX = W / 2;
    if (c.photo) { roundPhoto(ctx, c.photo, 330, 650, 150, acc); nameX = W / 2 + 80; }
    const ns = fit(ctx, c.name, c.photo ? 1200 : 1500, 104, royal ? `{s}px ${SCRIPT}` : `700 {s}px ${DISPLAY}`); ctx.fillStyle = '#fff'; ctx.fillText(c.name, nameX, 495 + (104 - ns) / 2);
    ctx.strokeStyle = acc; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(nameX - 420, 635); ctx.lineTo(nameX + 420, 635); ctx.stroke();
    para(ctx, c.text, nameX, 680, c.photo ? 1240 : 1480, 300, 41, SANS, '#E2E8F0');
    signatures(ctx, c, W / 2 + 230, 1120, 680, '#F8FAFC', acc2);
    idBlock(ctx, c, qr, 150, 1060, '#F8FAFC', '#94A3B8');
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(W / 2 - 400, H - 160, 800, 76, 16); ctx.fill(); collab(ctx, c, H - 122, '#334155');
  } else if (d === 'modern') {
    // ------------------------------------------------ side band with photo
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#0B1D3A'; ctx.fillRect(0, 0, 560, H); ctx.fillStyle = '#FACC15'; ctx.fillRect(560, 0, 18, H);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(80, 90, 400, 170, 20); ctx.fill(); contain(ctx, c.logos.sankalp, 100, 100, 360, 150);
    if (c.photo) roundPhoto(ctx, c.photo, 280, 560, 190, '#FACC15');
    else { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.arc(280, 560, 190, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#FACC15'; ctx.font = `700 120px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText((c.name.match(/\b\w/g) ?? []).slice(0, 2).join(''), 280, 560); }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(80, 830, 400, 150, 20); ctx.fill(); contain(ctx, c.logos.mvgr, 100, 840, 360, 130);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = '#CBD5E1'; ctx.font = `500 22px ${SANS}`; ctx.fillText('8–9 January 2027', 280, 1010);
    if (qr) { ctx.fillStyle = '#fff'; ctx.fillRect(195, 1110, 170, 170); ctx.drawImage(qr, 210, 1125, 140, 140); }
    ctx.fillStyle = '#E2E8F0'; ctx.font = `600 20px ${SANS}`; ctx.fillText(c.certId, 280, 1292); ctx.font = `400 18px ${SANS}`; ctx.fillText('Scan to check · ' + c.date, 280, 1322);
    const L = 680, R = W - 120, cx = (L + R) / 2;
    ctx.textAlign = 'left'; ctx.fillStyle = '#0369A1'; ctx.font = `600 28px ${SANS}`; ctx.fillText(COLLEGE.toUpperCase(), L, 120);
    ctx.fillStyle = '#475569'; ctx.font = `500 26px ${SANS}`; ctx.fillText(EVENT_LINE, L, 165);
    const ts = fit(ctx, c.title, R - L, 84, `700 {s}px ${DISPLAY}`); ctx.fillStyle = '#0B1D3A'; ctx.fillText(c.title, L, 250 + (84 - ts) / 2);
    ctx.fillStyle = '#FACC15'; ctx.fillRect(L, 360, 180, 10);
    ctx.fillStyle = '#64748B'; ctx.font = `italic 500 32px ${SERIF}`; ctx.fillText('This certificate is presented to', L, 410);
    fit(ctx, c.name, R - L, 96, `700 {s}px ${SERIF}`); ctx.fillStyle = '#0B1D3A'; ctx.fillText(c.name, L, 470);
    para(ctx, c.text, L, 620, R - L, 380, 40, SANS, '#1E293B', 'left');
    signatures(ctx, c, cx, 1130, 760, '#0B1D3A', '#475569');
    collab(ctx, c, H - 90, '#475569');
  } else {
    // ------------------------------------------------ light designs: classic, gold, minimal
    const classic = d === 'classic', gold = d === 'gold';
    ctx.fillStyle = classic ? '#FBF7EC' : '#FFFFFF'; ctx.fillRect(0, 0, W, H);
    if (classic) { ctx.strokeStyle = '#0B1D3A'; ctx.lineWidth = 16; ctx.strokeRect(45, 45, W - 90, H - 90); ctx.strokeStyle = '#C9A227'; ctx.lineWidth = 5; ctx.strokeRect(80, 80, W - 160, H - 160); ctx.lineWidth = 1.5; ctx.strokeRect(95, 95, W - 190, H - 190); }
    if (gold) {
      const gg = (x0: number, y0: number, x1: number, y1: number) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#8C6A1C'); g.addColorStop(0.5, '#F2D27A'); g.addColorStop(1, '#A8801F'); return g; };
      ctx.fillStyle = gg(0, 0, 500, 500); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(520, 0); ctx.lineTo(0, 520); ctx.fill();
      ctx.fillStyle = gg(W, H, W - 500, H - 500); ctx.beginPath(); ctx.moveTo(W, H); ctx.lineTo(W - 520, H); ctx.lineTo(W, H - 520); ctx.fill();
      ctx.fillStyle = '#0B1D3A'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(380, 0); ctx.lineTo(0, 380); ctx.fill(); ctx.beginPath(); ctx.moveTo(W, H); ctx.lineTo(W - 380, H); ctx.lineTo(W, H - 380); ctx.fill();
      ctx.strokeStyle = '#C9A227'; ctx.lineWidth = 4; ctx.strokeRect(70, 70, W - 140, H - 140);
      // seal
      const sx = W - 250, sy = 250; ctx.fillStyle = gg(sx - 110, sy - 110, sx + 110, sy + 110); ctx.beginPath(); for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; const r = i % 2 ? 108 : 124; ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0B1D3A'; ctx.beginPath(); ctx.arc(sx, sy, 86, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#F2D27A'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 34px ${SERIF}`; ctx.fillText('SANKALP', sx, sy - 18); ctx.font = `600 26px ${SANS}`; ctx.fillText('2.0 · 2027', sx, sy + 22);
    }
    if (d === 'minimal') { ctx.strokeStyle = '#0B1D3A'; ctx.lineWidth = 3; ctx.strokeRect(70, 70, W - 140, H - 140); ctx.fillStyle = '#FACC15'; ctx.fillRect(70, 70, W - 140, 14); }
    const top = gold ? 105 : 140;
    if (!gold) { contain(ctx, c.logos.mvgr, 170, top, 260, 140); contain(ctx, c.logos.sankalp, W - 430, top, 260, 140); } else { contain(ctx, c.logos.mvgr, W / 2 - 300, top, 260, 150); contain(ctx, c.logos.sankalp, W / 2 + 40, top, 260, 150); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; const ink = '#0B1D3A';
    ctx.fillStyle = gold ? '#8C6A1C' : '#0369A1'; ctx.font = `600 27px ${SANS}`; ctx.fillText(COLLEGE.toUpperCase(), W / 2, gold ? 282 : 175);
    ctx.fillStyle = '#475569'; ctx.font = `500 26px ${SANS}`; ctx.fillText(EVENT_LINE, W / 2, gold ? 322 : 220);
    const ty = gold ? 395 : 330; const ts = fit(ctx, c.title.toUpperCase(), 1250, 78, `700 {s}px ${SERIF}`); ctx.fillStyle = gold ? '#8C6A1C' : ink; ctx.fillText(c.title.toUpperCase(), W / 2, ty + (78 - ts) / 2);
    ctx.fillStyle = '#64748B'; ctx.font = `italic 500 36px ${SERIF}`; ctx.fillText('This certificate is proudly presented to', W / 2, ty + 112);
    let nameX = W / 2;
    if (c.photo) { roundPhoto(ctx, c.photo, 330, ty + 360, 150, gold ? '#C9A227' : '#0B1D3A'); nameX = W / 2 + 80; }
    const ns = fit(ctx, c.name, c.photo ? 1150 : 1500, d === 'minimal' ? 96 : 110, d === 'minimal' ? `700 {s}px ${DISPLAY}` : `{s}px ${SCRIPT}`); ctx.fillStyle = ink; ctx.fillText(c.name, nameX, ty + 165 + (110 - ns) / 2);
    ctx.strokeStyle = gold ? '#C9A227' : '#0B1D3A'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(nameX - 420, ty + 300); ctx.lineTo(nameX + 420, ty + 300); ctx.stroke();
    para(ctx, c.text, nameX, ty + 335, c.photo ? 1220 : 1480, gold ? 300 : 340, 41, SANS, '#1E293B');
    signatures(ctx, c, W / 2 + 230, 1135, 680, ink, '#475569');
    idBlock(ctx, c, qr, 150, 1070, ink, '#64748B');
    collab(ctx, c, H - 125, '#475569');
  }
  return canvas;
}

/** A one-page PDF (A4 landscape) holding the certificate as a JPEG, with a clickable link to the online check page. */
export function jpegToPdf(jpeg: Uint8Array, wPx: number, hPx: number, url: string, title: string) {
  const enc = new TextEncoder(); const parts: Uint8Array[] = []; const offs: number[] = []; let len = 0;
  const push = (x: string | Uint8Array) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n: number, body: string | (() => void)) => { offs[n] = len; push(`${n} 0 obj\n`); if (typeof body === 'string') push(body); else body(); push('\nendobj\n'); };
  const esc = (s: string) => s.replace(/[\\()]/g, (m) => '\\' + m).replace(/[^\x20-\x7e]/g, '');
  const PW = 842, PH = 595; const content = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R /Annots [6 0 R] >>`);
  obj(4, () => { push(`<< /Type /XObject /Subtype /Image /Width ${wPx} /Height ${hPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`); push(jpeg); push('\nendstream'); });
  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  obj(6, `<< /Type /Annot /Subtype /Link /Rect [0 0 ${PW} ${Math.round(PH * 0.22)}] /Border [0 0 0] /A << /S /URI /URI (${esc(url)}) >> >>`);
  obj(7, `<< /Title (${esc(title)}) /Creator (SANKALP 2.0) >>`);
  const xref = len;
  push(`xref\n0 8\n0000000000 65535 f \n${offs.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 8 /Root 1 0 R /Info 7 0 R >>\nstartxref\n${xref}\n%%EOF`);
  const out = new Uint8Array(len); let p = 0; parts.forEach((b) => { out.set(b, p); p += b.length; });
  return out;
}
export async function canvasToPdfBase64(canvas: HTMLCanvasElement, url: string, title: string) {
  const blob: Blob = await new Promise((r) => canvas.toBlob((b) => r(b!), 'image/jpeg', 0.9));
  const pdf = jpegToPdf(new Uint8Array(await blob.arrayBuffer()), canvas.width, canvas.height, url, title);
  let s = ''; for (let i = 0; i < pdf.length; i += 0x8000) s += String.fromCharCode(...pdf.subarray(i, i + 0x8000));
  return btoa(s);
}
