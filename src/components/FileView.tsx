import { Download, Loader2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

/** A file sent by the backend as base64 (PPT shown as PDF, ID card, screenshot, consent form). No Google Drive link
 *  or permission is involved: the file comes through the backend after the login is checked. */
export type FileData = { name: string; data: string; mime?: string };

const toBytes = (b64: string) => { const s = atob(b64); const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };

/** Every page of a PDF drawn on canvases (works on phones too, where PDFs do not show inside a page). */
export function PdfPages({ data }: { data: string }) {
  const box = useRef<HTMLDivElement>(null); const [err, setErr] = useState(''); const [pages, setPages] = useState(0);
  useEffect(() => {
    let stop = false;
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
        pdfjs.GlobalWorkerOptions.workerSrc = worker;
        const doc = await pdfjs.getDocument({ data: toBytes(data) }).promise;
        if (stop || !box.current) return;
        box.current.innerHTML = ''; setPages(doc.numPages);
        const width = Math.min(box.current.clientWidth || 900, 1400);
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i); if (stop) return;
          const v1 = page.getViewport({ scale: 1 }); const ratio = window.devicePixelRatio || 1;
          const vp = page.getViewport({ scale: (width / v1.width) * ratio });
          const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
          c.style.width = '100%'; c.style.height = 'auto'; c.className = 'mb-3 rounded-lg border border-black/20 bg-snow shadow-sm';
          c.setAttribute('aria-label', `Page ${i}`);
          box.current?.appendChild(c);
          await page.render({ canvasContext: c.getContext('2d')!, viewport: vp }).promise;
        }
      } catch (e) { if (!stop) setErr(e instanceof Error ? e.message : 'Could not show the PDF.'); }
    })();
    return () => { stop = true; };
  }, [data]);
  return (
    <div>
      {pages > 0 && <p className="mb-2 text-xs text-slate-500">{pages} page{pages === 1 ? '' : 's'}</p>}
      {err && <p className="text-sm text-red-500">{err}</p>}
      <div ref={box}><p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={14} className="animate-spin" /> Drawing pages…</p></div>
    </div>
  );
}

/** Shows an image or a PDF. */
export function FileBody({ f }: { f: FileData }) {
  const mime = f.mime || (/\.pdf$/i.test(f.name) ? 'application/pdf' : 'image/jpeg');
  if (mime === 'application/pdf') return <PdfPages data={f.data} />;
  return <img src={`data:${mime};base64,${f.data}`} alt={f.name} className="mx-auto max-h-[75vh] w-auto rounded-lg border border-black/20 bg-snow" />;
}

export function downloadFile(f: FileData) {
  const mime = f.mime || (/\.pdf$/i.test(f.name) ? 'application/pdf' : 'application/octet-stream');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([toBytes(f.data)], { type: mime })), download: f.name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/** Full-screen viewer. `load` fetches the file from the backend when the viewer opens. */
export function FileModal({ title, load, onClose, children }: { title: string; load: () => Promise<FileData | null>; onClose: () => void; children?: React.ReactNode }) {
  const [f, setF] = useState<FileData | null>(null); const [busy, setBusy] = useState(true); const [err, setErr] = useState('');
  useEffect(() => { let stop = false; load().then((x) => { if (stop) return; setF(x); setBusy(false); if (!x) setErr('The file could not be loaded.'); }).catch((e) => { if (!stop) { setErr(String(e?.message ?? e)); setBusy(false); } }); return () => { stop = true; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[90] flex flex-col bg-black/70 p-2 sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col overflow-hidden rounded-2xl border-2 border-ink bg-snow text-ink shadow-xl">
        <div className="flex items-center gap-3 border-b-2 border-ink px-4 py-2.5">
          <p className="flex-1 truncate font-semibold">{title}</p>
          {f && <button onClick={() => downloadFile(f)} className="btn-ghost !px-3 !py-1 text-xs"><Download size={13} /> Download</button>}
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full border-2 border-ink hover:bg-brand-yellow" aria-label="Close"><X size={15} /></button>
        </div>
        {children && <div className="border-b border-black/10 px-4 py-2">{children}</div>}
        <div className="flex-1 overflow-auto bg-navy-800 p-3 sm:p-5">
          {busy && <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Loading the file… (a PPT is changed to PDF the first time; this can take a few seconds)</p>}
          {err && <p className="text-sm text-red-600">{err}</p>}
          {f && <FileBody f={f} />}
        </div>
      </div>
    </div>
  );
}
