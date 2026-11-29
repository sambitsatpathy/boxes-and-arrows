/* Node cannot resolve browser cache-busting query strings such as "./util.js?v=1".
   This loader strips them so the same module files are testable as-is. */
export async function resolve(specifier, context, nextResolve) {
  const i = specifier.indexOf("?v=");
  if (i >= 0) {
    try { return await nextResolve(specifier.slice(0, i), context); }
    catch (e) { /* fall through to the original specifier */ }
  }
  return nextResolve(specifier, context);
}
