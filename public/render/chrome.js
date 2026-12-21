/* Shared HTML chrome: escaping, icons, top/stat bars, chapter labels and the
   measured sticky-header height. No course or quiz logic lives here. */
import {S, FLAT, session, hearts, xp, doneCount, resumeTarget} from "../state.js";
import {esc} from "../util.js";
export {esc};

export function ic(n){return'<svg class="ic" aria-hidden="true"><use href="#i-'+n+'"/></svg>';}

/* §2 focus restoration. Call after innerHTML replacement and after
   measureTop()/scrollTo(), with preventScroll so the existing scroll behaviour
   is untouched. session.focusIntent is a one-shot override set by transitions
   that need a specific target (answer feedback, notice, theme, resume row). */
export function focusAfterRender(fallback){
  var want=session.focusIntent||fallback||"",el=null;
  session.focusIntent="";
  if(want==="theme")el=document.querySelector('[data-act="theme"]');
  else if(want==="notice")el=document.querySelector(".notice");
  else if(want==="feedback")el=document.querySelector(".q-fb");
  else if(want==="quiz")el=document.querySelector(".q-q");
  else if(want==="title")el=document.querySelector(".ltitle");
  else if(want==="result")el=document.querySelector(".resultcard h1.ltitle");
  else if(want==="resume"){
    var id=resumeTarget();
    el=(id?document.querySelector('[data-act="open"][data-id="'+id+'"]'):null)||document.querySelector(".hero h1");
  }else if(want==="main")el=document.querySelector(".lbody h1")||document.querySelector(".hero h1");
  if(!el)return;
  if(el.tabIndex<0)el.setAttribute("tabindex","-1");
  try{el.focus({preventScroll:true});}catch(e){el.focus();}
  if(want==="feedback")revealFeedback(el);
}

/* On phones the answer feedback starts below the fold, under the fixed action bar.
   Scroll just far enough to show it, but never so far that its top slides under the
   sticky bars. Smooth unless the learner prefers reduced motion. */
function revealFeedback(el){
  var r=el.getBoundingClientRect(),foot=document.querySelector(".lfoot");
  var bottomLimit=window.innerHeight-(foot?foot.offsetHeight:0)-12;
  var lh=document.querySelector(".lhead");
  var topLimit=(lh?lh.getBoundingClientRect().bottom:0)+8;
  var dy=Math.min(r.bottom-bottomLimit,r.top-topLimit);
  if(dy<=1)return;
  var reduced=!!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  window.scrollBy({top:dy,behavior:reduced?"auto":"smooth"});
}

/* The top bar's height isn't a constant (brand wraps, stats reflow), so measure it
   into --top-h and let .lhead stack under it instead of painting over the stats. */
export function measureTop(){
  var t=document.querySelector(".top");
  if(t)document.documentElement.style.setProperty("--top-h",t.offsetHeight+"px");
}
/* ---------- shared chrome ---------- */
export function topBar(){
  var t=document.documentElement.getAttribute("data-theme");
  var icon=(t==="dark")?"sun":"moon";
  return'<div class="top"><div class="wrap topin">'+
    '<div class="brand" role="img" aria-label="Boxes and Arrows"><span class="mark"><svg class="ic"><use href="#i-boxes"/></svg></span>'+
    '<span>Boxes &amp; Arrows<small>system design</small></span></div>'+
    '<span class="stat s-streak" title="Day streak">'+ic("flame")+(S.streak||0)+'</span>'+
    '<span class="stat s-heart" title="Hearts">'+ic("heart")+hearts()+'</span>'+
    '<span class="stat s-xp" title="XP">'+ic("star")+xp()+'</span>'+
    '<span class="stat s-done" title="Lessons complete">'+ic("check")+doneCount()+'/'+FLAT.length+'</span>'+
    '<button class="iconbtn" data-act="theme" aria-label="Toggle colour theme">'+ic(icon)+'</button>'+
  '</div></div>';
}
export function noticeBar(inline){
  if(!session.notice)return"";
  /* `inline` drops the page-level wrap so the home map can place the
     notice directly above the unit/studio section a deep link landed
     on — otherwise it sits at the very top, off-screen after the
     scroll to that section. */
  var bar='<div class="notice'+(inline?" route-notice":"")+'" data-act="dismiss" role="status">'+
    ic("bolt")+'<span>'+esc(session.notice)+'</span>'+ic("close")+'</div>';
  return inline?bar:'<div class="wrap">'+bar+'</div>';
}

/* ---------- labels ---------- */
var CH={problem:"Problem",solution:"Solution",technique:"Technique",tradeoff:"Trade-off",insight:"Insight",recap:"Recap",setup:"Setup",tip:"Tip",quiz:"Quick check"};
var CHICON={problem:"flag",solution:"check",technique:"plug",tradeoff:"layers",insight:"bolt",recap:"route",setup:"boxes",tip:"bolt",quiz:"bolt"};
export function chLabel(k){return CH[k]||"Note";}
export function chIcon(k){return CHICON[k]||"boxes";}
