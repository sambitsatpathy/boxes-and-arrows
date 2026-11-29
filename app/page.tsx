/* Phase 1 placeholder: the Next toolchain is being introduced beside the
   existing app. No course content, routing or React renderer rewrite here. */
const LEGACY_APP_URL = process.env.NEXT_PUBLIC_LEGACY_APP_URL ?? "http://localhost:8765/";

export default function Page() {
  return (
    <main>
      <h1>Boxes &amp; Arrows — Next.js scaffold</h1>
      <p>
        Phase 1 adds the Next.js build beside the static app. The legacy app is
        still served at <a href={LEGACY_APP_URL}>localhost:8765</a> while the
        migration is in progress.
      </p>
    </main>
  );
}
