import type { Metadata, Viewport } from "next";
import Script from "next/script";
import type { ReactNode } from "react";
import AppBoot from "./AppBoot";
import { ICON_SPRITE } from "./sprite";

/* Bump ASSET_VERSION whenever any entry or classic course script changes:
   browsers that cached these URLs before the must-revalidate headers existed
   keep serving stale copies heuristically (R14 black Nodo; R11 old summaries). */
const ASSET_VERSION = "r11-house-style";

/* Inner symbols come byte-for-byte from index.html; only the <svg> wrapper is JSX. */
const SPRITE_INNER = ICON_SPRITE.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");

/* Shell ported from index.html (Phase 2). The §4 fixtures assert the rendered
   #app subtree; the sprite, splash and dock are the unchanged document shell. */
export const metadata: Metadata = {
  title: "Boxes & Arrows — System Design",
  description:
    "A mobile-first system design course: 71 step-by-step lessons with quick-check quizzes, drawn as boxes and arrows. Free, no sign-up.",
  icons: { icon: [{ url: `/favicon.svg?v=${ASSET_VERSION}`, type: "image/svg+xml" }] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { color: "#eef3f8", media: "(prefers-color-scheme: light)" },
    { color: "#0d1620", media: "(prefers-color-scheme: dark)" },
  ],
};

/* Fixed order from index.html. These are classic globals, not modules: every
   later course bundle augments the globals of earlier ones. The ten course
   bundles and course-quizzes.js keep their exact order. Every classic script
   URL carries ?v=ASSET_VERSION, as do the entry stylesheet, app.js module
   and favicon, so a returning browser can never pair fresh HTML with stale
   cached scripts/styles (which once rendered Nodo black and later hid new
   course content). Cache-Control headers in vercel.json are the second line. */
const CLASSIC_SCRIPTS = [
  `/course.js?v=${ASSET_VERSION}`,
  `/course-judgement.js?v=${ASSET_VERSION}`,
  `/course-enhance.js?v=${ASSET_VERSION}`,
  `/course-unit13.js?v=${ASSET_VERSION}`,
  `/course-unit14.js?v=${ASSET_VERSION}`,
  `/course-unit15.js?v=${ASSET_VERSION}`,
  `/course-unit16.js?v=${ASSET_VERSION}`,
  `/course-unit17.js?v=${ASSET_VERSION}`,
  `/course-unit18.js?v=${ASSET_VERSION}`,
  `/course-studio.js?v=${ASSET_VERSION}`,
  `/course-quizzes.js?v=${ASSET_VERSION}`,
] as const;

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Figtree:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap"
        />
        <link rel="stylesheet" href={`/styles.css?v=${ASSET_VERSION}`} />
      </head>
      <body>
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false"
          dangerouslySetInnerHTML={{ __html: SPRITE_INNER }} />
        <div id="splash" role="status" aria-label="Loading Boxes and Arrows">
          <div className="splash-lockup">
            <span className="mark"><svg className="ic" aria-hidden="true" focusable="false"><use href="#i-boxes" /></svg></span>
            <span className="wordmark">Boxes &amp; Arrows<small>system design</small></span>
          </div>
          <div className="splash-track" aria-hidden="true"><i /></div>
        </div>
        {children}
        <div className="mascot-dock" aria-hidden="true"><div className="mascot-slot" id="mascot-slot"><div className="mascot-inner" id="mascot-inner" /></div></div>
        <noscript dangerouslySetInnerHTML={{ __html: '<style>#splash{display:none}</style><p style="padding:24px;font-family:system-ui,sans-serif">Boxes &amp; Arrows needs JavaScript to run.</p>' }} />
        {CLASSIC_SCRIPTS.map((src) => (
          <Script key={src} src={src} strategy="beforeInteractive" />
        ))}
        <AppBoot />
      </body>
    </html>
  );
}
