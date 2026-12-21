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
import {openStudio, studioOp, studioInput, studioKey, studioNote} from "./studio-run.js";
import {renderStudio} from "./render/studio.js";
import {renderFind, findResultsHTML} from "./render/find.js";
import {UNITS, session, nextLesson, dayKey, lessonUnit} from "./state.js";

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
      if(!window.confirm("Replace all current lessons, quiz answers and exam results with this export? The old state is kept in a backup key."))return;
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

/* ---------- wire the view to its events ---------- */
bindEvents(app, {
  theme: toggleTheme,
  dismiss: function(){session.notice="";session.focusIntent="main";rerender();},
  home: function(){session.notice="";session.focusIntent="resume";renderHome({resume:true});},
  continue: function(){var n=nextLesson();if(n)startLesson(n.id,n.ui);},
  review: function(){session.notice="";startReview();},
  open: function(id,ui){startLesson(id,ui);},
  exam: function(ui){session.notice="";startExam(ui);},
  answer: answer,
  predict: predict,
  reveal: revealPredict,
  next: goNext,
  prev: goPrev,
  find: function(){session.notice="";renderFind();},
  findQuery: function(v){
    session.findQuery=v;
    var box=document.getElementById("find-results");
    if(box)box.innerHTML=findResultsHTML(v);
  },
  openLesson: function(id){startLesson(id,lessonUnit(id));},
  placeOut: function(ui){session.notice="";startExam(ui,true);},
  term: function(btn){toggleTermPopover(btn);},
  termClose: function(refocus){closeTermPopover(refocus);},
  studio: studioOp,
  openStudio: openStudio,
  studioInput: studioInput,
  studioNote: studioNote,
  studioKey: studioKey,
  exportProgress: exportProgress,
  importProgress: importProgress
});

renderHome({resume:true,boot:true});
/* Initialisation done: fade the splash over the rendered session.view (revealApp caps the
   beat and falls back to the error/load safety nets if anything went wrong). The
   boot landing is already in place; only the row pulse waits for the handover. */
revealApp();
