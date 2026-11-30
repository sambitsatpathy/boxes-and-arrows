/* The legacy module owns this subtree: app.js replaces #app.innerHTML with the
   home, lesson, quiz and result views. React renders the empty mount point only;
   no progress, renderer or course content is duplicated on the server. */
export default function Page() {
  return <div id="app" />;
}
