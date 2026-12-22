/* ============================================================
   Boxes & Arrows — app (bootstrap + orchestration)
   A mobile-first, boxes-and-arrows rendering of the system
   design course, with Duolingo-style quiz checkpoints, XP,
   hearts, streaks and a spaced Review mode.
   Data lives in course*.js (COURSE_UNITS / COURSE_LESSONS /
   QUIZ_BANK), loaded as classic globals before this module entry.
   ============================================================ */
import {loadTheme, saveTheme, exportState, importState} from "./storage.js";
import {bindEvents} from "./interactions.js";
import {renderResult} from "./render/result.js";
import {goNext, goPrev, startReview, answer, predict, revealPredict} from "./quiz.js";
import {startLesson, startExam, renderStep, toggleTermPopover, closeTermPopover} from "./render/lesson.js";
import {renderHome, pulseResumeRow} from "./render/home.js";
import {MASCOT_SVG} from "./render/mascot.js";
import {openStudio, studioOp, studioInput, studioKey, studioNote, studioUnlocked} from "./studio-run.js";
import {renderStudio, briefById} from "./render/studio.js";
import {renderCanvas} from "./render/canvas.js";
import {openCanvas, canvasOp, canvasInput, canvasLabel, canvasKey, canvasDragDone} from "./canvas-run.js";
import {renderNapkin} from "./render/napkin.js";
import {openNapkin, napkinOp, napkinInput} from "./napkin-run.js";
import {renderSaved} from "./render/saved.js";
import {openSaved, savedOp, savedNoteInput, savedFilterInput} from "./saved-run.js";
import {renderFind, findResultsHTML} from "./render/find.js";
import {UNITS, session, nextLesson, dayKey, lessonUnit, unitUnlocked, byId} from "./state.js";
import {parseRoute, buildRoute, resolveRoute, routeTitle, slugifyTerm} from "./router.js";
import {GLOSSARY} from "./glossary.js";
import {copyDeepLink} from "./util.js";

/* The app owns the reader's scroll position: boot lands instantly on the resume
   row. If the browser restores the pre-reload offset afterwards, that landing is
   silently undone — there is no animation left to win over restoration — so opt
   out before anything renders. */
try{history.scrollRestoration="manual";}catch(e){}

/* ---------- splash handover ----------
   The splash is what paints first; this hands over to the rendered view. Registered
   before anything that can throw, so a failure partway through init still clears it
   (window error handler + hard cap) instead of leaving it on a blank page. Reduced
   motion swaps instantly: no pulse, no fade. */
var splashEl=document.getElementById("splash");
var splashDone=false;
var SPLASH_MIN=1200, SPLASH_CAP=2500;
function splashNow(){return (window.performance&&typeof performance.now==="function")?performance.now():Date.now();}
var splashT0=splashNow();
function splashReduced(){return !!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);}
function killSplash(){
  if(splashDone)return;splashDone=true;
  pulseResumeRow();
  var el=splashEl;if(!el)return;
  if(splashReduced()){
    if(el.parentNode)el.parentNode.removeChild(el);
    return;
  }
  try{el.classList.add("gone");}catch(e){}
  setTimeout(function(){if(el.parentNode)el.parentNode.removeChild(el);},420);
}
window.addEventListener("error",killSplash);
setTimeout(killSplash,Math.max(0,SPLASH_CAP-splashT0));
window.addEventListener("load",function(){setTimeout(killSplash,Math.max(0,SPLASH_CAP-(splashNow()-splashT0)));});
function revealApp(){
  if(splashDone)return;
  var wait=splashReduced()?0:Math.max(0,SPLASH_MIN-(splashNow()-splashT0));
  setTimeout(killSplash,wait);
}

var app=document.getElementById("app");
var mascotInner=document.getElementById("mascot-inner");
if(mascotInner)mascotInner.innerHTML=MASCOT_SVG;

function exportProgress(){
  var data=exportState(null,UNITS);
  var url=URL.createObjectURL(new Blob([data],{type:"application/json"}));
  var a=document.createElement("a");a.href=url;a.download="boxes-and-arrows-progress.json";
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(url);},1000);
}
function importProgress(){
  var inp=document.createElement("input");
  inp.type="file";inp.accept="application/json,.json";
  inp.addEventListener("change",function(){
    var f=inp.files&&inp.files[0];if(!f)return;
    f.text().then(function(text){
      if(!window.confirm("Replace all current lessons, quiz answers, exam results, canvas designs, napkin-math assumptions, bookmarks and notes with this export? The old state is kept in a backup key."))return;
      var r=importState(null,text,UNITS,dayKey());
      if(!r.ok){session.notice=r.error;session.focusIntent="notice";renderHome();return;}
      location.reload();
    });
  });
  inp.click();
}

/* ---------- theme ---------- */
function applyTheme(t){
  if(t==="dark")document.documentElement.setAttribute("data-theme","dark");
  else if(t==="light")document.documentElement.setAttribute("data-theme","light");
  else document.documentElement.removeAttribute("data-theme");
}
function initTheme(){
  var t=loadTheme(null);
  applyTheme(t);
  return t;
}
session.theme=initTheme();
function rerender(){
  if(session.view==="lesson")renderStep();
  else if(session.view==="result"){if(session.lastResult)renderResult(session.lastResult);else renderHome();}
  else if(session.view==="studio")renderStudio();
  else if(session.view==="canvas")renderCanvas({keepScroll:true});
  else if(session.view==="napkin")renderNapkin({keepScroll:true});
  else if(session.view==="saved")renderSaved({keepScroll:true});
  else if(session.view==="find")renderFind();
  else if(session.view==="reviewdone")renderReviewDone();
  else renderHome({keepScroll:true});
}
function toggleTheme(){
  var cur=document.documentElement.getAttribute("data-theme");
  var next=(cur==="dark")?"light":"dark";
  session.theme=next;applyTheme(next);
  saveTheme(null,next);
  session.focusIntent="theme";
  rerender();
}

/* ---------- deep links (R15) ----------
   Hash routing: in-app navigation pushes the route, Back/Forward and
   cold loads apply it. router.js decides what a hash may open —
   locked lessons/units/exams/briefs land on the course map with a
   notice, never on the content. Titles follow the route. */
function briefList(){
  var list=(typeof STUDIO_BRIEFS!=="undefined")?STUDIO_BRIEFS.slice():[];
  if(typeof STUDIO_BLANK!=="undefined")list.push(STUDIO_BLANK);
  return list.map(function(b){
    return {id:b.id,title:b.title,unlocked:studioUnlocked(b),
      lockNotice:b.blank?"Pass the Whole Systems section exam to open this brief."
        :"Finish the lesson “"+(byId(b.after)?byId(b.after).title:b.after)+"” to open this brief."};
  });
}
function routeCtx(){
  return {units:UNITS,unitUnlocked:unitUnlocked,glossary:GLOSSARY,briefs:briefList(),
    lessonTitle:function(id){var L=byId(id);return L?L.title:null;}};
}
function syncRoute(route,replace,state,title){
  var hash=buildRoute(route);
  session.route=hash;
  if(title)document.title=title;
  try{
    if(location.hash!==hash){
      if(replace)history.replaceState(state||null,"",hash);
      else history.pushState(state||null,"",hash);
    }else if(state)history.replaceState(state,"",hash);
  }catch(e){}
}
function applyAction(action,opt){
  opt=opt||{};
  document.title=routeTitle(action);
  session.findTerm=null;
  switch(action.type){
    case "lesson":
      session.notice="";startLesson(action.id,action.ui);
      /* 0 hearts diverts to Review inside startLesson: keep the URL honest. */
      if(session.curId==="__review__")syncRoute({name:"review"},true,null,routeTitle({type:"review"}));
      break;
    case "unit":
      session.notice="";renderHome({scrollUnit:action.ui,boot:!!opt.boot});break;
    case "exam":
      session.notice="";startExam(action.ui,!!opt.place);
      if(session.view==="home")syncRoute({name:"unit",id:UNITS[action.ui].id},true);
      break;
    case "glossary":
      session.notice="";
      session.findQuery=action.term?action.term.t:"";
      session.findTerm=action.term?slugifyTerm(action.term.t):null;
      renderFind();break;
    case "search":
      session.notice="";session.findQuery=action.query||"";renderFind();break;
    case "studio":
      session.notice="";renderHome({scrollStudio:true,boot:!!opt.boot});break;
    case "brief":
      session.notice="";openStudio(action.id);break;
    case "canvas": {
      var opened=openCanvas(action.share);
      /* A shared design keeps its URL (reload reopens the same draft);
         a malformed payload normalises to the plain canvas route. */
      if(opened==="bad-share")
        syncRoute({name:"canvas"},true,null,routeTitle({type:"canvas"}));
      break;
    }
    case "napkin": {
      /* A shared estimate keeps its URL; a malformed payload lands on
         the saved assumptions with the notice openNapkin set. */
      session.notice="";var napkinOpened=openNapkin(action.share);
      if(napkinOpened==="bad-share")
        syncRoute({name:"napkin"},true,null,routeTitle({type:"napkin"}));
      break;
    }
    case "saved":
      session.notice="";openSaved();break;
    case "review":
      session.notice="";startReview();
      if(session.view==="home")syncRoute({name:"home"},true,null,routeTitle({type:"home"}));
      break;
    case "locked":
      /* Keep the original hash (no syncRoute): the link still names the
         destination, so copying it shares the lesson and reloading it
         after unlocking opens the content. The title names it too. */
      session.notice=action.notice;session.focusIntent="notice";
      renderHome(action.studio?{scrollStudio:true,boot:!!opt.boot}
        :(action.ui>=0?{scrollUnit:action.ui,boot:!!opt.boot}:{boot:!!opt.boot}));
      break;
    case "unknown":
      session.notice="That link doesn't match anything in the course, so you're back on the course map.";
      session.focusIntent="notice";
      syncRoute({name:"home"},true,null,routeTitle({type:"home"}));
      /* Land at the top, not the resume row: the notice lives there and
         must be the first thing read. */
      renderHome({boot:!!opt.boot});break;
    default: /* home */
      if(!opt.keepNotice)session.notice="";
      renderHome({resume:true,boot:!!opt.boot});
  }
}
function applyRouteFromHash(boot){
  var route=parseRoute(location.hash);
  session.route=buildRoute(route);
  var state=null;
  try{state=history.state;}catch(e){}
  applyAction(resolveRoute(route,routeCtx()),{boot:!!boot,place:!!(state&&state.place)});
}
window.addEventListener("hashchange",function(){applyRouteFromHash(false);});

/* In-app navigation helpers: perform, then push the route that
   describes where the learner actually landed. */
function goHome(){
  session.notice="";session.focusIntent="resume";
  renderHome({resume:true});
  syncRoute({name:"home"},false,null,routeTitle({type:"home"}));
}
function goLesson(id,ui){
  startLesson(id,ui);
  if(session.view==="lesson"&&session.curId===id){
    var L=byId(id);
    syncRoute({name:"lesson",id:id},false,null,
      routeTitle({type:"lesson",title:L?L.title:null}));
  }else if(session.curId==="__review__"&&session.view==="lesson"){
    syncRoute({name:"review"},false,null,routeTitle({type:"review"}));
  }else{
    /* Locked: land on the unit with the notice startLesson set. */
    syncRoute(ui>=0&&UNITS[ui]?{name:"unit",id:UNITS[ui].id}:{name:"home"},
      false,null,routeTitle({type:"home"}));
  }
}
function goReview(){
  session.notice="";startReview();
  if(session.view==="lesson")syncRoute({name:"review"},false,null,routeTitle({type:"review"}));
}
function goExam(ui,place){
  session.notice="";startExam(ui,place);
  if(session.view==="lesson"){
    syncRoute({name:"exam",id:UNITS[ui].id},false,place?{place:true}:null,
      routeTitle({type:"exam",title:UNITS[ui].title}));
  }
}
function goFind(){
  session.notice="";session.findTerm=null;renderFind();
  syncRoute({name:"search",query:session.findQuery||""},false,null,
    routeTitle({type:"search",query:session.findQuery||""}));
}
function goCanvas(){
  session.notice="";openCanvas();
  syncRoute({name:"canvas"},false,null,routeTitle({type:"canvas"}));
}
function goNapkin(){
  session.notice="";openNapkin();
  syncRoute({name:"napkin"},false,null,routeTitle({type:"napkin"}));
}
function goSaved(){
  session.notice="";openSaved();
  syncRoute({name:"saved"},false,null,routeTitle({type:"saved"}));
}
function goStudio(id){
  openStudio(id);
  if(session.view==="studio"){
    var b=briefById(id);
    syncRoute({name:"studio",id:id},false,null,
      routeTitle({type:"brief",title:b?b.title:null}));
  }else{
    syncRoute({name:"studio"},false,null,routeTitle({type:"studio"}));
  }
}

/* ---------- wire the view to its events ---------- */
session.canvasDragDone=canvasDragDone;
bindEvents(app, {
  theme: toggleTheme,
  dismiss: function(){session.notice="";session.focusIntent="main";rerender();},
  home: goHome,
  continue: function(){var n=nextLesson();if(n)goLesson(n.id,n.ui);},
  review: goReview,
  open: goLesson,
  exam: function(ui){goExam(ui,false);},
  answer: answer,
  predict: predict,
  reveal: revealPredict,
  next: function(){
    goNext();
    /* Finishing swaps the view under the same route: result keeps the
       lesson/exam/review hash (reload restarts it, Back leaves), while
       a no-result finish lands home and pushes #/. */
    if(session.view==="result"&&session.lastResult)
      document.title=session.lastResult.title+" · Boxes & Arrows";
    else if(session.view==="home")
      syncRoute({name:"home"},false,null,routeTitle({type:"home"}));
  },
  prev: goPrev,
  find: goFind,
  findQuery: function(v){
    session.findQuery=v;session.findTerm=null;
    var box=document.getElementById("find-results");
    if(box)box.innerHTML=findResultsHTML(v);
    /* Typing replaces, never pushes: one history entry per search visit. */
    syncRoute({name:"search",query:v},true,null,routeTitle({type:"search",query:v}));
  },
  openLesson: function(id){goLesson(id,lessonUnit(id));},
  placeOut: function(ui){goExam(ui,true);},
  term: function(btn){toggleTermPopover(btn);},
  termClose: function(refocus){closeTermPopover(refocus);},
  copyLink: function(route,btn){copyDeepLink(route,btn);},
  studio: function(op,v){
    studioOp(op,v);
    if(session.view==="home")
      syncRoute({name:"home"},false,null,routeTitle({type:"home"}));
  },
  openStudio: goStudio,
  openCanvas: goCanvas,
  openNapkin: goNapkin,
  napkin: napkinOp,
  napkinInput: napkinInput,
  openSaved: goSaved,
  saved: savedOp,
  savedNote: savedNoteInput,
  savedFilter: savedFilterInput,
  canvas: function(op,v,btn){
    canvasOp(op,v,btn);
    /* Saving/discarding a shared draft leaves the share URL behind. */
    if((op==="save-shared"||op==="discard-shared")&&!session.canvasDraft)
      syncRoute({name:"canvas"},true,null,routeTitle({type:"canvas"}));
  },
  canvasInput: canvasInput,
  canvasLabel: canvasLabel,
  canvasKey: canvasKey,
  studioInput: studioInput,
  studioNote: studioNote,
  studioKey: studioKey,
  exportProgress: exportProgress,
  importProgress: importProgress
});

/* Boot from the hash: a cold deep link lands on its view; no hash (or
   #/) keeps the resume landing and normalises the URL to #/. */
if(!location.hash)syncRoute({name:"home"},true,null,routeTitle({type:"home"}));
applyRouteFromHash(true);
/* Initialisation done: fade the splash over the rendered session.view (revealApp caps the
   beat and falls back to the error/load safety nets if anything went wrong). The
   boot landing is already in place; only the row pulse waits for the handover. */
revealApp();
