"use client";

import { useEffect } from "react";

/* The legacy module owns #app/#splash/#mascot-inner. It is the only module
   entry; React never bundles it and never renders its state. The ?v= version
   (kept in step with styles.css in layout.tsx) stops a returning browser
   pairing this fresh module graph with a stale cached stylesheet. The effect
   runs after hydration,
   so the classic global bundles have already populated COURSE_UNITS / QUIZ_BANK. */
const APP_MODULE = "/app.js?v=r11-house-style";
const BOOT_ID = "ba-app-boot";

export default function AppModule() {
  useEffect(() => {
    if (document.getElementById(BOOT_ID)) return;
    const script = document.createElement("script");
    script.id = BOOT_ID;
    script.type = "module";
    script.src = APP_MODULE;
    document.body.appendChild(script);
  }, []);
  return null;
}
