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
