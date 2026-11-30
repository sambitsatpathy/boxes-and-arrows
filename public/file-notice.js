/* file:// fallback notice. ES modules are CORS-restricted on file://, so the
   module entry (app.js) never runs there. This classic script is the only code
   that executes in that case and explains how to serve the app instead. */
(function(){
"use strict";
if(location.protocol!=="file:")return;
var app=document.getElementById("app"),splash=document.getElementById("splash");
if(splash){splash.setAttribute("aria-hidden","true");splash.style.display="none";}
if(app)app.innerHTML='<div style="max-width:36rem;margin:10vh auto;padding:24px;font:16px/1.6 system-ui,sans-serif;color:#22303f">'+
  '<h1>Run Boxes &amp; Arrows from a local server</h1>'+
  '<p>Opening <code>index.html</code> directly no longer works: the app now loads as an ES module, which browsers block on <code>file://</code>.</p>'+
  '<p>From this folder run <code>python3 -m http.server 8765</code> and open <code>http://localhost:8765/</code>.</p></div>';
})();
