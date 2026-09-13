---
target: the corporative image and the icons and favicons
total_score: 15
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 4
target_identity: "file:/Users/raiesbo/Projects/lift-log/client/public/logo.svg"
target_fingerprint: "sha256:f12f1a1b3a9d97b413fea386ad2ee4fbdfb590fb3d303858720a3e5b8ae76ef5"
target_path: /Users/raiesbo/Projects/lift-log/client/public/logo.svg
timestamp: 2026-09-13T17-03-17Z
slug: client-public-logo-svg
---
Method: dual-agent — A: identity design review (isolated) · B: detector + asset evidence (isolated). Neither saw the other's output.

Protocol deviation: Assessment B finished ~2 minutes before A, so detector evidence entered the synthesis context before A completed. Isolation held; the anchoring guard did not. Disagreements adjudicated explicitly below.

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | Reads "a gym app", never "Lift Log". 9.7:1 on dark tab strip, 1.60:1 on light. |
| 2 | Match System / Real World | 2 | Geometry 2.18:1 — a dumbbell, called a barbell in logo.svg's comment and client/CLAUDE.md. |
| 3 | User Control and Freedom | 1 | No monochrome icon, no prefers-color-scheme in logo.svg, no dark-adaptive touch icon. |
| 4 | Consistency and Standards | 1 | Four of five brand-surface colors off-system; one is the exact hex index.css:28-30 rejects. |
| 5 | Error Prevention | 1 | minimal2023Preset shipped bare — generator defaults became brand decisions by omission. |
| 6 | Recognition Rather Than Recall | 2 | At 16px the 28/512 bar renders 0.875px — sub-pixel. |
| 7 | Flexibility and Efficiency | 1 | One source image, four surfaces, zero variants. |
| 8 | Aesthetic and Minimalist Design | 2 | Optical size across family: 74.6% / 55.1% / 55.6%. Same brand, three sizes. |
| 9 | Error Recovery | 1 | check-pwa-build.ts:48 asserts a maskable icon exists, never that it is right. |
| 10 | Help and Documentation | 2 | client/CLAUDE.md:423 claims status-bar values follow --mat. They do not. |
| **Total** | | **15/40** | **Poor — below the 20–32 band** |

## Design Specificity Verdict

Category-interchangeable. A stock fitness mark wearing the system's yellow.

client/src/assets/exercises/art/ holds 83 stroked schematics (stroke="currentColor", stroke-width="3", three tonal opacities, --signal-line accent) — an authored, monochrome-first house style that would survive iOS Tinted and Android themed icons for free. logo.svg is the exact inverse: solid fills, zero strokes, hard-coded hex, no currentColor. The one mark representing the product is the only drawing in the repo not written in the product's own language.

Machined corners are intent-in-a-comment: rx=3/rx=4 on a 512 canvas renders 0.78px at apple-touch size, 0.19px in the 24px header mark.

Deterministic scan: 0 findings on client/index.html and client/src/components/Header.tsx (exit 0). Genuine clean — Assessment B found the detector running degraded, rebuilt it with resolved parser deps in a scratchpad copy, re-ran, and validated against a broken control that correctly fired low-contrast 1.2:1. Note: a wrong-path detector run exits 0 with [] and is indistinguishable from a clean one. Markup is clean; every defect lives in assets and config, which the detector does not scan.

Visual overlays: none. No browser automation exposed to Assessment B; no [Human] tab. Nearest-neighbour renders and pixel measurement covered the same ground.

## Overall Impression

The pipeline is excellent and the artifact is not. public/logo.svg genuinely is the single source; CI asserts the icons exist; hand-editing the PNGs is forbidden. That is exactly how one unexamined generator preset, one cool grey and one stale hex propagated identically into six files. Biggest opportunity: draw the mark in the exercise-art language.

## What's Working

1. The single-source pipeline is real and enforced (pwa-assets.config.ts:8, check-pwa-build.ts:44-50). Every fix below is cheap because of it.
2. The silhouette is genuinely mask-robust. Max ink radius 215.68px raw; generated pwa-512 at 203.48 vs 204.8 safe radius. Circle, squircle, teardrop, rounded-square — nothing clips.
3. Light status bar is correct (#d5d2ca = --mat-200), and themeStore.applyTheme() rewriting both meta tags by hand — because their media attributes track the OS, not the in-app override — is a correctness win most implementations miss.

## Priority Issues

### [P1] The two icons iOS and Android display are pure #ffffff
apple-touch-icon-180x180.png and maskable-icon-512x512.png: hasAlpha no, 93.0% / 93.3% of pixels #ffffff. From minimal2023Preset's untouched background ?? "white". #f5c518 on #ffffff is 1.63:1 — the icon reads as a grey stick on a white card, and is the brightest object on a dark home screen. Fix: explicit resizeOptions.background on maskable and apple; assert the corner pixel is not #ffffff in check-pwa-build.ts. Command: /impeccable polish

### [P1] Three different dark grounds, none of them --mat
index.html:10 #15171a (R-B -5); themeStore.ts:13 #15171a; vite.config.ts:33-34 #16181a (R-B -4); actual --mat #1a1917. index.css:28-30 documents #15171a as the rejected blue-black first cut — it is painting the iPhone status bar. All four landed in ae3948e: incomplete migration, not exception. Status bar sits 1px above the header 100% of the session; background_color mismatch means the Android splash paints #16181a then the first frame paints #1a1917. Fix: all four to #1a1917, one exported constant, CI assertion. Command: /impeccable harden

### [P1] No monochrome icon — Material You has nothing to theme
No purpose:"monochrome" entry. On a themed home screen Lift Log renders as a glaring white circle among tinted discs. iOS ceiling, stated honestly: a web clip cannot supply Dark/Tinted/Clear variants — those need an Icon Composer bundle in a native app; apple-touch-icon is one opaque 180x180 and that is the whole contract. The only lever is which opaque color. Re-verify against current WebKit docs before treating as permanent. Command: /impeccable adapt

### [P1] Safe-zone math wrong in both directions
logo.svg 1:1 max radius 215.68 vs 204.8 — overflows +5.31%. pwa-512 at 203.48 (99.35%) — clears by 1.32px, by coincidence of 0.05 padding. maskable at 149.99 (73.24%) — 27% undersized, 53.6% of safe area. The 79% AABB reads safe and hides the problem because the plates sit on the box's corners. pwa-64 already overflows (25.93 vs 25.60). Fix: maskable padding ~0.12; radial safe-zone assertion in CI. Command: /impeccable audit

### [P2] favicon.ico contains exactly one 48x48 image
ICO directory count = 1, single 48x48 PNG entry at offset 22. Every 16/32px render is a browser downscale.

Adjudicated disagreement: A said the mark collapses under desaturation (hue doing 100% of figure/ground); B rendered it and said the silhouette survives (plates 10.78:1 on dark even without hue). B is right at large sizes, A at small ones, and B's own 16px test reconciles them: 512px grayscale reads fine, 32px reads, 16px grayscale becomes two disconnected grey blobs as the 1px bar drops to ~40-50% alpha. Plate-vs-bar luminance is 1.93:1 — enough when large, not at 16px. The mark does not lack a form; it lacks a small form.

Also #f5c518 on a light tab strip (#f2f0ea) is 1.60:1 — reads as a failed favicon. Fix: real 16/32 entries, hand-authored small form (PRODUCT.md:120 already sanctions LL), prefers-color-scheme in logo.svg. Command: /impeccable adapt

## Persona Red Flags

- iPhone, iOS 26, dark/tinted home screen: #ffffff tile, structurally cannot have a variant, and the one opaque color it controls is wrong.
- Android, Material You themed icons ON: opts out entirely (no monochrome) as a white disc among tinted ones; then fails again at 73.24% of safe radius, reading smaller than every neighbour.
- Light wallpaper / light browser theme: 1.63:1 on white, 1.60:1 on #f2f0ea. Never sees the brand at all.
- 40+ apps, dark wallpaper: finds it instantly because it is the white one. Recognition-by-defect; evaporates when P1 is fixed. P1 and redrawing the mark are one change, not two.
- Stranger installing (PRODUCT.md:12-17): no screenshots with form_factor, so Chrome shows the minimal install bar. "Track your lifts, fully offline." sits in the manifest and is never displayed.

## Minor Observations

- Correcting Assessment A: lang:"en" IS in the built manifest (vite-plugin-pwa injects it). A read vite.config.ts; B read dist/manifest.webmanifest, which is ground truth. It ships but is unowned. Genuinely absent: id, dir, orientation, categories, screenshots, shortcuts, display_override.
- index.html lacks meta description, Open Graph, og:image, apple-mobile-web-app-title, apple-mobile-web-app-status-bar-style — the last despite viewport-fit=cover implying intent to author the edges.
- shortcuts is a missed product win: PRODUCT.md's operating context is many short one-handed interactions; a long-press to Log removes a tap from the ten-second window Principle 2 names as the real cost.
- Header lockup is an adjacency, not a lockup: Header.tsx:28-29 puts a 24px mark (~19px ink) beside a ~13px cap height — 46% oversized, overshooting the cap band both ends, a 45-degree diagonal beside horizontal 0.09em vinyl caps. At 24px the bar renders 1.31px.
- Header.tsx loads /logo.svg from public/, which DESIGN.md forbids. Precached so offline-safe, but an un-fingerprinted first-paint request. Inlining with currentColor fixes it and gets theme adaptation free.
- The .ico palette's transparent entry is #4c6971, a cool teal behind a=0 on every pixel. NOT a defect — flagged so it is not "fixed" twice.
- alt="" on the mark with aria-label on the wrapping Link is correct. No change.
- Generated PNGs are 8-bit palette, 310-1708 bytes. Efficient and correct.
- Surfaced by the build, unrelated: index-B8ls8GWe.js is 979.33 kB (277.38 kB gzip), over the 500 kB warn limit.

## Questions to Consider

1. The app ships 83 drawings in a stroked currentColor language. Why is the logo the only drawing that is not one of them?
2. Does the Signal-Is-A-Fill Rule license the mark or indict it? The logo's yellow is a colored object on transparency with no ink on it — the one construction the rule forbids. In Header.tsx it sits ~200px from the nav's 2px --signal active stub: two yellows in one 40px strip, one encoding "you are here", one encoding nothing, the decorative one four times the area. Inverting it (yellow field, mark cut out in #1a1a14) makes the exception the rule at brand scale.
3. #15171a was named, reasoned about and rejected in index.css, and it is what the status bar paints. Should One Illuminant be a lint check across every hex in index.html, vite.config.ts, themeStore.ts and public/*.svg?
4. The wordmark is vinyl-cut caps on a rigid horizontal; the mark is a 45-degree diagonal — and -45 is the hazard stripe's angle, the one place a diagonal means something specific. Borrowing that meaning, or diluting it?
5. The single-source pipeline is well-built, and it is what made every defect uniform. Is check-pwa-build.ts checking what can go wrong, or only what is easy to check?
