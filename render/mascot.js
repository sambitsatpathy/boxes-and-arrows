/* Nodo: the course mascot. A living network graph: one big friendly node
   with smaller satellite nodes in orbit, joined by arrows, exactly the
   boxes-and-arrows diagrams the course teaches, come alive. Art lives here,
   not in index.html, so the dock, result card, home hero, studio and search
   can all reuse the same inline SVG (CSP-safe, no external assets). Every
   state is a static pose first; CSS animation only settles into it, so
   reduced-motion still reads correctly. Nodo floats: no legs, soft shadow. */
import {session} from "../state.js";

export var MASCOT_SUCCESS_CHANCE=0.45;
export var MASCOT_STATES=["idle","good","bad","think"];

/* One drawing, four faces. State classes (.nodo-good etc.) pick the face and
   the extras (sparks, sweat, thought bubbles) and nudge the satellites:
   spread and sparkle when good, droop and dim when bad, tilt when thinking.
   Each satellite sits in its own spoke group (edge + arrowhead + sub-node)
   so CSS can pulsate the spoke length from Nodo's centre, the sub-nodes
   breathing in and out along their edges, while the .nodo-graph wrapper
   gently rotates the whole orbit around the upright face. The static geometry never
   changes, so Nodo reads the same at 36px in the hero and 118px in the
   dock: big central node, four bold satellites, nothing else. */
/* Presentation-attribute fallbacks (light-theme tokens) on every part, plus
   intrinsic width/height, are defence in depth: if a returning browser pairs
   fresh JS with a stale cached styles.css that predates the .nodo-* classes,
   Nodo still renders coloured at a sane size instead of a black silhouette
   blown up over the hero. CSS classes override these attributes whenever the
   stylesheet is current (dark theme, animation, placement sizing). Face and
   extras opacity is set per state here for the same reason; CSS re-asserts it. */
export function mascotSVG(state,size){
  if(MASCOT_STATES.indexOf(state)<0)state="idle";
  var px=(size>0?size:118);
  function face(s){return state===s?' opacity="1"':' opacity="0"';}
  return '<svg class="mascot-art nodo nodo-'+state+'" viewBox="0 0 140 140" width="'+px+'" height="'+px+'" focusable="false" aria-hidden="true">'+
    '<ellipse class="mascot-shadow" cx="70" cy="126" rx="32" ry="5.5" fill="#15202b" opacity="0.08"/>'+
    '<g class="nodo-body">'+
      /* Spokes first (under the central node), arrowheads pointing out to
         each satellite: requests flowing from Nodo to the rest of the
         system. Each arrowhead is a symmetric triangle centred exactly on
         its edge line, tip at the satellite's rim, base clear of the
         central node even at full pulse squeeze. Each satellite has a
         white core, like a status light. */
      '<g class="nodo-graph">'+
        '<g class="nodo-spoke nodo-spoke-a">'+
          '<path class="nodo-edge" d="M70 72L27 31" fill="none" stroke="#0b559c" stroke-width="4.5" stroke-linecap="round"/><path class="nodo-arrow" d="M33.5 37.2L44 40L36.8 47.5z" fill="#0d9488"/>'+
          '<g class="nodo-sat nodo-sat-a"><circle class="nodo-sat-gold" cx="27" cy="31" r="11" fill="#e9a100" stroke="#0b559c" stroke-width="3.5"/><circle class="nodo-sat-core" cx="27" cy="31" r="3.6" fill="#ffffff"/></g>'+
        '</g>'+
        '<g class="nodo-spoke nodo-spoke-b">'+
          '<path class="nodo-edge" d="M70 72L115 25" fill="none" stroke="#0b559c" stroke-width="4.5" stroke-linecap="round"/><path class="nodo-arrow" d="M110.2 30.1L107.3 40.5L99.8 33.3z" fill="#0d9488"/>'+
          '<g class="nodo-sat nodo-sat-b"><circle class="nodo-sat-teal" cx="115" cy="25" r="9" fill="#0d9488" stroke="#0b559c" stroke-width="3.5"/><circle class="nodo-sat-core" cx="115" cy="25" r="3" fill="#ffffff"/></g>'+
        '</g>'+
        '<g class="nodo-spoke nodo-spoke-c">'+
          '<path class="nodo-edge" d="M70 72L117 111" fill="none" stroke="#0b559c" stroke-width="4.5" stroke-linecap="round"/><path class="nodo-arrow" d="M109.3 104.6L98.7 102.5L105.3 94.5z" fill="#0d9488"/>'+
          '<g class="nodo-sat nodo-sat-c"><circle class="nodo-sat-blue" cx="117" cy="111" r="12" fill="#1478d4" stroke="#0b559c" stroke-width="3.5"/><circle class="nodo-sat-core" cx="117" cy="111" r="4" fill="#ffffff"/></g>'+
        '</g>'+
        '<g class="nodo-spoke nodo-spoke-d">'+
          '<path class="nodo-edge" d="M70 72L25 113" fill="none" stroke="#0b559c" stroke-width="4.5" stroke-linecap="round"/><path class="nodo-arrow" d="M29.8 108.6L33.3 98.4L40.3 106.1z" fill="#0d9488"/>'+
          '<g class="nodo-sat nodo-sat-d"><circle class="nodo-sat-sky" cx="25" cy="113" r="8.5" fill="#5aaeff" stroke="#0b559c" stroke-width="3.5"/><circle class="nodo-sat-core" cx="25" cy="113" r="2.8" fill="#ffffff"/></g>'+
        '</g>'+
      '</g>'+
      /* The central node: pale in both themes so the face always reads,
         with a dashed orbit ring inside. */
      '<circle class="nodo-node" cx="70" cy="72" r="34" fill="#e8f3fd" stroke="#0b559c" stroke-width="4.5"/>'+
      '<circle class="nodo-orbit" cx="70" cy="72" r="26.5" fill="none" stroke="#0d9488" stroke-width="3" stroke-dasharray="2.5 6.5" stroke-linecap="round" opacity="0.65"/>'+
      '<circle class="nodo-cheek" cx="49" cy="81" r="4.6" fill="#ff8a8a" opacity="0.45"/>'+
      '<circle class="nodo-cheek" cx="91" cy="81" r="4.6" fill="#ff8a8a" opacity="0.45"/>'+
      /* Faces. */
      '<g class="nodo-face nodo-face-idle"'+face("idle")+'>'+
        '<circle class="nodo-eye" cx="59" cy="70" r="4.6" fill="#15202b"/><circle class="nodo-eye" cx="81" cy="70" r="4.6" fill="#15202b"/>'+
        '<circle class="nodo-glint" cx="60.6" cy="68.4" r="1.5" fill="#ffffff"/><circle class="nodo-glint" cx="82.6" cy="68.4" r="1.5" fill="#ffffff"/>'+
        '<path class="nodo-line" d="M63 80q7 5.5 14 0" fill="none" stroke="#15202b" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'+
      '</g>'+
      '<g class="nodo-face nodo-face-good"'+face("good")+'>'+
        '<path class="nodo-line" d="M52 71q7-9 14 0M74 71q7-9 14 0" fill="none" stroke="#15202b" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'+
        '<path class="nodo-mouth-open" d="M62 79q8 9.5 16 0q-1.8 8.5-8 8.5t-8-8.5z" fill="#15202b"/>'+
      '</g>'+
      '<g class="nodo-face nodo-face-bad"'+face("bad")+'>'+
        '<path class="nodo-line" d="M52 65q6-4 13 0M88 65q-6-4-13 0" fill="none" stroke="#15202b" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'+
        '<path class="nodo-line" d="M53 74q6 6 12 0M75 74q6 6 12 0" fill="none" stroke="#15202b" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'+
        '<path class="nodo-line" d="M62 87q4-4.6 8 0t8 0" fill="none" stroke="#15202b" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'+
      '</g>'+
      '<g class="nodo-face nodo-face-think"'+face("think")+'>'+
        '<path class="nodo-line" d="M51 62q7-4 14-1M75 64q6-2 12 1" fill="none" stroke="#15202b" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'+
        '<circle class="nodo-eye" cx="62" cy="69" r="4.4" fill="#15202b"/><circle class="nodo-eye" cx="84" cy="69" r="4.4" fill="#15202b"/>'+
        '<circle class="nodo-glint" cx="63.6" cy="67.4" r="1.4" fill="#ffffff"/><circle class="nodo-glint" cx="85.6" cy="67.4" r="1.4" fill="#ffffff"/>'+
        '<circle class="nodo-mouth-o" cx="70" cy="82" r="3.6" fill="none" stroke="#15202b" stroke-width="2.8"/>'+
      '</g>'+
      '<path class="nodo-sweat nodo-only-bad" d="M104 44q6.5 9.5 0 13.5q-6.5-4 0-13.5z" fill="#5aaeff"'+face("bad")+'/>'+
      '<g class="nodo-spark nodo-only-good" fill="#e9a100"'+face("good")+'>'+
        '<path d="M70 12q1.2 5 6 6q-4.8 1-6 6q-1.2-5-6-6q4.8-1 6-6z"/>'+
        '<path d="M14 66q1 4.2 5 5.2q-4 1-5 5.2q-1-4.2-5-5.2q4-1 5-5.2z"/>'+
        '<path d="M128 64q1 4.2 5 5.2q-4 1-5 5.2q-1-4.2-5-5.2q4-1 5-5.2z"/>'+
      '</g>'+
      '<g class="nodo-thought nodo-only-think"'+face("think")+'>'+
        '<circle cx="94" cy="34" r="3" fill="#ffffff" stroke="#c0ccd9" stroke-width="2"/><circle cx="101" cy="25" r="4.2" fill="#ffffff" stroke="#c0ccd9" stroke-width="2"/><circle cx="95" cy="14" r="5.8" fill="#ffffff" stroke="#c0ccd9" stroke-width="2"/>'+
      '</g>'+
    '</g>'+
  '</svg>';
}
export var MASCOT_SVG=mascotSVG("idle");

/* Inline placement (hero, studio, search): decorative, sized by CSS class. */
var INLINE_SIZES={"hero-nodo":76,"studio-nodo":54,"find-nodo":52};
export function inlineMascot(state,cls){
  return '<span class="mascot-inline '+(cls||"")+'" aria-hidden="true">'+mascotSVG(state,INLINE_SIZES[cls]||76)+'</span>';
}

export function mascotHide(){
  if(session.mascotTimer){clearTimeout(session.mascotTimer);session.mascotTimer=null;}
  var slot=document.getElementById("mascot-slot"),inner=document.getElementById("mascot-inner");
  if(slot)slot.classList.remove("in","out");
  if(inner){inner.classList.remove("good","bad");inner.innerHTML=MASCOT_SVG;}
}
/* Failures always get Nodo. Wins are a surprise: MASCOT_SUCCESS_CHANCE of the
   time, unless `force` (the lesson's last quiz step) guarantees the pop. */
export function mascotReact(ok,force){
  if(ok&&!force&&Math.random()>=MASCOT_SUCCESS_CHANCE)return;
  var slot=document.getElementById("mascot-slot"),inner=document.getElementById("mascot-inner");
  if(!slot||!inner)return;
  mascotHide();
  void slot.offsetWidth;
  inner.innerHTML=mascotSVG(ok?"good":"bad");
  inner.classList.add(ok?"good":"bad");
  slot.classList.add("in");
  session.mascotTimer=setTimeout(function(){slot.classList.remove("in");slot.classList.add("out");session.mascotTimer=null;},ok?2400:2600);
}
export function resultMascot(cls){
  var state=cls==="good"?"good":(cls==="bad"?"bad":"idle");
  return '<div class="mascot-inner '+cls+' result-mascot" aria-hidden="true">'+mascotSVG(state)+'</div>';
}
