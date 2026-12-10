/**
 * Fields for organising-committee people. The admin decides (Admin → Team & faculty → Fields):
 *  - for each built-in field: ask for it in the editor ("use") and show it on the website ("show");
 *  - extra fields of their own (custom), for faculty, students or both.
 * Name, photo and role are always used and shown.
 */
export type FieldType = 'text' | 'long' | 'link' | 'email' | 'phone';
export type Tier = 'faculty' | 'students';
export type FieldDef = { key: string; label: string; type: FieldType };
export type FieldState = { use: boolean; show: boolean };
export type CustomField = FieldDef & { tier: Tier | 'all'; show: boolean };
export type MemberFields = { faculty: Record<string, FieldState>; students: Record<string, FieldState>; custom: CustomField[] };

export const BUILTIN: Record<Tier, FieldDef[]> = {
  faculty: [
    { key: 'dept', label: 'Department / designation', type: 'text' },
    { key: 'linkedin', label: 'LinkedIn URL', type: 'link' },
    { key: 'website', label: 'Website / profile URL', type: 'link' },
    { key: 'bio', label: 'Short bio', type: 'long' },
  ],
  students: [
    { key: 'roll', label: 'Roll number', type: 'text' },
    { key: 'dept', label: 'Department', type: 'text' },
    { key: 'func', label: 'Functionality', type: 'text' },
    { key: 'phone', label: 'Contact number', type: 'phone' },
    { key: 'email', label: 'Email', type: 'email' },
    { key: 'linkedin', label: 'LinkedIn URL', type: 'link' },
    { key: 'bio', label: 'Short description', type: 'long' },
  ],
};

const on = (t: Tier) => Object.fromEntries(BUILTIN[t].map((f) => [f.key, { use: true, show: true }]));
export const defaultFields = (): MemberFields => ({ faculty: on('faculty'), students: on('students'), custom: [] });

/** Live copy used by the website (filled from the admin settings). */
export const FIELDS: MemberFields = defaultFields();

export function normFields(v: unknown, studentShow?: Record<string, boolean>): MemberFields {
  const d = defaultFields();
  const x = (v && typeof v === 'object' ? v : {}) as Partial<MemberFields>;
  (['faculty', 'students'] as Tier[]).forEach((t) => BUILTIN[t].forEach((f) => {
    const s = (x[t] ?? {})[f.key];
    if (s) d[t][f.key] = { use: s.use !== false, show: s.show !== false };
    else if (t === 'students' && studentShow && studentShow[f.key] === false) d[t][f.key] = { use: true, show: false };
  }));
  d.custom = Array.isArray(x.custom) ? x.custom.filter((c) => c && c.key && c.label) : [];
  return d;
}

export const customFor = (t: Tier) => FIELDS.custom.filter((c) => c.tier === 'all' || c.tier === t);
export const slugKey = (label: string) => 'x_' + label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30);
