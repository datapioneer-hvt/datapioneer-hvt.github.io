(function(){
  var btn=document.querySelector('.menu'),nav=document.querySelector('.navlinks');
  if(btn&&nav){
    var setOpen=function(o){nav.classList.toggle('open',o);btn.setAttribute('aria-expanded',o?'true':'false');btn.setAttribute('aria-label',o?'Close menu':'Open menu')};
    btn.addEventListener('click',function(e){e.stopPropagation();setOpen(!nav.classList.contains('open'))});
    nav.addEventListener('click',function(e){if(e.target.closest('a'))setOpen(false)});
    document.addEventListener('keydown',function(e){if(e.key==='Escape')setOpen(false)});
    document.addEventListener('click',function(e){if(nav.classList.contains('open')&&!e.target.closest('header'))setOpen(false)});
    window.addEventListener('resize',function(){if(window.innerWidth>1100)setOpen(false)});
  }
  // Publications filter
  var grid=document.getElementById('pubGrid');
  if(grid){
    var cards=[].slice.call(grid.querySelectorAll('[data-type]')),type='all',theme='all';
    var sel=document.getElementById('themeSel'),empty=document.getElementById('pubEmpty'),count=document.getElementById('pubCount');
    var apply=function(){var n=0;cards.forEach(function(c){var ok=(type==='all'||c.dataset.type===type)&&(theme==='all'||c.dataset.theme===theme);c.hidden=!ok;if(ok)n++});if(empty)empty.hidden=n>0;if(count)count.textContent=n+(n===1?' publication':' publications')};
    document.querySelectorAll('[data-ftype]').forEach(function(b){b.addEventListener('click',function(){type=b.dataset.ftype;document.querySelectorAll('[data-ftype]').forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});apply()})});
    if(sel){sel.addEventListener('change',function(){theme=sel.value;apply()})}
    var qs=new URLSearchParams(location.search),q=qs.get('theme'),qt=qs.get('type');if(q&&sel){sel.value=q;theme=q}
    if(qt&&document.querySelector('[data-ftype="'+qt+'"]')){type=qt;document.querySelectorAll('[data-ftype]').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.ftype===qt?'true':'false')})}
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
    var t0=null,dur=1100;
    function step(ts){if(!t0)t0=ts;var p=Math.min(1,(ts-t0)/dur),v=Math.max(1,Math.round(target*(1-Math.pow(1-p,3))));el.textContent=String(v).padStart(pad,'0');if(p<1)requestAnimationFrame(step)}
    requestAnimationFrame(step);
  });
})();

(function(){var h=document.querySelector('header');if(!h)return;var on=function(){h.classList.toggle('scrolled',window.scrollY>8)};on();window.addEventListener('scroll',on,{passive:true})})();


/* Themes with no published work yet: show a short "coming soon" popup instead of opening the empty page */
(function(){
  var box, txt, last, timer;
  function close(){
    if(!box||!box.classList.contains('open'))return;
    box.classList.remove('open'); clearTimeout(timer);
    if(last&&box.contains(document.activeElement)){try{last.focus({preventScroll:true})}catch(e){}}
  }
  function build(){
    box=document.createElement('div'); box.className='soon-pop';
    box.innerHTML='<div class="soon-card" role="dialog" aria-modal="false" aria-label="Coming soon"><span class="soon-dot" aria-hidden="true"></span><p aria-live="polite"></p><button type="button" class="soon-x" aria-label="Close">&times;</button></div>';
    document.body.appendChild(box); txt=box.querySelector('p');
    box.addEventListener('click',function(e){if(e.target===box||e.target.closest('.soon-x'))close()});
    document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
  }
  function open(name,msg){
    if(!box)build();
    txt.textContent='';
    var b=document.createElement('b'); b.textContent='Coming soon. ';
    txt.appendChild(b); txt.appendChild(document.createTextNode(msg||('Research on '+name+' is in preparation.')));
    box.classList.add('open');
    box.querySelector('.soon-x').focus({preventScroll:true});
    clearTimeout(timer); timer=setTimeout(close,5000);
  }
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('[data-soon]'); if(!a)return;
    e.preventDefault(); last=a; open(a.getAttribute('data-soon'),a.getAttribute('data-soon-text'));
  });
})();

/* header height as a CSS variable (used to make a section fill exactly one screen) */
(function(){var h=document.querySelector('header');if(!h)return;var set=function(){var f=document.querySelector('.festive-bar');document.documentElement.style.setProperty('--hdr',(h.offsetHeight+(f?f.offsetHeight:0))+'px')};window.tdpHdr=set;set();window.addEventListener('resize',set,{passive:true})})();
