/* Small pure string helper shared by the render modules and diagram geometry. */
export function esc(s) {
  return String(s).replace(/[&<>"]/g, function(c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
}

/* Panel lines author emphasis as **bold** (Napkin Math). Escape first, then
   transform, so authored text can never inject markup. */
export function boldMd(s) {
  return esc(s).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
}

/* Panel lines: a leading "# " authors a question/heading line (Napkin Math's
   "Will one server hold?"). Render it styled, without the literal marker.
   Escape-first via boldMd, so no authored markup can slip through. */
export function panelLine(s) {
  var t = String(s);
  if (t.indexOf("# ") === 0) return '<span class="panel-q">' + boldMd(t.slice(2)) + "</span>";
  return boldMd(t);
}

/* Copy a deep link (R15). Clipboard API first; if it is unavailable or
   rejects (permissions, insecure context), show the URL in a toast the
   learner can copy by hand. No network, CSP-safe. The button label
   flips to "Copied" briefly as confirmation. */
export function copyDeepLink(hash, btn) {
  var url = location.origin + location.pathname + hash;
  function toast(msg) {
    var old = document.querySelector(".toast");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 4200);
  }
  function done() {
    toast("Link copied: " + url);
    if (btn) {
      var was = btn.innerHTML;
      btn.textContent = "Copied";
      setTimeout(function () { btn.innerHTML = was; }, 1600);
    }
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(done, function () { toast(url); });
  } else toast(url);
}

/* Display order of a question's choices, as original indices. The order is a
   deterministic shuffle seeded from the question text, so the same question
   looks the same in a lesson, an exam and review, and saved progress (which
   stores the ORIGINAL option index in S.quiz[qk].picked) keeps working.
   The "#78" salt was picked so the shipped 90-question bank puts the correct
   answer in slots A-D 23/22/22/23 times; changing it reshuffles every question. */
export function choiceOrder(q) {
  var n = q.choices.length, order = [], i, a = 2166136261, s = String(q.q) + "#78";
  for (i = 0; i < s.length; i++) { a ^= s.charCodeAt(i); a = Math.imul(a, 16777619) >>> 0; }
  for (i = 0; i < n; i++) order.push(i);
  function rnd() {
    a = (a + 0x6D2B79F5) >>> 0;
    var t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  for (i = n - 1; i > 0; i--) {
    var j = Math.floor(rnd() * (i + 1)), x = order[i];
    order[i] = order[j]; order[j] = x;
  }
  return order;
}
