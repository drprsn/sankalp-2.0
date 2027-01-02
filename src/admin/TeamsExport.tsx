import { FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { useState } from 'react';

type Call = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<(T & { ok: boolean; error?: string }) | null>;
type M = { name: string; roll: string; dept: string; year: string; section: string; phone: string; email: string; leader: boolean };
type T = { teamId: string; team: string; venue: string; members: M[] };
type Logo = { data: string; w: number; h: number };

const TITLE = 'SANKALP 2.0 · 24-Hour Hackathon';
const SUB = 'MVGR College of Engineering (A), Vizianagaram · 8–9 January 2027';
const stamp = () => new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

/** A logo from the website as a PNG data URL with its size (both files are turned into PNG through a canvas). */
async function logo(path: string): Promise<Logo | null> {
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = path; });
    const k = Math.min(1, 280 / Math.max(img.width, img.height));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return { data: c.toDataURL('image/png'), w: c.width, h: c.height };
  } catch { return null; }
}
const logos = async () => Promise.all([logo('/logos/mvgr-logo.png'), logo('/logos/sankalp-logo.png')]);
const save = (blob: Blob, name: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
const yearSec = (m: M) => [m.year, m.section].filter(Boolean).join(' - ');

export async function makePdf(teams: T[]) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const [mv, sk] = await logos();
  const doc = new jsPDF({ unit: 'mm', format: 'a4' }); const W = 210; const navy: [number, number, number] = [11, 31, 51];
  const head = () => { // logos and title on top of every page
    const put = (l: Logo | null, x: number, right: boolean, alias: string) => { if (!l) return; const h = 18; const w = (l.w / l.h) * h; doc.addImage(l.data, 'PNG', right ? x - w : x, 8, w, h, alias, 'FAST'); };
    put(mv, 12, false, 'mvgr'); put(sk, W - 12, true, 'sankalp');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(...navy); doc.text(TITLE, W / 2, 15, { align: 'center' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(80); doc.text(SUB, W / 2, 20.5, { align: 'center' });
    doc.setDrawColor(...navy); doc.setLineWidth(0.8); doc.line(12, 29, W - 12, 29);
  };
  const students = teams.reduce((n, t) => n + t.members.length, 0);
  // Page 1 onwards: index of all teams
  head();
  doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(...navy); doc.text('Confirmed teams', 12, 39);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(60); doc.text(`${teams.length} teams · ${students} students · as on ${stamp()}`, 12, 45);
  autoTable(doc, {
    startY: 49, margin: { top: 34, left: 12, right: 12 }, head: [['S.No', 'Team ID', 'Team name', 'Members', 'Leader', 'Venue']],
    body: teams.map((t, i) => [i + 1, t.teamId, t.team, t.members.length, t.members[0]?.name ?? '', t.venue || '—']),
    styles: { fontSize: 8.5, cellPadding: 1.6 }, headStyles: { fillColor: navy }, alternateRowStyles: { fillColor: [243, 246, 250] },
    columnStyles: { 0: { cellWidth: 12, halign: 'right' }, 1: { cellWidth: 25 }, 3: { cellWidth: 16, halign: 'center' }, 4: { cellWidth: 38 }, 5: { cellWidth: 40 } },
    didDrawPage: () => head(),
  });
  // One page for each team
  teams.forEach((t, i) => {
    doc.addPage(); head();
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(90); doc.text(`Team ${i + 1} of ${teams.length}`, W - 12, 37, { align: 'right' });
    doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.setTextColor(...navy); doc.text(t.teamId, 12, 40);
    doc.setFontSize(15); doc.text(doc.splitTextToSize(t.team || '—', W - 24), 12, 48);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(50);
    doc.text(`Members: ${t.members.length}    ·    Venue: ${t.venue || 'not given yet'}`, 12, 56);
    autoTable(doc, {
      startY: 61, margin: { left: 12, right: 12 }, head: [['S.No', 'Name', 'Roll no', 'Dept', 'Year-Sec', 'Phone', 'Email']],
      body: t.members.map((m, j) => [j + 1, m.name + (m.leader ? '  (Leader)' : ''), m.roll, m.dept, yearSec(m), m.phone, m.email]),
      styles: { fontSize: 9, cellPadding: 2.2, valign: 'middle' }, headStyles: { fillColor: navy }, alternateRowStyles: { fillColor: [243, 246, 250] },
      columnStyles: { 0: { cellWidth: 12, halign: 'right' }, 2: { cellWidth: 24 }, 3: { cellWidth: 14 }, 4: { cellWidth: 18 }, 5: { cellWidth: 24 } },
      didParseCell: (d) => { if (d.section === 'body' && d.column.index === 1 && String(d.cell.raw).includes('(Leader)')) d.cell.styles.fontStyle = 'bold'; },
    });
  });
  const n = doc.getNumberOfPages();
  for (let p = 1; p <= n; p++) { doc.setPage(p); doc.setFontSize(7.5); doc.setTextColor(120); doc.text('Contains contact details of students. For the organisers only; please do not share.', 12, 289); doc.text(`Page ${p} of ${n}`, W - 12, 289, { align: 'right' }); }
  doc.save(`SANKALP2_Confirmed_Teams_${teams.length}.pdf`);
}

export async function makeXlsx(teams: T[]) {
  const { default: ExcelJS } = await import('exceljs');
  const [mv, sk] = await logos();
  const wb = new ExcelJS.Workbook(); wb.creator = 'SANKALP 2.0'; wb.created = new Date();
  const navy = 'FF0B1F33'; const border = { style: 'thin' as const, color: { argb: 'FFC9D3DE' } };
  const top = (ws: import('exceljs').Worksheet, cols: number, subtitle: string) => { // logos + title in rows 1-4
    ws.getRow(1).height = 22; ws.getRow(2).height = 22; ws.getRow(3).height = 18;
    ws.mergeCells(1, 3, 1, cols - 2); ws.mergeCells(2, 3, 2, cols - 2); ws.mergeCells(3, 3, 3, cols - 2);
    Object.assign(ws.getCell(1, 3), { value: TITLE, font: { bold: true, size: 16, color: { argb: navy } }, alignment: { horizontal: 'center' } });
    Object.assign(ws.getCell(2, 3), { value: SUB, font: { size: 10, color: { argb: 'FF4A5B6E' } }, alignment: { horizontal: 'center' } });
    Object.assign(ws.getCell(3, 3), { value: subtitle, font: { bold: true, size: 11 }, alignment: { horizontal: 'center' } });
    const put = (l: Logo | null, col: number) => { if (!l) return; const id = wb.addImage({ base64: l.data, extension: 'png' }); const h = 62; ws.addImage(id, { tl: { col, row: 0.15 }, ext: { width: (l.w / l.h) * h, height: h } }); };
    put(mv, 0); put(sk, cols - 1.4);
  };
  const headRow = (ws: import('exceljs').Worksheet, r: number, names: string[]) => {
    const row = ws.getRow(r); names.forEach((n, i) => { const c = row.getCell(i + 1); c.value = n; c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: navy } }; c.alignment = { vertical: 'middle' }; c.border = { top: border, bottom: border, left: border, right: border }; });
    row.height = 20; ws.views = [{ state: 'frozen', ySplit: r }]; ws.autoFilter = { from: { row: r, column: 1 }, to: { row: r, column: names.length } };
  };
  const students = teams.reduce((n, t) => n + t.members.length, 0);
  // Sheet 1: one row for each team
  const s1 = wb.addWorksheet('Teams');
  s1.columns = [{ width: 7 }, { width: 15 }, { width: 42 }, { width: 10 }, { width: 26 }, { width: 15 }, { width: 30 }];
  top(s1, 7, `Confirmed teams: ${teams.length} teams · ${students} students (as on ${stamp()})`);
  headRow(s1, 5, ['S.No', 'Team ID', 'Team name', 'Members', 'Leader', 'Leader phone', 'Venue']);
  teams.forEach((t, i) => { const r = s1.addRow([i + 1, t.teamId, t.team, t.members.length, t.members[0]?.name ?? '', t.members[0]?.phone ?? '', t.venue]); r.eachCell((c) => { c.border = { top: border, bottom: border, left: border, right: border }; }); if (i % 2) r.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F6FA' } }; }); });
  // Sheet 2: one row for each student, grouped by team
  const s2 = wb.addWorksheet('Members');
  s2.columns = [{ width: 7 }, { width: 15 }, { width: 30 }, { width: 24 }, { width: 10 }, { width: 28 }, { width: 14 }, { width: 8 }, { width: 11 }, { width: 14 }, { width: 32 }];
  top(s2, 11, `Team members with contact details: ${students} students`);
  headRow(s2, 5, ['S.No', 'Team ID', 'Team name', 'Venue', 'Role', 'Name', 'Roll no', 'Dept', 'Year - Sec', 'Phone', 'Email']);
  let n = 0;
  teams.forEach((t, ti) => t.members.forEach((m, j) => {
    const r = s2.addRow([++n, t.teamId, t.team, t.venue, m.leader ? 'Leader' : 'Member', m.name, m.roll, m.dept, yearSec(m), m.phone, m.email]);
    r.eachCell({ includeEmpty: true }, (c) => { c.border = { top: j === 0 ? { style: 'medium', color: { argb: navy } } : border, bottom: border, left: border, right: border }; if (ti % 2) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F6FA' } }; });
    if (m.leader) r.getCell(6).font = { bold: true };
    r.getCell(10).numFmt = '@';
  }));
  [s1, s2].forEach((ws) => { ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 }; });
  const buf = await wb.xlsx.writeBuffer();
  save(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `SANKALP2_Confirmed_Teams_${teams.length}.xlsx`);
}

/** Download of the confirmed teams (shortlisted and fee paid) with members and contacts: PDF (one page per team) or Excel. */
export function TeamsExport({ call }: { call: Call }) {
  const [busy, setBusy] = useState(''); const [msg, setMsg] = useState('');
  const go = async (kind: 'pdf' | 'xlsx') => {
    setBusy(kind); setMsg('');
    try {
      const r = await call<{ teams: T[] }>({ action: 'teamsExport' });
      if (!r) { setMsg('Could not load the teams.'); return; }
      if (!r.teams.length) { setMsg('No confirmed (fee-paid) teams yet.'); return; }
      await (kind === 'pdf' ? makePdf(r.teams) : makeXlsx(r.teams));
      setMsg(`Downloaded ${r.teams.length} teams.`);
    } catch (e) { setMsg('Could not make the file: ' + String((e as Error)?.message || e)); } finally { setBusy(''); }
  };
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="text-xs text-slate-400">Confirmed teams:</span>
      <button onClick={() => go('pdf')} disabled={!!busy} className="btn-ghost !py-2" title="Index of all teams, then one page for each team with members and contacts">{busy === 'pdf' ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />} PDF</button>
      <button onClick={() => go('xlsx')} disabled={!!busy} className="btn-ghost !py-2" title="Sheet 1: teams · Sheet 2: every member with contacts">{busy === 'xlsx' ? <Loader2 size={14} className="animate-spin" /> : <FileSpreadsheet size={14} />} Excel</button>
      {msg && <span className="text-xs text-slate-300">{msg}</span>}
    </span>
  );
}
