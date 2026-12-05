/**
 * ============================================================
 *  GALLERY / SLIDER
 *  Put photos in /public/gallery/ with these names (or change them).
 *  Landscape photos work best (1600 × 1000 px, JPG, under 400 KB).
 *  Until a file exists, the slide shows a styled placeholder.
 * ============================================================
 */
export type Shot = { src: string; caption: string; category: 'Winners' | 'Teams at work' | 'Organisers' | 'Moments' };

export const GALLERY: Shot[] = [
  { src: '/gallery/2025-winners.jpg', caption: 'SANKALP 2025 — Winning team', category: 'Winners' },
  { src: '/gallery/2025-runners-up.jpg', caption: 'SANKALP 2025 — Runners-up', category: 'Winners' },
  { src: '/gallery/2025-teams-1.jpg', caption: 'Teams at work during the 24 hours', category: 'Teams at work' },
  { src: '/gallery/2025-night.jpg', caption: 'Building through the night', category: 'Teams at work' },
  { src: '/gallery/2025-review.jpg', caption: 'Mentoring review with the judges', category: 'Teams at work' },
  { src: '/gallery/2025-organisers.jpg', caption: 'SANKALP 2025 organising team', category: 'Organisers' },
  { src: '/gallery/2025-volunteers.jpg', caption: 'Student volunteers', category: 'Organisers' },
  { src: '/gallery/2025-inauguration.jpg', caption: 'Inauguration', category: 'Moments' },
  { src: '/gallery/2025-valedictory.jpg', caption: 'Valedictory and prize distribution', category: 'Moments' },
];
