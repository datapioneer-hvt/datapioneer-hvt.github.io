(function(){
  var btn=document.querySelector('.menu'),nav=document.querySelector('.navlinks');
  if(btn&&nav){btn.addEventListener('click',function(){var o=nav.classList.toggle('open');btn.setAttribute('aria-expanded',o?'true':'false')})}
  // Publications filter
  var grid=document.getElementById('pubGrid');
  if(grid){
    var cards=[].slice.call(grid.querySelectorAll('[data-type]')),type='all',theme='all';
    var sel=document.getElementById('themeSel'),empty=document.getElementById('pubEmpty'),count=document.getElementById('pubCount');
    var apply=function(){var n=0;cards.forEach(function(c){var ok=(type==='all'||c.dataset.type===type)&&(theme==='all'||c.dataset.theme===theme);c.hidden=!ok;if(ok)n++});if(empty)empty.hidden=n>0;if(count)count.textContent=n+(n===1?' publication':' publications')};
    document.querySelectorAll('[data-ftype]').forEach(function(b){b.addEventListener('click',function(){type=b.dataset.ftype;document.querySelectorAll('[data-ftype]').forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});apply()})});
    if(sel){sel.addEventListener('change',function(){theme=sel.value;apply()})}
    var q=new URLSearchParams(location.search).get('theme');if(q&&sel){sel.value=q;theme=q}
    apply();
  }
  // Copy citation
  document.querySelectorAll('[data-copy]').forEach(function(b){b.addEventListener('click',function(){var el=document.getElementById(b.dataset.copy);var t=el.textContent.trim();
    var done=function(){b.textContent='COPIED ✓'};var sel=function(){var r=document.createRange();r.selectNodeContents(el);var s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='SELECTED — PRESS CTRL+C'};
    try{navigator.clipboard.writeText(t).then(done,sel)}catch(e){sel()}})});
})();
(function(){
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Reveal on scroll
  var els=[].slice.call(document.querySelectorAll('[data-reveal]'));
  if('IntersectionObserver' in window&&!reduce){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.15,rootMargin:'0px 0px -40px 0px'});
    els.forEach(function(el){io.observe(el)});
  } else els.forEach(function(el){el.classList.add('in')});
  // Count-up numbers
  [].slice.call(document.querySelectorAll('[data-count]')).forEach(function(el){
    var target=parseInt(el.getAttribute('data-count'),10),pad=el.textContent.trim().length;
    if(reduce){return}
    var t0=null,dur=1400;el.textContent=String(0).padStart(pad,'0');
    function step(ts){if(!t0)t0=ts;var p=Math.min(1,(ts-t0)/dur),v=Math.round(target*(1-Math.pow(1-p,3)));el.textContent=String(v).padStart(pad,'0');if(p<1)requestAnimationFrame(step)}
    setTimeout(function(){requestAnimationFrame(step)},400);
  });
})();
