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
