/* Shared HTML chrome: escaping, icons, top/stat bars, chapter labels and the
   measured sticky-header height. No course or quiz logic lives here. */
import {S, FLAT, session, hearts, xp, doneCount} from "../state.js?v=1";
import {esc} from "../util.js?v=1";
export {esc};

export function ic(n){return'<svg class="ic" aria-hidden="true"><use href="#i-'+n+'"/></svg>';}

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
export function noticeBar(){
  if(!session.notice)return"";
  return'<div class="wrap"><div class="notice" data-act="dismiss" role="status">'+
    ic("bolt")+'<span>'+esc(session.notice)+'</span>'+ic("close")+'</div></div>';
}

/* ---------- labels ---------- */
var CH={problem:"Problem",solution:"Solution",technique:"Technique",tradeoff:"Trade-off",insight:"Insight",recap:"Recap",setup:"Setup",tip:"Tip",quiz:"Quick check"};
var CHICON={problem:"flag",solution:"check",technique:"plug",tradeoff:"layers",insight:"bolt",recap:"route",setup:"boxes",tip:"bolt",quiz:"bolt"};
export function chLabel(k){return CH[k]||"Note";}
export function chIcon(k){return CHICON[k]||"boxes";}

