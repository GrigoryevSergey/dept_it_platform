(function(){
  var bar = document.getElementById('progressBar');
  function onScroll(){
    if (!bar) return;
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var p = max > 0 ? Math.min(100, Math.max(0, (h.scrollTop || document.body.scrollTop) / max * 100)) : 0;
    bar.style.width = p + '%';
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', onScroll);
  onScroll();
  // copy link buttons
  document.querySelectorAll('[data-copy-link]').forEach(function(btn){
    btn.addEventListener('click', function(){
      var url = btn.getAttribute('data-copy-link') || location.href;
      var old = btn.textContent;
      function done(){ btn.textContent = 'Ссылка скопирована'; setTimeout(function(){ btn.textContent = old; }, 1600); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done).catch(function(){ prompt('Скопируйте ссылку:', url); });
      else prompt('Скопируйте ссылку:', url);
    });
  });
  // highlight current TOC item
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.pub-toc a'));
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var map = {};
    tocLinks.forEach(function(a){ map[a.getAttribute('href').slice(1)] = a; });
    var obs = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if (!e.isIntersecting) return;
        var a = map[e.target.id];
        if (!a) return;
        tocLinks.forEach(function(x){ x.classList.remove('active'); });
        a.classList.add('active');
      });
    }, {rootMargin:'-15% 0px -75% 0px'});
    Object.keys(map).forEach(function(id){
      var el = document.getElementById(id);
      if (el) obs.observe(el);
    });
  }
})();

(function(){
  var levels = [0.85, 0.92, 1, 1.08, 1.18, 1.3];
  var cur = 2;
  try {
    var saved = parseFloat(localStorage.getItem('kogda-zoom'));
    if (saved && !isNaN(saved)) {
      var near = 0; for (var i=0;i<levels.length;i++) if (Math.abs(levels[i]-saved) < Math.abs(levels[near]-saved)) near = i;
      cur = near;
    }
  } catch(e) {}
  function apply(){
    var z = levels[cur];
    document.documentElement.style.setProperty('--page-zoom', z);
    try { localStorage.setItem('kogda-zoom', z); } catch(e) {}
    document.querySelectorAll('.font-btn').forEach(function(b){
      var act = b.getAttribute('data-font');
      b.classList.toggle('active', (act==='dec' && cur>0) || (act==='inc' && cur<levels.length-1));
    });
  }
  document.querySelectorAll('.font-btn').forEach(function(btn){
    btn.addEventListener('click', function(){
      var act = btn.getAttribute('data-font');
      if (act === 'dec' && cur > 0) cur--;
      else if (act === 'inc' && cur < levels.length-1) cur++;
      else if (act === 'reset') cur = 2;
      apply();
    });
  });
  apply();
})();
