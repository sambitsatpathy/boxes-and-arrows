/* Quiz/review evaluation. course-quizzes.js only declares QUIZ_BANK; scoring,
   XP, hearts, exam pass/fail and the review pool all live here. */
import {UNITS, REVIEW_N, S, session, save, byId, dayKey, reviewPlan, goalFor,
  addXp, loseHeart, gainHeart, bumpStreak} from "../state.js";
import {renderStep} from "./render/lesson.js";
import {predictKey} from "./render/quiz-view.js";
import {renderHome} from "./render/home.js";
import {renderResult} from "./render/result.js";
import {mascotReact} from "./render/mascot.js";
import {record} from "./srs.js";

export function isLastQuizStep(){
  var L=byId(session.curId);if(!L)return false;
  var last=null;L.steps.forEach(function(s){if(s.quiz)last=s.qk;});
  return last!==null&&!!L.steps[session.step]&&L.steps[session.step].qk===last;
}
export function isAnswered(st){
  if(!st||!st.quiz)return true;
  return(session.curId==="__review__")?!!(session.reviewState&&session.reviewState.answers[st.qk]):!!S.quiz[st.qk];
}
export function goNext(){
  var L=byId(session.curId);if(!L)return;
  var st=L.steps[session.step];
  if(!isAnswered(st)){session.notice="Pick an answer to continue.";session.focusIntent="notice";renderStep();return;}
  if(session.step+1<L.steps.length){session.step++;session.notice="";renderStep();}
  else finishLesson();
}
export function goPrev(){if(session.step>0){session.step--;session.notice="";renderStep();}}
export function finishLesson(){
  if(session.curId==="__review__"){renderReviewDone();return;}
  if(session.curId.indexOf("__exam__")===0){finishExam();return;}
  var L=byId(session.curId);if(!L){session.focusIntent="resume";renderHome();return;}
  var qs=L.steps.filter(function(s){return s.quiz;});
  var correct=0;
  qs.forEach(function(s){var a=S.quiz[s.qk];if(a&&a.ok)correct++;});
  S.done[session.curId]=true;gainHeart();bumpStreak();save();session.notice="";
  /* A single-question quick check can't carry a meaningful 70% verdict (1/1 or 0/1),
     so only multi-question lessons get a pass/fail card; the rest just complete. */
  if(qs.length>=2){
    renderResult({mode:"lesson",ui:session.curUi,lessonId:session.curId,title:L.title,correct:correct,total:qs.length,
      missed:missedList(L,function(s){return S.quiz[s.qk];})});
  }else {session.focusIntent="resume";renderHome();}
}
export function finishExam(){
  var uid=session.curId.slice("__exam__".length);
  var ui=-1;UNITS.forEach(function(u,i){if(u.id===uid)ui=i;});
  var L=byId(session.curId);if(!L){session.focusIntent="resume";renderHome();return;}
  var qs=L.steps.filter(function(s){return s.quiz;});
  var correct=0;
  qs.forEach(function(s){var a=S.quiz[s.qk];if(a&&a.ok)correct++;});
  var passed=qs.length>0&&correct*10>=qs.length*7;
  if(!S.exams)S.exams={};
  S.exams[uid]={passed:passed,correct:correct,total:qs.length};
  /* Test out (R9): passing a locked unit's exam places the learner there. Earlier units with no
     record count as passed (placed), so their lessons are skipped by Continue but stay open. */
  if(passed&&session.placing){
    S.exams[uid].placed=true;
    for(var j=0;j<ui;j++){if(!S.exams[UNITS[j].id])S.exams[UNITS[j].id]={passed:true,placed:true};}
    session.notice="Placed in "+UNITS[ui].title+". Earlier sections stay open if you want to revisit them.";
  }
  session.placing=false;
  save();
  renderResult({mode:"exam",ui:ui,title:UNITS[ui]?UNITS[ui].title:"Section exam",correct:correct,total:qs.length,passed:passed,
    missed:missedList(L,function(s){return S.quiz[s.qk];})});
}
export function missedList(L,getAns){
  var out=[];
  L.steps.forEach(function(s){
    if(!s.quiz)return;
    var a=getAns(s);
    if(a&&a.ok)return;
    var correct=null;s.quiz.choices.forEach(function(c){if(c.ok)correct=c;});
    var g=goalFor(s.qk);
    out.push({q:s.quiz.q,right:correct?correct.t:"",picked:a?s.quiz.choices[a.picked].t:"",goal:g?g.text:""});
  });
  return out;
}
/* ---------- review ---------- */
export function startReview(){
  /* Misses first, then the most overdue, then questions not seen yet (srs.js). */
  var plan=reviewPlan(REVIEW_N),pick=plan.picks;
  if(!pick.length){session.notice="No questions yet — finish a lesson first.";session.focusIntent="notice";renderHome();return;}
  if(plan.early){session.notice="Nothing is due. Practising what comes due soonest.";}
  session.reviewState={answers:{},total:pick.length};
  var steps=pick.map(function(p){return {short:"Review",chapter:"quiz",title:"Review",qk:p.qk,quiz:p.st.quiz};});
  session.reviewLesson={id:"__review__",title:"Review",summary:"Spaced practice: what you missed, then what is due.",minutes:5,level:"review",goals:[],steps:steps};
  session.curId="__review__";session.curUi=0;session.step=0;session.view="lesson";
  renderStep();
}
export function answer(i){
  var L=byId(session.curId);if(!L)return;
  var st=L.steps[session.step];if(!st||!st.quiz)return;
  var c=st.quiz.choices[i];if(!c)return;
  var isReview=session.curId==="__review__";
  var isExam=session.curId.indexOf("__exam__")===0;
  var ok=!!c.ok;
  if(isReview){
    if(!session.reviewState||session.reviewState.answers[st.qk])return;
    session.reviewState.answers[st.qk]={picked:i,ok:ok};
    if(ok){addXp(10);gainHeart();}else loseHeart();
  }else{
    if(S.quiz[st.qk])return;
    S.quiz[st.qk]={picked:i,ok:ok};
    if(ok)addXp(10);
    /* Exams award XP but never deduct hearts — they are the unlock path, so a
       failed exam must not lock anyone out of the way forward. */
    if(!ok&&!isExam)loseHeart();
  }
  if(!S.srs)S.srs={};
  record(S.srs,st.qk,ok,dayKey());
  save();session.notice="";
  var force=ok&&!isReview&&isLastQuizStep();
  session.focusIntent="feedback";
  renderStep();
  mascotReact(ok,force);
}
export function renderReviewDone(){
  session.view="reviewdone";
  var a=session.reviewState.answers,t=session.reviewState.total;
  var c=Object.keys(a).filter(function(k){return a[k]&&a[k].ok;}).length;
  renderResult({mode:"review",ui:0,title:"Review",correct:c,total:t,
    missed:missedList(session.reviewLesson,function(s){return a[s.qk];})});
}

/* Predict-before-reveal on Case steps: ungraded, session-only. -1 means "just show me". */
export function predict(i){
  var L=byId(session.curId);if(!L)return;
  var st=L.steps[session.step];if(!st||!st.predict)return;
  var k=predictKey();
  if(session.predicted[k]&&session.predicted[k].picked!==null)return;
  if(i>=0&&!st.predict.choices[i])return;
  session.predicted[k]={picked:i};
  session.notice="";session.focusIntent=i>=0?"feedback":"title";
  renderStep();
}
export function revealPredict(){predict(-1);}
