"use client";

import dynamic from "next/dynamic";

/* Phase 2 (reconciled plan): the root layout is a Server Component; app.js and
   state.js are browser-only legacy modules. The `ssr:false` boundary keeps the
   bootstrap out of the server/export render and loads it only after hydration.
   No onLoad/onReady handlers are attached to the beforeInteractive scripts. */
const AppModule = dynamic(() => import("./AppModule"), { ssr: false });

export default function AppBoot() {
  return <AppModule />;
}
