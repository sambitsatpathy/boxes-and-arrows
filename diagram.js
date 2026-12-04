/* Diagram geometry + SVG. Pure helpers (layout, box sizing, boundary
   intersections and authored waypoint resolution) are exported for node:test.
   diagramSVG() keeps the legacy centre-to-centre lines by default. Pass {authored:true}
   to draw the boundary-trimmed polylines that honour authored pts/style in SVG space.
   Link labels start at the line's midpoint, as they always did, and are moved only when
   that spot collides with a box, a caption, another label or a line (placeLabels). */
import {esc} from "./util.js";

export var PALETTE={
  yellow:{f:"#fff4d6",s:"#c79100",t:"#5c4400"},
  blue:{f:"#e3f0ff",s:"#1c6ccc",t:"#0b3a72"},
  orange:{f:"#ffe8dd",s:"#c2532b",t:"#7a2f14"},
  green:{f:"#e2f5e6",s:"#2f8f4d",t:"#17592f"},
  violet:{f:"#efe9ff",s:"#6b4fd0",t:"#3a2686"},
  red:{f:"#fde5e3",s:"#c24444",t:"#7a1f1f"},
  teal:{f:"#dff6f4",s:"#169284",t:"#0b534c"},
  rose:{f:"#fde7f0",s:"#b9406f",t:"#732044"},
  sand:{f:"#f7ecd7",s:"#b98a2f",t:"#6b5218"},
  ink:{f:"#e8edf3",s:"#4a5a6c",t:"#22303f"}
};
export function pal(e){return PALETTE[e.color]||PALETTE.ink;}
export function labelOf(e){
  var l=e.label;
  if(Array.isArray(l))l=l.join(" ");
  l=String(l||"");
  if(!l&&e.title)l=String(e.title);
  return l;
}

/* Accessible name for one plotted entity (spec §1.2). Visual-only encodings
   (heat, cpu, dead, opacity, link style) are deliberately not spoken. */
export function entityAccessibleName(e,L){
  var name=labelOf(e),phrase="";
  if(e.type==="device"){
    phrase="client device";
    if(e.form)phrase+=", "+String(e.form);
  }else if(e.type==="block"){
    phrase="service";
    if(e.sub)phrase+=", "+String(e.sub);
  }else if(e.type==="db"){
    phrase="data store";
  }else if(e.type==="queue"){
    phrase="queue";
    if(e.n!==undefined&&e.n!==null)phrase+=", "+String(e.n)+" waiting";
  }else if(e.type==="crowd"){
    if(!/\b(users|people)\b/i.test(name))phrase="users group";
  }else if(e.type==="zone"){
    phrase="grouping";
  }else if(e.type==="ghost"){
    phrase="illustrative component, not a deployed part";
  }else if(e.type==="ring"){
    if(!/hash ring/i.test(name))phrase="hash ring";
    phrase+=(phrase?", ":"")+(Array.isArray(e.nodes)?e.nodes.length:0)+" node markers";
  }
  var out=name;
  if(phrase)out=out?out+", "+phrase:phrase;
  if(Array.isArray(e.tags))e.tags.slice(0,2).forEach(function(t){
    if(t&&t.text)out+=(out?", ":"")+"note: "+String(t.text);
  });
  if(L)out+=relationshipClause(e,L);
  return out;
}

/* Up to three relationships per node, so a 12-link scene stays usable as a
   line-by-line read. Incoming single-headed links are "arrow from" — saying
   "arrow to" on the target node would point the wrong way. Dangling links are
   skipped here just as they are in the renderer. */
function relationshipClause(e,L){
  var k=e.k,touched=[];
  L.links.forEach(function(l){
    if(!L.byK[l.from]||!L.byK[l.to])return;
    if(l.from!==k&&l.to!==k)return;
    var inbound=l.from!==k,other=inbound?l.from:l.to;
    var verb=l.heads==="both"?"exchanges data with ":(inbound?"arrow from ":"arrow to ");
    var target=labelOf(L.byK[other])||"unnamed part";
    if(l.label)target+=" ("+String(l.label)+")";
    touched.push(verb+target);
  });
  if(!touched.length)return"";
  var shown=touched.slice(0,3),more=touched.length-shown.length;
  if(more)shown.push("+"+more+" more");
  return", Connections: "+shown.join(", ");
}

function diagramDetail(L,id){
  var ents=L.plot.map(function(e){return entityAccessibleName(e);});
  var links=L.links.filter(function(l){return !!L.byK[l.from]&&!!L.byK[l.to];}).map(function(l){
    var verb=l.heads==="both"?"exchanges data with":"arrow to";
    var from=labelOf(L.byK[l.from])||"unnamed part",to=labelOf(L.byK[l.to])||"unnamed part";
    var line=from+" "+verb+" "+to;
    if(l.label)line+=" ("+String(l.label)+")";
    return line;
  });
  return'<div class="sr-only" id="'+esc(id)+'">Diagram details. Entities: '+
    esc(ents.join("; "))+'. Links: '+esc(links.join("; "))+'.</div>';
}

function diagramRootLabel(L,opts){
  var n=L.plot.length;
  var links=L.links.filter(function(l){return !!L.byK[l.from]&&!!L.byK[l.to];}).length;
  var step=Number(opts.step),total=Number(opts.total);
  var lead="Diagram";
  if(isFinite(step)&&isFinite(total)&&step>=0&&total>0)
    lead+=' for step '+(step+1)+' of '+total+', "'+String(opts.title||"")+'"';
  return lead+': '+n+' part'+(n===1?"":"s")+', '+links+' connection'+(links===1?"":"s")+'.';
}
export function entCenter(e){
  if(typeof e.x==="number"&&typeof e.y==="number")return[e.x,e.y];
  if(typeof e.x0==="number"&&typeof e.x1==="number")return[(e.x0+e.x1)/2,(e.y0+e.y1)/2];
  return[0,0];
}
export function splitLabel(s,n){
  s=String(s||"");
  if(s.length<=(n||12))return[s];
  var i=s.lastIndexOf(" ",n||12);
  if(i<4)i=s.indexOf(" ",n||12);
  if(i<4)return[s];
  return[s.slice(0,i),s.slice(i+1)];
}

/* Auto-scale happens first; all boxes and link points below are in SVG space. */
export function diagramLayout(scene){
  var ents=(scene&&scene.entities)||[];
  var plot=ents.filter(function(e){return e.type!=="panel";});
  var W=360,H=258,pad=40;
  var centers=plot.map(entCenter);
  var minx=Infinity,miny=Infinity,maxx=-Infinity,maxy=-Infinity;
  function acc(x,y){if(x<minx)minx=x;if(y<miny)miny=y;if(x>maxx)maxx=x;if(y>maxy)maxy=y;}
  plot.forEach(function(e,i){
    acc(centers[i][0],centers[i][1]);
    if(typeof e.x0==="number"){acc(e.x0,e.y0);acc(e.x1,e.y1);}
  });
  if(!isFinite(minx)){minx=0;miny=0;maxx=1;maxy=1;}
  var bw=Math.max(maxx-minx,1),bh=Math.max(maxy-miny,1);
  var minD=Infinity;
  for(var i=0;i<centers.length;i++)for(var j=i+1;j<centers.length;j++){
    var dx=centers[i][0]-centers[j][0],dy=centers[i][1]-centers[j][1];
    var d=Math.sqrt(dx*dx+dy*dy);
    if(d>0.001&&d<minD)minD=d;
  }
  if(!isFinite(minD))minD=bw;
  /* Boxes are centred on their points, so the outermost ones used to poke out of the
     360x258 canvas (170 of 702 scenes). Grow the margin on the axis that overflows,
     which shrinks the scale a little; scenes that already fit are untouched. */
  var padX=pad,padY=pad,sc,ox,oy,boxW,boxH,minx0=minx,miny0=miny;
  for(var it=0;it<5;it++){
    sc=Math.min((W-2*padX)/bw,(H-2*padY)/bh);
    ox=(W-2*padX-bw*sc)/2;oy=(H-2*padY-bh*sc)/2;
    boxW=Math.max(46,Math.min(126,minD*sc*0.86));
    boxH=Math.max(30,Math.min(48,boxW*0.4));
    var over=0,overY=0;
    plot.forEach(function(e,k){
      if(e.type==="zone")return;
      var cx=padX+ox+(centers[k][0]-minx0)*sc,cy=padY+oy+(centers[k][1]-miny0)*sc;
      var hw=(e.type==="crowd"?Math.max(boxW,110):boxW)/2,hh=boxH/2+(e.sub?14:0);
      over=Math.max(over,hw+3-cx,cx+hw+3-W);
      overY=Math.max(overY,boxH/2+3-cy,cy+hh+3-H);
    });
    if(over<=0.5&&overY<=0.5)break;
    if(over>0.5)padX+=over+1;
    if(overY>0.5)padY+=overY+1;
  }
  function X(x){return padX+ox+(x-minx0)*sc;}
  function Y(y){return padY+oy+(y-miny0)*sc;}
  var byK={};ents.forEach(function(e){byK[e.k]=e;});
  return {ents:ents,plot:plot,links:(scene&&scene.links)||[],W:W,H:H,pad:pad,
    sc:sc,X:X,Y:Y,minx:minx,miny:miny,boxW:boxW,boxH:boxH,byK:byK};
}

/* Render-time sizing, including crowd/zone x0/x1 and panel cards. */
export function entityBox(e,L){
  var c=entCenter(e),x=L.X(c[0]),y=L.Y(c[1]);
  if(e.type==="zone")
    return {cx:x,cy:y,x0:L.X(e.x0),y0:L.Y(e.y0),x1:L.X(e.x1),y1:L.Y(e.y1),kind:"zone"};
  var w=L.boxW,h=L.boxH;
  if(e.type==="crowd")w=Math.max(L.boxW,110);
  if(e.type==="panel"){
    var lines=Array.isArray(e.lines)?e.lines.slice(0,4).map(String):[];
    var title=String(e.title||"");
    var maxLen=Math.max(title.length,lines.reduce(function(a,b){return Math.max(a,b.length);},0));
    w=Math.max(96,Math.min(220,maxLen*6.4+18));
    h=20+(title?15:0)+lines.length*12+8;
  }
  return {cx:x,cy:y,x0:x-w/2,y0:y-h/2,x1:x+w/2,y1:y+h/2,w:w,h:h,kind:e.type||"block"};
}

/* Ray/rectangle intersection in SVG space, after scale and box sizing. */
export function boundaryPoint(from,to){
  var dx=to.cx-from.cx,dy=to.cy-from.cy;
  if(Math.abs(dx)<1e-9&&Math.abs(dy)<1e-9)return[from.cx,from.cy];
  var tx=Math.abs(dx)<1e-9?Infinity:(from.x1-from.x0)/2/Math.abs(dx);
  var ty=Math.abs(dy)<1e-9?Infinity:(from.y1-from.y0)/2/Math.abs(dy);
  var t=Math.min(tx,ty);
  return[from.cx+dx*t,from.cy+dy*t];
}

/* Authored pts are entity keys with optional offsets: ["srv",-4] or
   [-12.5,"srv"], bare keys, and [x,y] source coordinates. Nothing here
   rewrites course data — unknown shapes are simply ignored. */
export function resolvePoint(p,L){
  if(typeof p==="string"){
    if(L.byK[p]){var c=entCenter(L.byK[p]);return[L.X(c[0]),L.Y(c[1])];}
    var m=/^(.*)-(-?\d+(?:\.\d+)?)$/.exec(p);
    if(m&&L.byK[m[1]]){var c2=entCenter(L.byK[m[1]]);return[L.X(c2[0]),L.Y(c2[1]+Number(m[2]))];}
    return null;
  }
  if(!Array.isArray(p))return null;
  if(p.length===2&&p.every(function(v){return typeof v==="number";}))return[L.X(p[0]),L.Y(p[1])];
  var key=p.filter(function(v){return typeof v==="string";})[0];
  if(!key||!L.byK[key])return null;
  var c3=entCenter(L.byK[key]),out=[L.X(c3[0]),L.Y(c3[1])];
  var i=p.indexOf(key);
  p.forEach(function(v,j){
    if(typeof v!=="number")return;
    if(p.length===2)out[i===0?1:0]+=v*L.sc;
    else out[j===0?0:1]+=v*L.sc;
  });
  return out;
}

/* style values are preserved exactly as authored: off / dashed / beat / cut. */
export function styleAttrs(style){
  if(style==="dashed")return' stroke-dasharray="7 6"';
  if(style==="off")return' stroke-dasharray="2 6"';
  if(style==="beat")return' stroke-dasharray="12 3 2 3"';
  if(style==="cut")return' stroke-dasharray="1 5"';
  return"";
}

export function linkGeometry(L,link,opts){
  opts=opts||{};
  var authored=!!opts.authored;
  if(!L.byK[link.from]||!L.byK[link.to])
    return {valid:false,reason:"dangling",from:link.from,to:link.to};
  var A=entityBox(L.byK[link.from],L),B=entityBox(L.byK[link.to],L);
  var p1=authored?boundaryPoint(A,B):[A.cx,A.cy];
  var p2=authored?boundaryPoint(B,A):[B.cx,B.cy];
  var points=[p1,p2];
  if(authored&&Array.isArray(link.pts)&&link.pts.length>2){
    var mid=link.pts.slice(1,-1).map(function(p){return resolvePoint(p,L);})
      .filter(function(p){return !!p;});
    if(mid.length)points=[p1].concat(mid,[p2]);
  }
  return {valid:true,authored:authored,points:points,x1:p1[0],y1:p1[1],x2:p2[0],y2:p2[1],
    style:(link.style===undefined?null:link.style),heads:link.heads,label:link.label};
}


/* ---------- link-label placement ----------
   A label keeps its classic spot (midpoint, 7px above the line) unless that rectangle hits a
   box (with its sub/tag captions), a zone caption, an already placed label or any link line.
   Then candidates are tried along the link (above, below, left, right of it) and finally a
   two-line split; the least-colliding one wins. Text is monospace 10px, about 6.1px a glyph. */
var LBL_CH=6.1,LBL_LH=11;
function polyAt(pts,t){
  var tot=0,i,segs=[];
  for(i=0;i<pts.length-1;i++){var d=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);segs.push(d);tot+=d;}
  var want=tot*t,acc=0;
  for(i=0;i<segs.length;i++){
    if(acc+segs[i]>=want||i===segs.length-1){
      var f=segs[i]?(want-acc)/segs[i]:0;
      return {x:pts[i][0]+(pts[i+1][0]-pts[i][0])*f,y:pts[i][1]+(pts[i+1][1]-pts[i][1])*f};
    }
    acc+=segs[i];
  }
  return {x:pts[0][0],y:pts[0][1]};
}
function hits(a,b){return a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];}
function segHits(pts,r){
  var n=0;
  for(var i=0;i<pts.length-1;i++){
    var ax=pts[i][0],ay=pts[i][1],bx=pts[i+1][0],by=pts[i+1][1],len=Math.hypot(bx-ax,by-ay),k=Math.max(1,Math.ceil(len/2)),inside=false;
    for(var j=0;j<=k&&!inside;j++){
      var x=ax+(bx-ax)*j/k,y=ay+(by-ay)*j/k;
      if(x>r[0]-1&&x<r[2]+1&&y>r[1]-1&&y<r[3]+1)inside=true;
    }
    if(inside)n++;
  }
  return n;
}
export function labelObstacles(L){
  var out=[];
  L.plot.forEach(function(e){
    var b=entityBox(e,L);
    if(e.type==="zone"){
      if(e.label)out.push([b.x0+6,b.y0+3,b.x0+10+String(e.label).length*5.9,b.y0+19]);
      return;
    }
    var bottom=b.y1;
    if(e.sub)bottom+=14;
    if(e.tags&&e.tags.length)bottom=Math.max(bottom,b.y1+13+(Math.min(2,e.tags.length)-1)*12);
    out.push([b.x0-1,b.y0-1,b.x1+1,bottom+2]);
  });
  return out;
}
/* One to three lines, split at “ · ” first and otherwise at the space nearest an even share. */
function wrapLabel(text){
  var out=[[text]];
  [2,3].forEach(function(n){
    var parts=text.split(" \u00b7 ");
    var lines=null;
    if(parts.length===n)lines=parts;
    else{
      var words=text.split(" ");if(words.length<n)return;
      var target=Math.ceil(text.length/n),cur="";lines=[];
      words.forEach(function(wd){
        if(cur&&(cur+" "+wd).length>target&&lines.length<n-1){lines.push(cur);cur=wd;}else cur=cur?cur+" "+wd:wd;
      });
      lines.push(cur);
      if(lines.length!==n)return;
    }
    out.push(lines);
  });
  return out;
}
/* geoms: [{pts:[[x,y]...],label,mx,my}] -> [{lines:[...],cx,by,score}] (null when unlabeled). */
export function placeLabels(L,geoms,noMove){
  var obstacles=labelObstacles(L),allPts=geoms.filter(Boolean).map(function(g){return g.pts;}),placed=[],out=[];
  function rectOf(c,n,w){return [c.cx-w/2,c.by-(n-1)*LBL_LH-9,c.cx+w/2,c.by+3];}
  function score(r){
    var s=0;
    if(r[0]<2||r[2]>L.W-2||r[1]<2||r[3]>L.H-2)s+=500;
    obstacles.forEach(function(o){if(hits(r,o))s+=1000;});
    placed.forEach(function(o){if(hits(r,[o[0]-2,o[1]-1,o[2]+2,o[3]+1]))s+=1000;});
    allPts.forEach(function(p){s+=10*segHits(p,r);});
    return s;
  }
  geoms.forEach(function(g){
    if(!g||g.label===undefined||g.label===null||g.label==="")return out.push(null);
    var text=String(g.label),best=null;
    var splits=wrapLabel(text);
    for(var si=0;si<(noMove?1:splits.length)&&!(best&&best.score<1);si++){
      var lines=splits[si],w=Math.max.apply(null,lines.map(function(x){return x.length;}))*LBL_CH+2;
      var cands=[{cx:g.mx,by:g.my-7,d:0}];
      [0.5,0.4,0.6,0.3,0.7,0.2,0.8].forEach(function(t,ti){
        var q=polyAt(g.pts,t);
        cands.push({cx:q.x,by:q.y-7,d:ti},{cx:q.x,by:q.y+15+(lines.length-1)*LBL_LH,d:ti},
          {cx:q.x+w/2+7,by:q.y+3,d:ti},{cx:q.x-w/2-7,by:q.y+3,d:ti});
      });
      /* then any free spot near the midpoint, nearest first */
      var ring=[];
      for(var dx=-96;dx<=96;dx+=12)for(var dy=-48;dy<=48;dy+=8)ring.push({cx:g.mx+dx,by:g.my+dy,d:1+Math.hypot(dx,dy*1.5)/20});
      ring.sort(function(u,v){return u.d-v.d;});
      cands=cands.concat(ring);
      if(noMove)cands.length=1;
      for(var ci=0;ci<cands.length;ci++){
        var c=cands[ci];
        c.cx=Math.max(w/2+2,Math.min(L.W-w/2-2,c.cx));
        var r=rectOf(c,lines.length,w),sc=score(r)+(si?3:0)+c.d*0.5;
        if(!best||sc<best.score)best={lines:lines,cx:c.cx,by:c.by,score:sc,rect:r};
        if(sc<5)break;
      }
    }
    placed.push(best.rect);
    out.push(best);
  });
  return out;
}

export function diagramSVG(scene,opts){
  opts=opts||{};
  var L=diagramLayout(scene);
  if(!L.ents.length||!L.plot.length)return"";
  var W=L.W,H=L.H,X=L.X,Y=L.Y,boxW=L.boxW,boxH=L.boxH;
  var detailId="diagram-detail-"+(isFinite(Number(opts.step))?Number(opts.step)+1:"0");
  var h='<svg viewBox="0 0 '+W+' '+H+'" role="group" aria-label="'+esc(diagramRootLabel(L,opts))+
    '" aria-describedby="'+esc(detailId)+'">';
  h+='<defs>'+
    '<marker id="ah" markerWidth="9" markerHeight="9" refX="6.5" refY="3.2" orient="auto" markerUnits="strokeWidth"><path d="M0 0L7.5 3.2L0 6.4z" fill="var(--muted)"/></marker>'+
    '<marker id="ahs" markerWidth="9" markerHeight="9" refX="1" refY="3.2" orient="auto" markerUnits="strokeWidth"><path d="M8 0L0.5 3.2L8 6.4z" fill="var(--muted)"/></marker>'+
  '</defs>';

  /* zones first (behind everything) */
  L.ents.forEach(function(e){
    if(e.type!=="zone")return;
    var x=X(e.x0),y=Y(e.y0),w=(X(e.x1)-X(e.x0)),hh=(Y(e.y1)-Y(e.y0));
    h+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" rx="12" fill="none" stroke="var(--line-strong)" stroke-width="1.6" stroke-dasharray="6 5" tabindex="0" role="img" aria-label="'+esc(entityAccessibleName(e,L))+'"/>';
    if(e.label)h+='<text x="'+(x+8)+'" y="'+(y+15)+'" font-size="9.5" font-family="var(--font-mono)" letter-spacing=".06em" fill="var(--muted)">'+esc(e.label)+'</text>';
  });

  /* links: legacy straight centre-to-centre lines by default; authored routing
     is opt-in so existing diagrams do not change in this refactor. */
  var geoms=L.links.map(function(l){
    var g=linkGeometry(L,l,{authored:!!opts.authored});
    if(!g.valid){
      if(opts.warn!==false)console.warn("Boxes & Arrows: skipped diagram link with unresolved from/to: "+JSON.stringify([l.from,l.to]));
      return null;
    }
    var mx=(g.x1+g.x2)/2,my=(g.y1+g.y2)/2,pts=[[g.x1,g.y1],[g.x2,g.y2]];
    if(g.authored&&g.points.length>2){
      var mid=g.points[Math.floor(g.points.length/2)];mx=mid[0];my=mid[1];pts=g.points;
    }
    return {g:g,pts:pts,mx:mx,my:my,label:l.label};
  });
  var spots=placeLabels(L,geoms);
  geoms.forEach(function(m,i){
    if(!m)return;
    var g=m.g,x1=g.x1,y1=g.y1,x2=g.x2,y2=g.y2;
    if(g.authored&&g.points.length>2){
      h+='<polyline points="'+g.points.map(function(p){return p[0]+","+p[1];}).join(" ")+
        '" fill="none" stroke="var(--muted)" stroke-width="2"'+styleAttrs(g.style)+
        ' marker-end="url(#ah)"'+(g.heads==="both"?' marker-start="url(#ahs)"':"")+'/>';
    }else{
      h+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="var(--muted)" stroke-width="2" marker-end="url(#ah)"'+(g.heads==="both"?' marker-start="url(#ahs)"':"")+'/>';
    }
    var sp=spots[i];
    if(sp){
      var top=sp.by-(sp.lines.length-1)*LBL_LH;
      h+='<text x="'+sp.cx+'" y="'+top+'" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--muted)" stroke="var(--surface)" stroke-width="3.2" stroke-linejoin="round" paint-order="stroke">'+
        (sp.lines.length===1?esc(sp.lines[0]):sp.lines.map(function(ln,k){return'<tspan x="'+sp.cx+'" y="'+(top+k*LBL_LH)+'">'+esc(ln)+'</tspan>';}).join(""))+'</text>';
    }
  });

  /* entities */
  L.plot.forEach(function(e){
    if(e.type==="zone")return;
    var c=entCenter(e),x=X(c[0]),y=Y(c[1]);
    var p=pal(e),label=labelOf(e);

    if(e.type==="panel"){
      var lines=Array.isArray(e.lines)?e.lines.slice(0,4).map(String):[];
      var title=String(e.title||"");
      var maxLen=Math.max(title.length,lines.reduce(function(a,b){return Math.max(a,b.length);},0));
      var w=Math.max(96,Math.min(220,maxLen*6.4+18));
      var hh=20+(title?15:0)+lines.length*12+8;
      h+='<g><rect x="'+(x-w/2)+'" y="'+(y-hh/2)+'" width="'+w+'" height="'+hh+'" rx="10" fill="var(--surface)" stroke="var(--line-strong)" stroke-width="1.6"/>';
      var ty=y-hh/2+16;
      if(title)h+='<text x="'+x+'" y="'+ty+'" text-anchor="middle" font-size="10.5" font-weight="700" font-family="var(--font-display)" fill="var(--fg)">'+esc(title)+'</text>';
      ty+=(title?15:0);
      lines.forEach(function(ln){
        h+='<text x="'+x+'" y="'+ty+'" text-anchor="middle" font-size="8.5" font-family="var(--font-mono)" fill="var(--muted)">'+esc(ln)+'</text>';
        ty+=12;
      });
      h+='</g>';
      return;
    }

    var isCrowd=e.type==="crowd";
    var w=boxW,hh=boxH;
    if(isCrowd){w=Math.max(boxW,110);}
    var lines2=splitLabel(label,Math.max(8,Math.floor(w/8)));
    var lh=12,startY=y-((lines2.length-1)*lh)/2+4;
    h+='<g tabindex="0" role="img" aria-label="'+esc(entityAccessibleName(e,L))+'">'+
      '<rect x="'+(x-w/2)+'" y="'+(y-hh/2)+'" width="'+w+'" height="'+hh+'" rx="10" fill="'+p.f+'" stroke="'+p.s+'" stroke-width="2"'+(e.type==="ghost"||isCrowd?' stroke-dasharray="5 4"':"")+'/>'+
      '<text text-anchor="middle" font-family="var(--font-display)" font-weight="700" font-size="11" fill="'+p.t+'">'+
        lines2.map(function(ln,i){return'<tspan x="'+x+'" y="'+(startY+i*lh)+'">'+esc(ln)+'</tspan>';}).join("")+
      '</text></g>';
    if(e.sub)h+='<text x="'+x+'" y="'+(y+hh/2+12)+'" text-anchor="middle" font-size="9" font-family="var(--font-mono)" fill="var(--muted)" stroke="var(--surface)" stroke-width="3.2" stroke-linejoin="round" paint-order="stroke">'+esc(e.sub)+'</text>';
    if(e.tags&&e.tags.length){
      var ty2=y+hh/2+13;
      e.tags.slice(0,2).forEach(function(t,i){
        h+='<text x="'+x+'" y="'+(ty2+i*12)+'" text-anchor="middle" font-size="9.5" font-family="var(--font-mono)" fill="var(--muted)" stroke="var(--surface)" stroke-width="3.2" stroke-linejoin="round" paint-order="stroke">'+esc(t.text)+'</text>';
      });
    }
  });
  h+='</svg>';
  h+=diagramDetail(L,detailId);
  return h;
}