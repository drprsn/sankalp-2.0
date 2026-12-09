[33mcommit 85ad9fdb6845718ff3d82506062b67566e6d45be[m[33m ([m[1;31morigin/main[m[33m, [m[1;31morigin/HEAD[m[33m)[m
Author: noj <148433722+regmanoj@users.noreply.github.com>
Date:   Wed Dec 9 04:56:30 2026 +0530

    Update About.tsx

[1mdiff --git a/src/sections/About.tsx b/src/sections/About.tsx[m
[1mindex f25352b..3cad620 100644[m
[1m--- a/src/sections/About.tsx[m
[1m+++ b/src/sections/About.tsx[m
[36m@@ -30,7 +30,7 @@[m [mfunction Collab() {[m
         <div className="grid-bg absolute inset-0 opacity-60" />[m
         <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-2">[m
           <div>[m
[31m-            <p className="eyebrow">Not a CSE event. A campus event.</p>[m
[32m+[m[32m            <p className="eyebrow">One campus. All departments. One massive event. for all</p>[m
             <h3 className="mt-4 font-display text-3xl font-bold leading-tight sm:text-5xl">Best ideas come from <span className="text-gradient">mixed teams.</span></h3>[m
             <p className="mt-5 text-slate-300">SANKALP is not tied to any single programme. A civil student who knows roads, a mechanical student who knows machines, an ECE student who knows sensors and a CSE student who writes code — together they build what none could alone.</p>[m
             <ul className="mt-6 grid gap-3 sm:grid-cols-2">[m

[33mcommit 2a2bae9485f88b527082724c984f831e59000132[m
Author: noj <148433722+regmanoj@users.noreply.github.com>
Date:   Tue Dec 8 22:42:07 2026 +0530

    Fix text in poster entry for engineering branches
    
    Updated the text for the poster entry to include 'CHEM' instead of 'Chemical'.

[1mdiff --git a/src/data/posters.ts b/src/data/posters.ts[m
[1mindex c059728..15443ec 100644[m
[1m--- a/src/data/posters.ts[m
[1m+++ b/src/data/posters.ts[m
[36m@@ -8,5 +8,5 @@[m [mexport type Poster = { src: string; title: string; text: string; cta?: { label:[m
 export const POSTERS: Poster[] = [[m
   { src: '/posters/poster-1.jpeg', title: 'SANKALP 2.0 is here', text: '24-hour offline software hackathon at MVGRCE(A) on 8–9 January 2027. Teams of 2–4 from any department.', cta: { label: 'See key dates', href: '#timeline' } },[m
   { src: '/posters/poster-2.jpeg', title: 'Register your team', text: 'Free Round 1: pick a screening problem, upload your PPT, and get your Team ID by email.', cta: { label: 'Register now', href: '#register' } },[m
[31m-  { src: '/posters/poster-3.jpeg', title: 'Mix branches. Build bold.', text: 'CSE, DE, IECT, ECE, ME, EEE, Chemical and Civil Engineering — the best ideas come from mixed teams.', cta: { label: 'Problem statements', href: '#problems' } },[m
[32m+[m[32m  { src: '/posters/poster-3.jpeg', title: 'Mix branches. Build bold.', text: 'CSE, DE, IECT, ECE, ME, EEE, CHEM and Civil Engineering — the best ideas come from mixed teams.', cta: { label: 'Problem statements', href: '#problems' } },[m
 ];[m
