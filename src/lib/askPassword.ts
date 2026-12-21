/** A small masked password box (the browser's prompt() shows what is typed). Resolves to the password, or null if cancelled. */
export function askPassword(title: string): Promise<string | null> {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(0,0,0,.45)';
    const box = document.createElement('form');
    box.style.cssText = 'background:#fff;color:#0B1D30;border-radius:14px;padding:20px;width:min(92vw,380px);font:14px Inter,system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.3)';
    const h = document.createElement('p'); h.textContent = title; h.style.cssText = 'margin:0 0 10px;font-weight:600';
    const inp = document.createElement('input'); inp.type = 'password'; inp.autocomplete = 'new-password'; inp.minLength = 6; inp.required = true;
    inp.placeholder = 'At least 6 characters';
    inp.style.cssText = 'width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;font:inherit';
    const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:14px';
    const btn = (t: string, primary: boolean) => { const b = document.createElement('button'); b.textContent = t; b.type = primary ? 'submit' : 'button';
      b.style.cssText = `padding:8px 14px;border-radius:8px;font:inherit;font-weight:600;cursor:pointer;border:1px solid #0B1D30;background:${primary ? '#FBBF24' : '#fff'};color:#0B1D30`; return b; };
    const cancel = btn('Cancel', false); const ok = btn('Save password', true);
    const close = (v: string | null) => { document.removeEventListener('keydown', esc); wrap.remove(); resolve(v); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close(null); };
    cancel.onclick = () => close(null);
    box.onsubmit = (e) => { e.preventDefault(); if (inp.value.length >= 6) close(inp.value); };
    row.append(cancel, ok); box.append(h, inp, row); wrap.append(box); document.body.append(wrap);
    document.addEventListener('keydown', esc); inp.focus();
  });
}
