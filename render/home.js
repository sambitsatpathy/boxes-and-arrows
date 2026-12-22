/* Course map, exam bands, resume scrolling and the home view. */
import {UNITS, LESSONS, FLAT, S, session, doneCount, hearts, byId, nextLesson,
  firstLockedUnit, unitUnlocked, unitExamPassed, examCount, resumeTarget, reviewDue} from "../state.js";
import {esc, ic, topBar, noticeBar, measureTop, focusAfterRender} from "./chrome.js";
import {mascotHide, inlineMascot} from "./mascot.js";
import {isBookmarked, noteFor, savedCounts} from "../saved.js";

/* ---------- home ---------- */
function examBand(ui){
  var u=UNITS[ui],unlocked=unitUnlocked(ui),passed=unitExamPassed(ui);
  var n=examCount(ui);
  var h='<div class="examband'+(unlocked?"":" locked")+'" style="--uc:var(--u'+(ui+1)+')"><div class="eb-in">';
  if(!unlocked){
    h+='<div class="eb-txt"><b>Section locked</b><span>Pass the previous exam, or test out of it now</span></div>';
    if(ui>0&&examCount(ui)>0)h+='<button class="btn ghost eb-btn" data-act="placeout" data-ui="'+ui+'">'+ic("flag")+'Test out</button>';
  }else{
    h+='<div class="eb-txt"><b>Section exam'+(passed?' · passed':'')+'</b><span>'+n+' question'+(n===1?"":"s")+' · pass at 70%</span></div>';
    h+='<button class="btn eb-btn" data-act="exam" data-ui="'+ui+'">'+ic(passed?"route":"flag")+(passed?"Retake":"Start exam")+'</button>';
  }
  return h+'</div></div>';
}
/* ---------- resume scrolling ---------- */
/* The home map can be long, so a fresh render picks up where the reader left off.
   Only a real, still-present lesson whose section is unlocked counts as "last viewed";
   anything stale falls back to the Continue target. Callers opt in with
   renderHome({resume:true}) so rerender() — the theme toggle, a dismissed notice —
   never yanks the page. scrollIntoView moves the viewport only; focus and the tab
   order stay untouched. */
/* resumeRow: boot target, pulsed once when the splash hands over */
function reduceMotion(){return !!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);}
function scrollToResume(boot){
  var id=resumeTarget();
  var row=id?app.querySelector('[data-act="open"][data-id="'+id+'"]'):null;
  session.resumeRow=null;
  if(row){
    /* The boot render sits behind the opaque splash: a smooth scroll there is
       motion nobody sees and may still be running when the overlay is removed.
       Land instantly and mark the row for a one-shot cue at handover instead.
       Later Home/Escape renders keep their visible smooth scroll. */
    row.scrollIntoView({block:"center",behavior:(boot||reduceMotion())?"auto":"smooth"});
    if(boot)session.resumeRow=row;
  }else window.scrollTo(0,0);
}
export function pulseResumeRow(){
  var row=session.resumeRow;session.resumeRow=null;
  if(!row||!row.isConnected||reduceMotion())return;
  row.classList.add("resume-here");
  setTimeout(function(){row.classList.remove("resume-here");},1400);
}

export function renderHome(opt){
  opt=opt||{};
  session.view="home";mascotHide();
  var dc=doneCount(),pct=Math.round(dc/FLAT.length*100);
  var nxt=nextLesson();
  var lockedUi=firstLockedUnit();
  /* A route notice (locked deep link) belongs next to the section the
     link scrolled to, not at the top of the page where the scroll
     leaves it off-screen. renderHome places it there below. */
  var noticeAtTarget=!!session.notice&&(opt.scrollUnit!=null||!!opt.scrollStudio);
  var h=topBar()+(noticeAtTarget?"":noticeBar())+'<div class="wrap hero">'+
    '<div class="hero-top"><div class="hero-copy"><span class="eyebrow">A system design course</span>'+
    '<h1>Learn how systems really work.</h1>'+
    '<p>'+Object.keys(LESSONS).length+' step-by-step lessons with quick-check quizzes, from a single request to whole systems, drawn as boxes and arrows.</p></div>'+
    inlineMascot("idle","hero-nodo")+'</div>'+
    '<div class="progress"><div class="row"><span class="small">Your progress</span><b>'+dc+' / '+FLAT.length+' lessons</b></div>'+
    '<div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><i style="width:'+pct+'%"></i></div></div>';
  if(nxt){
    if(hearts()<=0){
      h+='<button class="btn wide" data-act="review">'+ic("flame")+' Review to refill hearts</button>';
    }else{
      h+='<button class="btn wide" data-act="continue">'+ic("next")+' Continue: '+esc(byId(nxt.id).title)+'</button>';
    }
  }else if(lockedUi>0){
    h+='<button class="btn wide" data-act="exam" data-ui="'+(lockedUi-1)+'">'+ic("flag")+' Take the '+esc(UNITS[lockedUi-1].title)+' exam to unlock '+esc(UNITS[lockedUi].title)+'</button>';
  }else{
    h+='<p class="small">Course complete. Replay any lesson or review to keep it sharp.</p>';
  }
  var due=reviewDue();
  h+='<button class="btn ghost wide" data-act="find">'+ic("eye")+' Search and glossary</button>';
  h+='<button class="btn ghost wide" data-act="review">'+ic("flame")+' Review'+
    (due?'<span class="duechip" aria-label="'+due+' questions due">'+due+' due</span>':'')+'</button>';
  var savedN=savedCounts(S.saved),savedTotal=savedN.bookmarks+savedN.notes;
  h+='<button class="btn ghost wide" data-act="opensaved">'+ic("bookmark")+' Saved'+
    (savedTotal?'<span class="duechip" aria-label="'+savedN.bookmarks+' bookmark'+(savedN.bookmarks===1?"":"s")+' and '+savedN.notes+' note'+(savedN.notes===1?"":"s")+'">'+
      savedN.bookmarks+' bookmark'+(savedN.bookmarks===1?"":"s")+' \u00b7 '+savedN.notes+' note'+(savedN.notes===1?"":"s")+'</span>':'')+'</button>';
  h+='</div>';

  h+='<div class="wrap">';
  UNITS.forEach(function(u,ui){
    var doneU=u.lessons.filter(function(l){return S.done[l.id];}).length;
    var p2=u.lessons.length?Math.round(doneU/u.lessons.length*100):0;
    var unlocked=unitUnlocked(ui),passed=unitExamPassed(ui);
    if(noticeAtTarget&&opt.scrollUnit===ui)h+=noticeBar(true);
    h+='<section class="unit" data-unit="'+esc(u.id)+'" style="--uc:var(--u'+(ui+1)+')">'+
      '<div class="unithd"><span class="num">'+u.num+'</span><h2>'+esc(u.title)+'</h2>'+
      '<span class="bar"><i style="width:'+p2+'%"></i></span><span class="count">'+doneU+'/'+u.lessons.length+'</span>'+
      (passed?'<span class="passchip">'+ic("check")+'</span>':"")+
      (unlocked?"":'<span class="lockchip">'+ic("lock")+'</span>')+'</div>'+
      '<div class="lessons">';
    u.lessons.forEach(function(l,li){
      var L=LESSONS[l.id];
      var done=!!S.done[l.id];
      var isnxt=nxt&&nxt.id===l.id;
      var dis=!unlocked;
      h+='<button class="lrow'+(done?" done":"")+(isnxt?" next":"")+(dis?" locked":"")+'" data-act="open" data-id="'+l.id+'" data-ui="'+ui+'"'+(dis?" disabled":"")+'>'+
        '<span class="idx">'+(li+1)+'</span>'+
        '<span class="tt"><b>'+esc(L.title)+'</b><span>'+L.minutes+' min · '+L.level+' · '+L.steps.length+' steps'+
        (isBookmarked(S.saved,l.id)?' \u00b7 Bookmarked':"")+(noteFor(S.saved,l.id)?' \u00b7 Note':"")+'</span></span>'+
        (dis?ic("lock"):(done?ic("check"):'<svg class="ic caret"><use href="#i-next"/></svg>'))+
      '</button>';
    });
    h+='</div></section>';
    h+=examBand(ui);
  });
  var briefs=(typeof STUDIO_BRIEFS!=="undefined")?STUDIO_BRIEFS:[];
  if(briefs.length){
    if(noticeAtTarget&&opt.scrollStudio)h+=noticeBar(true);
    h+='<section class="unit studio" data-studio="1" style="--uc:var(--u11)"><div class="unithd"><span class="num">Studio</span><h2>Design studio</h2></div>'+
      '<div class="st-intro-row">'+inlineMascot("think","studio-nodo")+'<p class="small st-intro">Nodo is thinking it through with you: apply a lesson to a fresh design, six short stages, checked against a reference.</p></div><div class="lessons">';
    var cvn=(S.canvas&&S.canvas.designs)?S.canvas.designs.length:0;
    h+='<button class="lrow" data-act="opencanvas">'+
      '<span class="idx">'+ic("boxes")+'</span>'+
      '<span class="tt"><b>Free canvas</b><span>'+(cvn?cvn+' saved design'+(cvn===1?"":"s")+' \u00b7 always open':'Draw your own system \u00b7 always open, no score')+'</span></span>'+
      '<svg class="ic caret"><use href="#i-next"/></svg></button>';
    h+='<button class="lrow" data-act="opennapkin">'+
      '<span class="idx">'+ic("chart")+'</span>'+
      '<span class="tt"><b>Napkin math</b><span>Estimate QPS, storage and bandwidth \u00b7 always open, workings shown</span></span>'+
      '<svg class="ic caret"><use href="#i-next"/></svg></button>';
    briefs.forEach(function(b){
      var run=S.studio&&S.studio[b.id],ok=!!S.done[b.after],dis=!ok,fin=!!(run&&run.done);
      var L=byId(b.after);
      h+='<button class="lrow'+(fin?" done":"")+(dis?" locked":"")+'" data-act="openstudio" data-id="'+esc(b.id)+'"'+(dis?" disabled":"")+'>'+
        '<span class="idx">'+ic("boxes")+'</span>'+
        '<span class="tt"><b>'+esc(b.title)+'</b><span>'+(dis?"Opens after \u201c"+esc(L?L.title:b.after)+"\u201d":(fin?"Complete \u00b7 open again to retry":(run?"In progress":"6 stages \u00b7 about 10 min")))+'</span></span>'+
        (dis?ic("lock"):(fin?ic("check"):'<svg class="ic caret"><use href="#i-next"/></svg>'))+
      '</button>';
    });
    if(typeof STUDIO_BLANK!=="undefined"){
      var bl=STUDIO_BLANK,bui=UNITS.findIndex(function(u){return u.id===bl.afterUnit;}),bok=bui>=0&&unitExamPassed(bui);
      var brun=S.studio&&S.studio[bl.id],bfin=!!(brun&&brun.done);
      h+='<button class="lrow'+(bfin?" done":"")+(bok?"":" locked")+'" data-act="openstudio" data-id="'+esc(bl.id)+'"'+(bok?"":" disabled")+'>'+
        '<span class="idx">'+ic("boxes")+'</span>'+
        '<span class="tt"><b>'+esc(bl.title)+'</b><span>'+(bok?(bfin?"Complete \u00b7 open again to retry":(brun?"In progress":"Your own one-line system \u00b7 about 20 min")):"Opens after the \u201c"+esc(UNITS[bui]?UNITS[bui].title:"Whole Systems")+"\u201d exam")+'</span></span>'+
        (bok?(bfin?ic("check"):'<svg class="ic caret"><use href="#i-next"/></svg>'):ic("lock"))+
      '</button>';
    }
    h+='</div></section>';
  }
  h+='</div>';

  h+='<div class="wrap foot"><div class="st-palette"><button class="btn ghost" data-act="export">'+ic("disk")+' Export progress</button><button class="btn ghost" data-act="import">'+ic("disk")+' Import progress</button></div><p class="small">Progress is saved in this browser. Quizzes earn XP; wrong answers cost a heart. Pass each section exam to unlock the next.</p></div>';
  app.innerHTML=h;
  measureTop();
  /* `resume` is true on a fresh home render (initial load, Home, Escape). `boot`
     marks the one behind the splash: it lands instantly and is pulsed at handover.
     `keepScroll` covers rerender() — a theme toggle or dismissed notice — which
     must never yank the page. */
  /* Deep links (R15): land on a unit / the studio section instead of the
     resume row. Same instant-on-boot, smooth-later, pulse-once cue. */
  var target=null;
  if(opt.scrollUnit!=null&&UNITS[opt.scrollUnit])target=app.querySelector('[data-unit="'+UNITS[opt.scrollUnit].id+'"]');
  else if(opt.scrollStudio)target=app.querySelector('[data-studio]');
  if(target){
    /* With a route notice, land on the notice itself (it sits directly
       above the section, clear of the sticky top bar via scroll-margin)
       so the explanation and the highlighted section share the screen. */
    var landing=noticeAtTarget?(app.querySelector(".route-notice")||target):target;
    landing.scrollIntoView({block:"start",behavior:(opt.boot||reduceMotion())?"auto":"smooth"});
    if(opt.boot)session.resumeRow=target.querySelector(".lrow")||target;
    else if(!reduceMotion()){target.classList.add("route-here");setTimeout(function(){target.classList.remove("route-here");},1400);}
  }
  else if(opt.resume)scrollToResume(!!opt.boot);else if(!opt.keepScroll)window.scrollTo(0,0);
  /* Boot deliberately leaves focus alone; the resume scroll and pulse own it. */
  if(!opt.boot)focusAfterRender(opt.resume?"resume":"main");
}
