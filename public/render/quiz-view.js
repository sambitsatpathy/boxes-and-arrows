/* Render a quick-check question, including feedback for an answered one. */
import {S, session, goalFor} from "../state.js";
import {diagramSVG} from "../diagram.js";
import {esc} from "./chrome.js";
import {choiceOrder} from "../util.js";

/* ---------- quiz rendering ---------- */
var KIND={estimate:"Estimate",order:"Put in order",diagram:"Read the diagram",tradeoff:"Trade-off",diagnose:"Diagnose"};
export function quizHTML(st){
  var q=st.quiz,isReview=session.curId==="__review__";
  var ans=isReview?(session.reviewState&&session.reviewState.answers[st.qk]):S.quiz[st.qk];
  var chosen=ans?ans.picked:-1;
  var correct=null;
  q.choices.forEach(function(c){if(c.ok)correct=c;});
  var h='<div class="quiz">';
  if(q.kind&&KIND[q.kind])h+='<div class="q-tag">'+KIND[q.kind]+'</div>';
  h+='<div class="q-q">'+esc(q.q)+'</div>';
  if(q.scene)h+='<div class="diagram">'+diagramSVG(q.scene,{step:900,warn:false})+'</div>';
  h+='<div class="q-opts">';
  /* Choices are shown in a stable shuffled order; data-i and S.quiz[qk].picked
     stay the ORIGINAL option index, the number key shown is the display slot. */
  choiceOrder(q).forEach(function(i,pos){
    var c=q.choices[i],cls="q-opt";
    if(ans){if(c.ok)cls+=" correct";else if(i===chosen)cls+=" wrong";else cls+=" dim";}
    h+='<button class="'+cls+'" data-act="answer" data-i="'+i+'"'+(ans?" disabled":"")+'>'+
      '<span class="q-key">'+(pos+1)+'</span><span class="q-t">'+esc(c.t)+'</span>'+
      (ans&&i===chosen?'<span class="q-mark">'+(c.ok?"✓":"✕")+'</span>':"")+
      '</button>';
  });
  h+='</div>';
  if(ans){
    var good=!!q.choices[chosen].ok;
    var why=good?(q.choices[chosen].why||""):(correct?correct.why||"":"");
    /* A wrong pick also gets its own written reason, then the right answer's. */
    var pickedWhy=good?"":(q.choices[chosen].why||"");
    var body=pickedWhy&&why
      ?'<p><b>Your pick:</b> '+esc(pickedWhy)+'</p><p><b>The answer:</b> '+esc(why)+'</p>'
      :(why?'<p>'+esc(why)+'</p>':"");
    var goal=good?null:goalFor(st.qk);
    if(goal)body+='<p class="q-goal"><b>Goal to revisit:</b> '+esc(goal.text)+' <span>('+esc(goal.lessonTitle)+')</span></p>';
    h+='<div class="q-fb '+(good?"good":"bad")+'" role="status" aria-live="polite">'+
      '<div class="q-fb-h">'+(good?'Correct! +10 XP':"Not quite — the answer is: "+esc(correct?correct.t:""))+'</div>'+
      body+'</div>';
  }else{
    h+='<div class="q-hint">Pick one to continue.</div>';
  }
  h+='</div>';
  return h;
}

/* ---------- predict-before-reveal (Case steps) ---------- */
export function predictKey(){return session.curId+"#"+session.step;}
export function predictState(st){
  if(!st||!st.predict)return null;
  return session.predicted[predictKey()]||{picked:null};
}
/* The prompt shown INSTEAD of the step body until the learner commits or skips.
   Ungraded: no XP, no hearts, nothing saved. Same stable shuffle as quizzes. */
export function predictHTML(st){
  var p=st.predict,h='<div class="quiz predict">';
  h+='<div class="q-tag">Predict first</div><div class="q-q">'+esc(p.q)+'</div><div class="q-opts">';
  choiceOrder(p).forEach(function(i,pos){
    h+='<button class="q-opt" data-act="predict" data-i="'+i+'"><span class="q-key">'+(pos+1)+'</span><span class="q-t">'+esc(p.choices[i].t)+'</span></button>';
  });
  h+='</div><button class="btn ghost wide" data-act="reveal">Just show me</button></div>';
  return h;
}
/* After committing: what they guessed, and why it was or wasn't the break. */
export function predictFeedbackHTML(st,ps){
  var p=st.predict;
  if(ps.picked==null||ps.picked<0)return"";
  var c=p.choices[ps.picked],right=null;
  p.choices.forEach(function(x){if(x.ok)right=x;});
  var good=!!c.ok;
  var body=good?'<p>'+esc(c.why||"")+'</p>'
    :'<p><b>Your guess:</b> '+esc(c.why||"")+'</p><p><b>What breaks:</b> '+esc(right?right.t+" \u2014 "+(right.why||""):"")+'</p>';
  return '<div class="q-fb '+(good?"good":"bad")+'" role="status" aria-live="polite" tabindex="-1">'+
    '<div class="q-fb-h">'+(good?"You called it":"Not this time \u2014 that is how you learn it")+'</div>'+body+'</div>';
}
