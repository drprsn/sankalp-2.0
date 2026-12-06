/**
 * ============================================================
 *  SANKALP 2025 GALLERY — 63 photos in /public/gallery/
 *  Files are named 1, 2, 3 … 63 (.jpg, .jpeg, .png or .webp — any works).
 *  Winners: 33–39, 41 · Evaluation: 51–57, 59, 61 · All others: Moments.
 *  Editable in Admin → Content → Gallery.
 * ============================================================
 */
export type Shot = { src: string; caption: string; category: string };

const WINNERS = [33, 34, 35, 36, 37, 38, 39, 41];
const EVALUATION = [51, 52, 53, 54, 55, 56, 57, 59, 61];

export const GALLERY: Shot[] = Array.from({ length: 63 }, (_, i) => {
  const n = i + 1;
  const category = WINNERS.includes(n) ? 'Winners' : EVALUATION.includes(n) ? 'Evaluation' : 'Moments';
  const caption = category === 'Winners' ? 'SANKALP 2025 · Winners' : category === 'Evaluation' ? 'SANKALP 2025 · Evaluation by the jury' : 'SANKALP 2025 · Moments';
  return { src: `/gallery/${n}`, caption, category };
});
