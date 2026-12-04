/* Result card, pass/fail copy and CSP-safe confetti. */
import {session} from "../state.js";
import {esc, ic, topBar, noticeBar, measureTop, focusAfterRender} from "./chrome.js";
import {resultMascot, mascotHide} from "./mascot.js";

function passLine(o){
  if(o.mode==="exam")return "Section cleared — the next section is unlocked.";
  if(o.mode==="review")return "Solid round. The ones you missed will come around again.";
  return "Lesson complete. You kept the promises straight.";
}
function failLine(o){
  if(o.mode==="exam")return "Not passed yet — "+o.correct+" of "+o.total+". Review the ones below and retake.";
  if(o.mode==="review")return "A shaky round, but that is what review is for. Try again.";
  return "A couple of quick checks slipped. Worth another pass before you move on.";
}
function cssVar(n){return getComputedStyle(document.documentElement).getPropertyValue(n).trim();}
/* CSP-safe confetti: a canvas painted from app.js, no library, no inline script. */
function confettiBurst(host,colors){
  if(!host||!colors||!colors.length)return;
  if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  var cv=document.createElement("canvas");cv.className="confetti";host.appendChild(cv);
  var ctx=cv.getContext("2d");if(!ctx)return;
  var r=host.getBoundingClientRect();
  cv.width=Math.max(1,Math.round(r.width));cv.height=Math.max(1,Math.round(r.height));
  var W=cv.width,H=cv.height,N=64,parts=[];
  for(var i=0;i<N;i++){
    parts.push({x:Math.random()*W,y:-20+Math.random()*H*0.5,w:5+Math.random()*6,h:8+Math.random()*9,
      vy:1.6+Math.random()*3.2,vx:-1+Math.random()*2,rot:Math.random()*Math.PI,vr:-.12+Math.random()*.24,
      c:colors[i%colors.length]});
  }
  var t0=performance.now(),DUR=1600;
  function frame(t){
    var el=t-t0;
    ctx.clearRect(0,0,W,H);
    for(var i=0;i<parts.length;i++){
      var p=parts[i];
      p.x+=p.vx;p.y+=p.vy;p.rot+=p.vr;
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);
      ctx.fillStyle=p.c;ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h);
      ctx.restore();
    }
    if(el<DUR)requestAnimationFrame(frame);
    else ctx.clearRect(0,0,W,H);
  }
  requestAnimationFrame(frame);
}
function resultHeadline(o,passed){
  if(passed)return o.mode==="exam"?"Section passed":(o.mode==="review"?"Review complete":"Lesson complete");
  return o.mode==="exam"?"Not yet — review and retry":(o.mode==="review"?"Not this round":"Not quite");
}
export function renderResult(o){
  session.view="result";session.lastResult=o;mascotHide();
  /* Exams carry their own verdict; lessons and review are scored at the same 70%. */
  var passed=(o.passed!==undefined)?!!o.passed:(o.total>0&&o.correct*10>=o.total*7);
  var acc="var(--u"+((o.ui||0)+1)+")";
  var h=topBar()+noticeBar()+'<div class="wrap lbody result-wrap'+(passed?"":" dim")+'" style="--uc:'+acc+'">';
  h+='<div class="resultcard '+(passed?"win":"lose")+'" id="resultcard">';
  h+='<div class="result-art">'+resultMascot(passed?"good":"bad")+'</div>';
  h+='<div class="result-body">'+
    '<span class="chip '+(passed?"k-solution":"k-problem")+'">'+ic(passed?"check":"flag")+'<span>'+
      esc(resultHeadline(o,passed))+'</span></span>'+
    '<h1 class="ltitle">'+o.correct+' / '+o.total+' correct</h1>'+
    '<p class="prose">'+esc(passed?passLine(o):failLine(o))+'</p>'+
  '</div>';
  if(o.missed&&o.missed.length){
    h+='<div class="missed"><span class="ch">Review these</span><ul>'+
      o.missed.map(function(m){return '<li><b>'+esc(m.q)+'</b><span>Answer: '+esc(m.right)+'</span>'+(m.goal?'<span>Revisit: '+esc(m.goal)+'</span>':'')+'</li>';}).join("")+
      '</ul></div>';
  }
  h+='<div class="result-actions">';
  if(passed){
    h+='<button class="btn good wide" data-act="continue">'+ic("next")+' Continue</button>';
  }else if(o.mode==="exam"){
    h+='<button class="btn wide" data-act="exam" data-ui="'+(o.ui||0)+'">'+ic("route")+' Retake exam</button>';
  }else if(o.mode==="lesson"){
    h+='<button class="btn wide" data-act="open" data-id="'+o.lessonId+'" data-ui="'+(o.ui||0)+'">'+ic("route")+' Replay lesson</button>';
  }else{
    h+='<button class="btn wide" data-act="review">'+ic("flame")+' Review again</button>';
  }
  h+='<button class="btn ghost wide" data-act="home">'+ic("boxes")+' Back to course</button>';
  h+='</div>';
  h+='</div></div>';
  app.innerHTML=h;
  measureTop();
  window.scrollTo(0,0);
  focusAfterRender("result");
  if(passed)confettiBurst(document.getElementById("resultcard"),[cssVar("--u"+((o.ui||0)+1)),cssVar("--gold")]);
}
