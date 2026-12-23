/* Festive season (23 Dec 2026 – 10 Jan 2027, India time): a greeting bar and gentle snowfall.
   Everything here switches itself off after 10 January 2027. */
(function(){
  var START=Date.UTC(2026,11,22,18,30), END=Date.UTC(2027,0,10,18,30);   /* 23 Dec 00:00 IST to 11 Jan 00:00 IST */
  var now=Date.now(); if(now<START||now>=END) return;
  var NEWYEAR=Date.UTC(2026,11,31,18,30);                                  /* 1 Jan 2027 00:00 IST */
  var ICON={"snow": "<svg class=\"fx-ic\" viewBox=\"0 0 256 256\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M223.77,150.09a8,8,0,0,1-5.86,9.68l-24.64,6,6.46,24.11a8,8,0,0,1-5.66,9.8A8.25,8.25,0,0,1,192,200a8,8,0,0,1-7.72-5.93l-7.72-28.8L136,141.86v46.83l21.66,21.65a8,8,0,0,1-11.32,11.32L128,203.31l-18.34,18.35a8,8,0,0,1-11.32-11.32L120,188.69V141.86L79.45,165.27l-7.72,28.8A8,8,0,0,1,64,200a8.25,8.25,0,0,1-2.08-.27,8,8,0,0,1-5.66-9.8l6.46-24.11-24.64-6a8,8,0,0,1,3.82-15.54l29.45,7.23L112,128,71.36,104.54l-29.45,7.23A7.85,7.85,0,0,1,40,112a8,8,0,0,1-1.91-15.77l24.64-6L56.27,66.07a8,8,0,0,1,15.46-4.14l7.72,28.8L120,114.14V67.31L98.34,45.66a8,8,0,0,1,11.32-11.32L128,52.69l18.34-18.35a8,8,0,0,1,11.32,11.32L136,67.31v46.83l40.55-23.41,7.72-28.8a8,8,0,0,1,15.46,4.14l-6.46,24.11,24.64,6A8,8,0,0,1,216,112a7.85,7.85,0,0,1-1.91-.23l-29.45-7.23L144,128l40.64,23.46,29.45-7.23A8,8,0,0,1,223.77,150.09Z\"/></svg>", "spark": "<svg class=\"fx-ic\" viewBox=\"0 0 256 256\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M197.58,129.06,146,110l-19-51.62a15.92,15.92,0,0,0-29.88,0L78,110l-51.62,19a15.92,15.92,0,0,0,0,29.88L78,178l19,51.62a15.92,15.92,0,0,0,29.88,0L146,178l51.62-19a15.92,15.92,0,0,0,0-29.88ZM137,164.22a8,8,0,0,0-4.74,4.74L112,223.85,91.78,169A8,8,0,0,0,87,164.22L32.15,144,87,123.78A8,8,0,0,0,91.78,119L112,64.15,132.22,119a8,8,0,0,0,4.74,4.74L191.85,144ZM144,40a8,8,0,0,1,8-8h16V16a8,8,0,0,1,16,0V32h16a8,8,0,0,1,0,16H184V64a8,8,0,0,1-16,0V48H152A8,8,0,0,1,144,40ZM248,88a8,8,0,0,1-8,8h-8v8a8,8,0,0,1-16,0V96h-8a8,8,0,0,1,0-16h8V72a8,8,0,0,1,16,0v8h8A8,8,0,0,1,248,88Z\"/></svg>", "x": "<svg class=\"fx-x-ic\" viewBox=\"0 0 256 256\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z\"/></svg>"};
  var KEY='tdp-festive-2027-closed';
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function hdr(){ if(window.tdpHdr) window.tdpHdr(); }

  /* 1. greeting bar above the header */
  var closed=false; try{closed=localStorage.getItem(KEY)==='1'}catch(e){}
  var header=document.querySelector('header');
  if(!closed&&header){
    var ny=now>=NEWYEAR, bar=document.createElement('div');
    bar.className='festive-bar'+(ny?' is-ny':''); bar.setAttribute('role','region'); bar.setAttribute('aria-label','Season\u2019s greetings');
    bar.innerHTML='<div class="wrap"><span class="fx-msg">'+(ny?ICON.spark:ICON.snow)+
      (ny?'<span class="fx-long"><b>Happy New Year 2027</b> \u2014 thank you for reading The Data Pioneer.</span><span class="fx-short"><b>Happy New Year 2027</b></span>'
         :'<span class="fx-long"><b>Season\u2019s greetings</b> \u2014 wishing you a merry Christmas and a happy New Year 2027.</span><span class="fx-short"><b>Merry Christmas &amp; Happy 2027</b></span>')+
      '</span><a class="fx-link" href="/publications/">Latest research <span aria-hidden="true">\u2192</span></a>'+
      '<button type="button" class="fx-x" aria-label="Close greeting">'+ICON.x+'</button></div>';
    header.parentNode.insertBefore(bar,header);
    bar.querySelector('.fx-x').addEventListener('click',function(){
      try{localStorage.setItem(KEY,'1')}catch(e){}
      bar.classList.add('fx-out'); setTimeout(function(){bar.remove();hdr()},260);
    });
    hdr();
  }

  /* 2. gentle snowfall in the dark top sections */
  if(reduce) return;
  var heroes=document.querySelectorAll('.p-hero, .page-hero');
  Array.prototype.forEach.call(heroes,function(hero){
    var c=document.createElement('canvas'); c.className='festive-snow'; c.setAttribute('aria-hidden','true');
    hero.classList.add('has-snow'); hero.insertBefore(c,hero.firstChild);
    var ctx=c.getContext('2d'), W=0,H=0, flakes=[], raf=0, visible=true;
    function mk(anywhere){ return {x:Math.random()*W, y:anywhere?Math.random()*H:-6, r:Math.random()*1.7+0.6,
      v:Math.random()*0.3+0.18, d:Math.random()*6.283, a:Math.random()*0.4+0.25}; }
    function size(){
      var dpr=Math.min(window.devicePixelRatio||1,2); W=hero.clientWidth; H=hero.clientHeight;
      c.width=Math.round(W*dpr); c.height=Math.round(H*dpr); ctx.setTransform(dpr,0,0,dpr,0,0);
      var n=Math.round(Math.min(70,Math.max(18,W*H/15000)));
      while(flakes.length<n) flakes.push(mk(true)); flakes.length=n;
    }
    function tick(){
      ctx.clearRect(0,0,W,H); ctx.fillStyle='#ffffff';
      for(var i=0;i<flakes.length;i++){
        var f=flakes[i]; f.y+=f.v+f.r*0.12; f.d+=0.012; f.x+=Math.sin(f.d)*0.3;
        if(f.y>H+6||f.x<-6||f.x>W+6){flakes[i]=mk(false);continue}
        ctx.globalAlpha=f.a; ctx.beginPath(); ctx.arc(f.x,f.y,f.r,0,6.283); ctx.fill();
      }
      ctx.globalAlpha=1; raf=requestAnimationFrame(tick);
    }
    function go(){ if(!raf&&visible&&!document.hidden) raf=requestAnimationFrame(tick); }
    function stop(){ if(raf){cancelAnimationFrame(raf);raf=0} }
    size(); go();
    window.addEventListener('resize',function(){size()},{passive:true});
    document.addEventListener('visibilitychange',function(){document.hidden?stop():go()});
    if('IntersectionObserver' in window){
      new IntersectionObserver(function(e){visible=e[0].isIntersecting; visible?go():stop()}).observe(hero);
    }
  });
})();
