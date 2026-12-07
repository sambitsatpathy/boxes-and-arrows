/* Lesson/exam setup and step rendering. All view strings stay byte-for-byte
   compatible with the pre-split app; state lives in state.js session. */
import {UNITS, S, session, save, byId, unitOf, unitUnlocked, examPool, hearts} from "../state.js";
import {esc, ic, topBar, noticeBar, measureTop, chLabel, chIcon, focusAfterRender} from "./chrome.js";
import {mascotHide} from "./mascot.js";
import {renderHome} from "./home.js";
import {quizHTML, predictState, predictHTML, predictFeedbackHTML} from "./quiz-view.js";
import {diagramSVG} from "../diagram.js";
import {startReview} from "../quiz.js";

/* ---------- lesson ---------- */
export function startLesson(id,ui){
  if(hearts()<=0){session.notice="Out of hearts — answer review questions to refill.";session.focusIntent="notice";startReview();return;}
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
     '<span class="chip">'+ic("route")+'<span>'+(isReview?("Question "+(session.step+1)+" of "+n):("Step "+(session.step+1)+" of "+n))+'</span></span></div>';
  h+='<h1 class="ltitle">'+esc(st.title)+'</h1>';
  h+='<div class="lshort">'+esc(st.short)+'</div>';

  var ps=predictState(st);
  if(st.quiz){
    h+=quizHTML(st);
  }else if(ps&&ps.picked===null){
    h+=predictHTML(st);
  }else{
    if(ps)h+=predictFeedbackHTML(st,ps);
    h+='<div class="prose">'+st.body.map(function(p){return"<p>"+p+"</p>";}).join("")+'</div>';
    if(st.callout){
      var k=st.callout.kind||"tip";
      h+='<div class="callout '+k+'"><div class="cl-hd">'+ic(chIcon(k))+'<span>'+esc(chLabel(k))+'</span></div><p>'+st.callout.text+'</p></div>';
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
            (lines.length?'<p>'+lines.map(function(x){return esc(x);}).join("<br>")+'</p>':"")+'</div>';
        }).join("")+'</div>';
      }
    }
  }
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