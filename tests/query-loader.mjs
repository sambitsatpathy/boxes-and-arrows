/* Node cannot resolve browser cache-busting query strings such as "./util.js?v=1".
   Phase 3 retired them from served sources; this loader is kept as a harmless
   no-op so the test command still works if an old fixture is imported. */
export async function resolve(specifier, context, nextResolve) {
  const i = specifier.indexOf("?v=");
  if (i >= 0) {
    try { return await nextResolve(specifier.slice(0, i), context); }
    catch (e) { /* fall through to the original specifier */ }
  }
  return nextResolve(specifier, context);
}
