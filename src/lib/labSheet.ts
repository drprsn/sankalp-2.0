/** "Table 05" or "Tables 05–06" (a team sitting side by side across two neighbouring tables). */
export const tLabel = (a?: number | null, b?: number | null) => (!a ? '' : b && b > a ? `Tables ${String(a).padStart(2, '0')}–${String(b).padStart(2, '0')}` : `Table ${String(a).padStart(2, '0')}`);
export type SheetTeam = { teamId: string; team: string; size: number; tableTo?: number; members?: { name: string }[] };

/** Opens one A4 sheet per lab, for the lab entrance: big lab name, then every table with its team(s) and member names. */
export function printLabSheets(list: { lab: { name: string; note?: string }; teams: SheetTeam[]; tbl: Record<string, number>; tblTo?: Record<string, number> }[]) {
  const esc = (x: unknown) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
  const pages = list.filter((x) => x.teams.length).map(({ lab, teams, tbl, tblTo = {} }) => {
    const byTable: Record<string, SheetTeam[]> = {}; teams.forEach((t) => { const a = tbl[t.teamId]; const b = tblTo[t.teamId] || t.tableTo; const k = !a ? '—' : b && b > a ? String(a).padStart(2, '0') + '–' + String(b).padStart(2, '0') : String(a).padStart(2, '0'); (byTable[k] = byTable[k] || []).push(t); });
    const ord = (k: string) => (k === '—' ? 1e9 : parseInt(k, 10) + (k.length > 2 ? 0.5 : 0)); const keys = Object.keys(byTable).sort((a, b) => ord(a) - ord(b));
    const students = teams.reduce((a, t) => a + t.size, 0);
    const rows = keys.map((k) => byTable[k].map((t, i) => `<tr>${i === 0 ? `<td class="tb" rowspan="${byTable[k].length}">${k === '—' ? '<span class="nt">No table</span>' : k.length > 2 ? `<span class="sp">${k}</span>` : k}</td>` : ''}<td class="id">${esc(t.teamId)}</td><td><b>${esc(t.team)}</b><div class="m">${(t.members ?? []).map((m) => esc(m.name)).join(' · ')}</div></td><td class="c">${t.size}</td></tr>`).join('')).join('');
    return `<section><header><div><p class="k">SANKALP 2.0 · 24-hour hackathon · 8–9 January 2027</p><h1>${esc(lab.name)}</h1>${lab.note ? `<p class="n">${esc(lab.note)}</p>` : ''}</div>
      <div class="s"><b>${teams.length}</b> teams<br><b>${students}</b> students</div></header>
      <table><thead><tr><th>Table</th><th>Team ID</th><th>Team name and members</th><th>Size</th></tr></thead><tbody>${rows}</tbody></table>
      <footer>Please sit at your table number. Keep your college ID card with you at all times. · MVGR College of Engineering (A), Vizianagaram</footer></section>`;
  }).join('');
  const w = window.open('', '_blank'); if (!w) { alert('Allow pop-ups for this site to print.'); return; }
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>SANKALP 2.0 · lab sheets</title><style>
    @page{size:A4;margin:12mm} *{box-sizing:border-box} body{font-family:Inter,Segoe UI,Arial,sans-serif;color:#0b1f33;margin:0}
    section{page-break-after:always} section:last-child{page-break-after:auto}
    header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:4px solid #0b1f33;padding-bottom:8px;margin-bottom:10px}
    .k{margin:0;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#4a5b6e} h1{margin:2px 0 0;font-size:54px;line-height:1}
    .n{margin:4px 0 0;font-size:14px;color:#4a5b6e} .s{text-align:right;font-size:13px} .s b{font-size:22px}
    table{width:100%;border-collapse:collapse;font-size:12.5px} th{background:#0b1f33;color:#fff;text-align:left;padding:5px 8px;font-size:11px;text-transform:uppercase;letter-spacing:.05em}
    td{border-bottom:1px solid #d5dde6;padding:4px 8px;vertical-align:top} tr{page-break-inside:avoid}
    .sp{font-size:15px;white-space:nowrap} .nt{font-size:11px;color:#c0392b;white-space:nowrap} .tb{font-size:22px;font-weight:800;text-align:center;width:58px;background:#f2f6fa;border-right:2px solid #0b1f33} .id{font-family:monospace;white-space:nowrap;width:90px} .c{text-align:center;width:44px}
    .m{font-size:10.5px;color:#4a5b6e;margin-top:1px} footer{margin-top:10px;font-size:10.5px;color:#4a5b6e;text-align:center}
  </style></head><body>${pages || '<p>No teams placed in this lab yet.</p>'}<script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`);
  w.document.close();
}
