/* Boxy's art and one-shot reactions. Kept out of index.html so the result card
   can reuse the same SVG; the slump is a static end-state (reduced motion safe). */
import {session} from "../state.js?v=1";

/* ---------- quiz mascot (Boxy) ---------- */
/* Boxy's art lives here, not in index.html, so the result card can reuse it.
   Classes are split (.bx-ear top rects, .bx-pad foot pads, .bx-foot-l/r) so the
   slump can rotate ears without swinging the feet. */
export var MASCOT_SUCCESS_CHANCE=0.45;
export var MASCOT_SVG=
'<svg class="mascot-art" viewBox="0 0 140 140" focusable="false">'+
  '<ellipse class="mascot-shadow" cx="70" cy="126" rx="34" ry="6"/>'+
  '<g class="bx-body">'+
    '<rect class="bx-ear bx-ear-l" x="50" y="16" width="12" height="14" rx="4"/>'+
    '<rect class="bx-ear bx-ear-r" x="78" y="16" width="12" height="14" rx="4"/>'+
    '<rect class="bx-box" x="30" y="28" width="80" height="76" rx="20"/>'+
    '<rect class="bx-face" x="39" y="42" width="62" height="38" rx="12"/>'+
    '<circle class="bx-eye" cx="55" cy="60" r="4.6"/>'+
    '<circle class="bx-eye" cx="85" cy="60" r="4.6"/>'+
    '<path class="bx-line bx-eye-sad" opacity="0" d="M49 63 q6 7 12 0 M79 63 q6 7 12 0"/>'+
    '<path class="bx-line bx-happy" opacity="0" d="M49 60 q6 -8 12 0 M79 60 q6 -8 12 0"/>'+
    '<path class="bx-line bx-idle-mouth" d="M62 70 q8 6 16 0"/>'+
    '<path class="bx-line bx-sad" d="M62 72 q4 -5 8 0 t8 0"/>'+
    '<circle class="bx-cheek" cx="47" cy="68" r="4"/>'+
    '<circle class="bx-cheek" cx="93" cy="68" r="4"/>'+
    '<path class="bx-line" d="M30 68 q-12 3 -14 -7 M110 68 q12 3 14 -7"/>'+
    '<rect class="bx-foot bx-foot-l" x="46" y="100" width="13" height="18" rx="6"/>'+
    '<rect class="bx-foot bx-foot-r" x="81" y="100" width="13" height="18" rx="6"/>'+
    '<ellipse class="bx-pad" cx="52" cy="118" rx="10" ry="5"/>'+
    '<ellipse class="bx-pad" cx="88" cy="118" rx="10" ry="5"/>'+
    '<path class="bx-sweat bx-sad" d="M109 44 q7 9 0 13 q-7 -4 0 -13z"/>'+
    '<g class="bx-spark">'+
      '<path d="M22 34 q1.2 5 6 6 q-4.8 1 -6 6 q-1.2 -5 -6 -6 q4.8 -1 6 -6z"/>'+
      '<path d="M112 24 q1.2 5 6 6 q-4.8 1 -6 6 q-1.2 -5 -6 -6 q4.8 -1 6 -6z"/>'+
      '<path d="M118 56 q1 4 5 5 q-4 1 -5 5 q-1 -4 -5 -5 q4 -1 5 -5z"/>'+
    '</g>'+
  '</g>'+
'</svg>';

export function mascotHide(){
  if(session.mascotTimer){clearTimeout(session.mascotTimer);session.mascotTimer=null;}
  var slot=document.getElementById("mascot-slot"),inner=document.getElementById("mascot-inner");
  if(slot)slot.classList.remove("in","out");
  if(inner)inner.classList.remove("good","bad");
}
/* Failures always get Boxy. Wins are a surprise: MASCOT_SUCCESS_CHANCE of the time,
   unless `force` (the lesson's last quiz step) guarantees the pop. */
export function mascotReact(ok,force){
  if(ok&&!force&&Math.random()>=MASCOT_SUCCESS_CHANCE)return;
  var slot=document.getElementById("mascot-slot"),inner=document.getElementById("mascot-inner");
  if(!slot||!inner)return;
  mascotHide();
  void slot.offsetWidth;
  inner.classList.add(ok?"good":"bad");
  slot.classList.add("in");
  session.mascotTimer=setTimeout(function(){slot.classList.remove("in");slot.classList.add("out");session.mascotTimer=null;},ok?2400:2600);
}
export function resultMascot(cls){return '<div class="mascot-inner '+cls+' result-mascot">'+MASCOT_SVG+'</div>';}

