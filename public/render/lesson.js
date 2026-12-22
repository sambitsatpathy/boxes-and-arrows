/* Lesson/exam setup and step rendering. All view strings stay byte-for-byte
   compatible with the pre-split app; state lives in state.js session. */
import {UNITS, S, session, save, byId, unitOf, unitUnlocked, examPool, hearts, lessonUnit} from "../state.js";
import {esc, ic, topBar, noticeBar, measureTop, chLabel, chIcon, focusAfterRender} from "./chrome.js";
import {mascotHide} from "./mascot.js";
import {renderHome} from "./home.js";
import {quizHTML, predictState, predictHTML, predictFeedbackHTML} from "./quiz-view.js";
import {diagramSVG} from "../diagram.js";
import {startReview} from "../quiz.js";
import {lookupTerm} from "../glossary.js";
import {panelLine, copyDeepLink} from "../util.js";
import {slugifyTerm, buildRoute} from "../router.js";
import {isBookmarked, noteFor, editedLabel, NOTE_MAX} from "../saved.js";

/* Bookmark toggle + lesson note (R20), real lessons only. The note is
   plain text in a textarea: autosaved on input, escaped wherever it
   is shown back, never interpreted as markup. */
export function bookmarkChipHTML(id,title){
  var on=isBookmarked(S.saved,id);
  return '<button type="button" class="chip bookmark-chip'+(on?" is-on":"")+
    '" data-act="saved" data-op="toggle" data-v="'+esc(id)+'" data-title="'+esc(title)+
    '" aria-pressed="'+(on?"true":"false")+'" aria-label="'+
    (on?"Remove bookmark from ":"Bookmark ")+esc(title)+'">'+ic("bookmark")+
    '<span data-bookmark-label>'+(on?"Bookmarked":"Bookmark")+'</span></button>';
}
export function lessonNoteHTML(id){
  var note=noteFor(S.saved,id);
  var text=note?note.text:"";
  return '<details class="lesson-note"'+(note?" open":"")+'>'+
    '<summary>'+ic("chat")+'<span>Your note</span>'+
    (note?'<span class="lesson-note-has">saved</span>':"")+'</summary>'+
    '<label class="st-field"><span>Note on this lesson</span>'+
    '<textarea class="st-in lesson-note-in" data-saved-note="'+esc(id)+'" rows="4" maxlength="'+NOTE_MAX+'" '+
    'placeholder="What clicked, what to revisit, an example of your own…" '+
    'aria-label="Your note on this lesson">'+esc(text)+'</textarea></label>'+
    '<p class="small lesson-note-meta"><span id="saved-note-status">'+
    (note?"Saved · "+esc(editedLabel(note.updated).toLowerCase()):"Not saved yet")+
    '</span> · <span id="saved-note-count">'+text.length+' / '+NOTE_MAX+'</span>'+
    ' · plain text, autosaved in this browser</p></details>';
}

/* ---------- glossary term popover (R13) ---------- */
/* Terms the glossary knows become real buttons; unknown terms keep the plain
   span, visually unchanged. The button carries the canonical glossary title. */
export function decorateTerms(html){
  return String(html).replace(/<span class="term">([\s\S]*?)<\/span>/g,function(m,inner){
    var g=lookupTerm(inner);
    if(!g)return m;
    return '<button type="button" class="term term-btn" data-act="term" data-term="'+esc(g.t)+
      '" aria-haspopup="dialog" aria-expanded="false" aria-label="'+esc(inner.replace(/<[^>]+>/g,""))+
      ': show definition">'+inner+'</button>';
  });
}
export function termPopoverHTML(g){
  var L=byId(g.l),ui=lessonUnit(g.l),ok=!!L&&ui>=0&&unitUnlocked(ui);
  return '<div class="termpop" id="term-pop" role="dialog" aria-label="Definition: '+esc(g.t)+'">'+
    '<div class="termpop-hd"><b>'+esc(g.t)+'</b>'+
    '<button type="button" class="iconbtn termpop-x" data-act="termclose" aria-label="Close definition">'+ic("close")+'</button></div>'+
    '<p>'+esc(g.d)+'</p>'+
    '<button type="button" class="btn ghost termpop-copy" data-act="copylink" data-route="'+
      esc(buildRoute({name:"glossary",slug:slugifyTerm(g.t)}))+'">'+ic("route")+'Copy link</button>'+
    (L?(ok?'<button type="button" class="btn ghost termpop-go" data-act="openlesson" data-id="'+esc(g.l)+'">Learn it in “'+esc(L.title)+'”</button>'
          :'<p class="termpop-locked">Taught in “'+esc(L.title)+'” (locked for now).</p>'):"")+
    '</div>';
}
var termAnchor=null;
export function closeTermPopover(refocus){
  var pop=document.getElementById("term-pop");
  if(pop&&pop.parentNode)pop.parentNode.removeChild(pop);
  if(termAnchor){termAnchor.setAttribute("aria-expanded","false");if(refocus)termAnchor.focus();}
  termAnchor=null;session.termPop=null;
}
export function toggleTermPopover(btn){
  var g=lookupTerm(btn&&btn.dataset?btn.dataset.term:"");
  if(!g)return;
  if(session.termPop===g.t&&document.getElementById("term-pop")){closeTermPopover(true);return;}
  closeTermPopover(false);
  termAnchor=btn;session.termPop=g.t;
  btn.setAttribute("aria-expanded","true");
  var host=document.createElement("div");
  host.innerHTML=termPopoverHTML(g);
  /* Bottom sheet on <body>, not #app: no ancestor can clip or offset the
     fixed card, so it always sits fully above the lesson footer. */
  var pop=host.firstChild;
  document.body.appendChild(pop);
  /* The sheet lives outside #app, so its own buttons need their own routing. */
  pop.addEventListener("click",function(e){
    var b=e.target.closest("[data-act]");if(!b)return;
    if(b.dataset.act==="termclose")closeTermPopover(true);
    else if(b.dataset.act==="copylink")copyDeepLink(b.dataset.route,b);
    /* Route through the hash so app.js pushes/applies the deep link (R15);
       same-lesson links just close the sheet. */
    else if(b.dataset.act==="openlesson"){var id=b.dataset.id;closeTermPopover(false);
      var hash=buildRoute({name:"lesson",id:id});
      if(location.hash!==hash)location.hash=hash;}
  });
  var x=pop.querySelector(".termpop-x");
  if(x)x.focus();
}

/* ---------- lesson ---------- */
export function startLesson(id,ui){
  if(hearts()<=0){session.notice="Out of hearts. Answer review questions to refill.";session.focusIntent="notice";startReview();return;}
  var L=byId(id);if(!L)return;
  if(ui!==undefined&&!unitUnlocked(ui)){session.notice="Pass the previous section exam to unlock this section.";session.focusIntent="notice";renderHome();return;}
  session.curId=id;session.curUi=(ui===undefined?0:ui);session.step=0;session.view="lesson";session.notice="";
  S.last=id;save();
  renderStep();
}
export function startExam(ui,place){
  session.placing=!!place&&ui!==undefined&&ui>0&&!unitUnlocked(ui);
  if(ui===undefined||(!unitUnlocked(ui)&&!session.placing)){session.notice="Pass the previous section exam to unlock this section.";session.focusIntent="notice";renderHome();return;}
  var pick=examPool(ui);
  if(!pick.length){session.notice="No questions for this section yet.";session.focusIntent="notice";renderHome();return;}
  var uid=UNITS[ui].id;
  /* A retake must be a fresh attempt: answer() early-returns on an answered qk, so
     drop this unit's previous exam answers or the old picks would replay. */
  var pre="__exam__"+uid+"::";
  Object.keys(S.quiz).forEach(function(k){if(k.indexOf(pre)===0)delete S.quiz[k];});
  save();
  session.examLesson={id:"__exam__"+uid,title:"Section exam",summary:UNITS[ui].title+" checkpoint.",minutes:5,level:"exam",goals:[],
    steps:pick.map(function(p){return {short:"Exam",chapter:"quiz",title:"Section exam",qk:p.qk,quiz:p.quiz};})};
  session.curId=session.examLesson.id;session.curUi=ui;session.step=0;session.view="lesson";session.notice="";
  renderStep();
}
export function renderStep(){
  mascotHide();
  termAnchor=null;session.termPop=null; /* innerHTML replacement drops any open popover */
  var L=byId(session.curId);if(!L){renderHome();return;}
  var st=L.steps[session.step],n=L.steps.length;
  var isReview=session.curId==="__review__";
  var u=isReview?null:unitOf(session.curUi);
  var pct=Math.round(session.step/n*100);
  var uc=isReview?"var(--u1)":"var(--u"+(session.curUi+1)+")";

  var h=topBar()+
    '<div class="lhead" style="--uc:'+uc+'"><div class="wrap lheadin">'+
      '<button class="iconbtn" data-act="home" aria-label="Back to course">'+ic("back")+'</button>'+
      '<div class="who"><b>'+esc(L.title)+'</b><span>'+(isReview?"Practice":(u.num+" · "+esc(u.title)))+'</span></div>'+
      '<span class="stepcount">'+(isReview?("Question "+(session.step+1)+" / "+n):("Step "+(session.step+1)+" / "+n))+'</span>'+
    '</div><div class="wrap"><div class="ptrack"><i style="width:'+pct+'%"></i></div></div></div>';

  h+=noticeBar();
  h+='<div class="wrap lbody" style="--uc:'+uc+'">';
  h+='<div class="chiprow"><span class="chip k-'+(st.chapter||"setup")+'">'+ic(chIcon(st.chapter))+'<span>'+esc(chLabel(st.chapter))+'</span></span>'+
     '<span class="chip">'+ic("route")+'<span>'+(isReview?("Question "+(session.step+1)+" of "+n):("Step "+(session.step+1)+" of "+n))+'</span></span>'+
     /* Deep link (R15): real lessons only — exams/review are transient. */
     ((!isReview&&session.curId.indexOf("__exam__")!==0)
       ?'<button type="button" class="chip copylink-chip" data-act="copylink" data-route="'+
         esc(buildRoute({name:"lesson",id:session.curId}))+'" aria-label="Copy link to this lesson">'+ic("route")+'<span>Copy link</span></button>'+
         bookmarkChipHTML(session.curId,L.title)
       :"")+'</div>';
  h+='<h1 class="ltitle">'+esc(st.title)+'</h1>';
  h+='<div class="lshort">'+esc(st.short)+'</div>';

  var ps=predictState(st);
  if(st.quiz){
    h+=quizHTML(st);
  }else if(ps&&ps.picked===null){
    h+=predictHTML(st);
  }else{
    if(ps)h+=predictFeedbackHTML(st,ps);
    h+='<div class="prose">'+st.body.map(function(p){return"<p>"+decorateTerms(p)+"</p>";}).join("")+'</div>';
    if(st.callout){
      var k=st.callout.kind||"tip";
      h+='<div class="callout '+k+'"><div class="cl-hd">'+ic(chIcon(k))+'<span>'+esc(chLabel(k))+'</span></div><p>'+decorateTerms(st.callout.text)+'</p></div>';
    }
    if(st.changes&&st.changes.length){
      h+='<div class="changes"><span class="ch">What changed</span><ul>'+
        st.changes.map(function(c){return"<li>"+ic("plus")+esc(String(c).replace(/^\+\s*/,""))+"</li>";}).join("")+'</ul></div>';
    }
    if(st.scene&&st.scene.entities&&st.scene.entities.length){
      var plot=st.scene.entities.filter(function(e){return e.type!=="panel";});
      if(plot.length)h+='<div class="diagram"><div class="dg-hd"><span class="ch">Diagram</span></div>'+diagramSVG(st.scene,{step:session.step,total:n,title:st.title})+'<div class="dg-cap">Boxes are parts. Arrows are requests or data.</div></div>';
    }
    if(st.scene&&st.scene.entities){
      var panels=st.scene.entities.filter(function(e){return e.type==="panel";});
      if(panels.length){
        h+='<div class="panels">'+panels.map(function(pn){
          var lines=Array.isArray(pn.lines)?pn.lines:[];
          return '<div class="panelcard"><h3>'+esc(pn.title||"Note")+'</h3>'+
            (lines.length?'<p>'+lines.map(function(x){return panelLine(x);}).join("<br>")+'</p>':"")+'</div>';
        }).join("")+'</div>';
      }
    }
  }
  if(!isReview&&session.curId.indexOf("__exam__")!==0)h+=lessonNoteHTML(session.curId);
  h+='</div>';

  var answered=st.quiz?(isReview?(!!(session.reviewState&&session.reviewState.answers[st.qk])):!!S.quiz[st.qk]):true;
  h+='<div class="lfoot"><div class="lfootin">'+
    '<button class="btn ghost" data-act="prev"'+((session.step===0||isReview)?" disabled":"")+'>'+ic("back")+' Back</button>'+
    '<button class="btn'+(session.step+1===n?" good":"")+'" data-act="next"'+(answered?"":" disabled")+'>'+
      (session.step+1===n?(isReview?"See results":"Finish"):"Next step")+' '+ic("next")+'</button>'+
  '</div></div>';

  app.innerHTML=h;
  measureTop();
  window.scrollTo(0,0);
  focusAfterRender(st&&st.quiz?"quiz":(session.focusIntent==="feedback"?"feedback":"title"));
}