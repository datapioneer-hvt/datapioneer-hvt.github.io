/* Festive season (23 Dec 2026 – 10 Jan 2027, India time): a greeting pop-up, shown once per visit.
   It switches itself off after 10 January 2027. */
(function(){
  var START=Date.UTC(2026,11,22,18,30), END=Date.UTC(2027,0,10,18,30);   /* 23 Dec 00:00 IST to 11 Jan 00:00 IST */
  var now=Date.now(); if(now<START||now>=END) return;
  var ny=now>=Date.UTC(2026,11,31,18,30);                                  /* from 1 Jan 2027 IST */
  var KEY='tdp-festive-'+(ny?'ny':'xmas')+'-seen';
  try{ if(sessionStorage.getItem(KEY)==='1') return; }catch(e){}
  var I={"tree": "<svg class=\"fxp-ic\" viewBox=\"0 0 256 256\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M32,192l56-72H48L128,16l80,104H168l56,72Z\" opacity=\"0.2\"/><path d=\"M230.31,187.09,184.36,128H208a8,8,0,0,0,6.34-12.88l-80-104a8,8,0,0,0-12.68,0l-80,104A8,8,0,0,0,48,128H71.64L25.69,187.09A8,8,0,0,0,32,200h88v40a8,8,0,0,0,16,0V200h88a8,8,0,0,0,6.31-12.91ZM48.36,184l46-59.09A8,8,0,0,0,88,112H64.25L128,29.12,191.75,112H168a8,8,0,0,0-6.31,12.91L207.64,184Z\"/></svg>", "spark": "<svg class=\"fxp-ic\" viewBox=\"0 0 256 256\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M194.82,151.43l-55.09,20.3-20.3,55.09a7.92,7.92,0,0,1-14.86,0l-20.3-55.09-55.09-20.3a7.92,7.92,0,0,1,0-14.86l55.09-20.3,20.3-55.09a7.92,7.92,0,0,1,14.86,0l20.3,55.09,55.09,20.3A7.92,7.92,0,0,1,194.82,151.43Z\" opacity=\"0.2\"/><path d=\"M197.58,129.06,146,110l-19-51.62a15.92,15.92,0,0,0-29.88,0L78,110l-51.62,19a15.92,15.92,0,0,0,0,29.88L78,178l19,51.62a15.92,15.92,0,0,0,29.88,0L146,178l51.62-19a15.92,15.92,0,0,0,0-29.88ZM137,164.22a8,8,0,0,0-4.74,4.74L112,223.85,91.78,169A8,8,0,0,0,87,164.22L32.15,144,87,123.78A8,8,0,0,0,91.78,119L112,64.15,132.22,119a8,8,0,0,0,4.74,4.74L191.85,144ZM144,40a8,8,0,0,1,8-8h16V16a8,8,0,0,1,16,0V32h16a8,8,0,0,1,0,16H184V64a8,8,0,0,1-16,0V48H152A8,8,0,0,1,144,40ZM248,88a8,8,0,0,1-8,8h-8v8a8,8,0,0,1-16,0V96h-8a8,8,0,0,1,0-16h8V72a8,8,0,0,1,16,0v8h8A8,8,0,0,1,248,88Z\"/></svg>", "star": "<svg class=\"fxp-star\" viewBox=\"0 0 256 256\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M208,144a15.78,15.78,0,0,1-10.42,14.94L146,178l-19,51.62a15.92,15.92,0,0,1-29.88,0L78,178l-51.62-19a15.92,15.92,0,0,1,0-29.88L78,110l19-51.62a15.92,15.92,0,0,1,29.88,0L146,110l51.62,19A15.78,15.78,0,0,1,208,144ZM152,48h16V64a8,8,0,0,0,16,0V48h16a8,8,0,0,0,0-16H184V16a8,8,0,0,0-16,0V32H152a8,8,0,0,0,0,16Zm88,32h-8V72a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16h8v8a8,8,0,0,0,16,0V96h8a8,8,0,0,0,0-16Z\"/></svg>", "x": "<svg class=\"fxp-x-ic\" viewBox=\"0 0 256 256\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z\"/></svg>", "arr": "<svg class=\"fxp-arr\" viewBox=\"0 0 256 256\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z\"/></svg>"};
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

  function open(){
    try{sessionStorage.setItem(KEY,'1')}catch(e){}
    var last=document.activeElement, pop=document.createElement('div');
    pop.className='fxp'+(ny?' is-ny':'');
    pop.innerHTML='<div class="fxp-card" role="dialog" aria-modal="true" aria-labelledby="fxp-title" tabindex="-1">'+
      '<canvas class="fxp-snow" aria-hidden="true"></canvas>'+I.star.replace('fxp-star','fxp-star s1')+I.star.replace('fxp-star','fxp-star s2')+I.star.replace('fxp-star','fxp-star s3')+
      '<button type="button" class="fxp-x" aria-label="Close">'+I.x+'</button>'+
      '<div class="fxp-body">'+
       '<span class="fxp-badge">'+(ny?I.spark:I.tree)+'</span>'+
       '<p class="fxp-kicker">'+(ny?'Happy New Year':'Season\u2019s greetings')+'</p>'+
       '<h2 id="fxp-title">'+(ny?'Welcome to':'Merry Christmas &amp; a Happy New Year')+'</h2>'+
       '<div class="fxp-year" aria-label="2027"><span aria-hidden="true">202</span><span class="fxp-dig" aria-hidden="true"><i>6</i><i>7</i></span></div>'+
       '<p class="fxp-text">'+(ny?'Thank you for reading The Data Pioneer. Wishing you a year of good health, new ideas and clear evidence.'
                              :'Thank you for reading The Data Pioneer this year. Wishing you joy, good health and a data-driven year ahead.')+'</p>'+
       '<p class="fxp-sign">\u2014 Harsh Vardhan Tyagi</p>'+
       '<div class="fxp-actions"><a class="fxp-btn" href="/publications/">Read my latest research '+I.arr+'</a><button type="button" class="fxp-close">Close</button></div>'+
      '</div></div>';
    document.body.appendChild(pop);
    requestAnimationFrame(function(){pop.classList.add('open')});
    var card=pop.querySelector('.fxp-card'); setTimeout(function(){try{card.focus({preventScroll:true})}catch(e){}},50);
    var stopSnow=snow(pop.querySelector('.fxp-snow'),pop.querySelector('.fxp-card'));
    function close(){
      pop.classList.remove('open'); pop.classList.add('closing'); document.removeEventListener('keydown',key);
      setTimeout(function(){stopSnow();pop.remove();try{last&&last.focus({preventScroll:true})}catch(e){}},300);
    }
    function key(e){
      if(e.key==='Escape') close();
      if(e.key==='Tab'){ var f=pop.querySelectorAll('button,a'), a=f[0], z=f[f.length-1];
        if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()} else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()} }
    }
    document.addEventListener('keydown',key);
    pop.addEventListener('click',function(e){ if(e.target===pop||e.target.closest('.fxp-x,.fxp-close')) close(); });
  }

  function snow(c,box){
    if(reduce||!c.getContext) return function(){};
    var ctx=c.getContext('2d'), W=0,H=0, fl=[], raf=0;
    function mk(any){return {x:Math.random()*W,y:any?Math.random()*H:-5,r:Math.random()*1.6+0.5,v:Math.random()*0.35+0.2,d:Math.random()*6.283,a:Math.random()*0.5+0.3}}
    function size(){var dpr=Math.min(window.devicePixelRatio||1,2);W=box.clientWidth;H=box.clientHeight;c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
      var n=Math.round(Math.min(60,W*H/5000));while(fl.length<n)fl.push(mk(true));fl.length=n}
    function tick(){ctx.clearRect(0,0,W,H);ctx.fillStyle='#fff';
      for(var i=0;i<fl.length;i++){var f=fl[i];f.y+=f.v+f.r*0.12;f.d+=0.015;f.x+=Math.sin(f.d)*0.35;
        if(f.y>H+5){fl[i]=mk(false);continue}ctx.globalAlpha=f.a;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,6.283);ctx.fill()}
      ctx.globalAlpha=1;raf=requestAnimationFrame(tick)}
    size();raf=requestAnimationFrame(tick);window.addEventListener('resize',size,{passive:true});
    return function(){cancelAnimationFrame(raf);window.removeEventListener('resize',size)};
  }

  /* show it a moment after the page has settled */
  function later(){ setTimeout(open,1200); }
  if(document.readyState==='complete') later(); else window.addEventListener('load',later);
})();
