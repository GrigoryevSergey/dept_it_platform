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

(function(){
  function ready(fn){ if(document.readyState!=='loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }
  ready(function(){
    var figures = Array.prototype.slice.call(document.querySelectorAll('.story figure'));
    if (!figures.length) return;
    var images = figures.map(function(f){ return f.querySelector('img'); }).filter(Boolean);
    if (!images.length) return;
    var lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.setAttribute('role','dialog'); lb.setAttribute('aria-modal','true'); lb.setAttribute('aria-label','Image viewer');
    lb.innerHTML = '<button type="button" class="lightbox-close" aria-label="Close">×</button>' +
      '<button type="button" class="lightbox-prev" aria-label="Previous image">‹</button>' +
      '<button type="button" class="lightbox-next" aria-label="Next image">›</button>' +
      '<figure class="lightbox-figure"><img class="lightbox-img" alt=""><figcaption class="lightbox-caption"></figcaption></figure>';
    document.documentElement.appendChild(lb);
    var imgEl = lb.querySelector('.lightbox-img');
    var capEl = lb.querySelector('.lightbox-caption');
    var prevBtn = lb.querySelector('.lightbox-prev');
    var nextBtn = lb.querySelector('.lightbox-next');
    var closeBtn = lb.querySelector('.lightbox-close');
    var current = -1, lastFocus = null;

    function show(i){
      current = (i + images.length) % images.length;
      var img = images[current];
      var fig = img.closest('figure');
      var cap = fig ? fig.querySelector('figcaption') : null;
      imgEl.src = img.currentSrc || img.src;
      imgEl.alt = img.alt || '';
      capEl.textContent = cap ? cap.textContent.trim() : '';
      capEl.style.display = cap && cap.textContent.trim() ? '' : 'none';
      lb.classList.remove('is-zoomed');
      prevBtn.disabled = images.length < 2;
      nextBtn.disabled = images.length < 2;
    }
    function open(i){
      lastFocus = document.activeElement;
      show(i);
      lb.classList.add('open');
      document.body.classList.add('lightbox-open');
      closeBtn.focus();
    }
    function close(){
      lb.classList.remove('open','is-zoomed');
      document.body.classList.remove('lightbox-open');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    images.forEach(function(img, i){
      img.setAttribute('tabindex','0');
      img.setAttribute('role','button');
      img.setAttribute('aria-label','Увеличить изображение: ' + (img.alt || ''));
      img.addEventListener('click', function(e){ e.preventDefault(); open(i); });
      img.addEventListener('keydown', function(e){ if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); open(i); } });
    });
    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', function(e){ e.stopPropagation(); show(current - 1); });
    nextBtn.addEventListener('click', function(e){ e.stopPropagation(); show(current + 1); });
    lb.addEventListener('click', function(e){
      if (e.target === lb) { close(); return; }
      if (e.target === imgEl) lb.classList.toggle('is-zoomed');
    });
    document.addEventListener('keydown', function(e){
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(current - 1);
      else if (e.key === 'ArrowRight') show(current + 1);
    });
  });
})();

(function(){
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'to-top';
  var en = (document.documentElement.lang || 'ru').toLowerCase().indexOf('en') === 0;
  btn.setAttribute('aria-label', en ? 'Back to top' : 'Наверх');
  btn.innerHTML = '↑ <span>' + (en ? 'Top' : 'Наверх') + '</span>';
  document.documentElement.appendChild(btn);
  function update(){
    if (window.scrollY > 360 || document.documentElement.scrollTop > 360) btn.classList.add('show');
    else btn.classList.remove('show');
  }
  window.addEventListener('scroll', update, {passive:true});
  window.addEventListener('resize', update);
  update();
  btn.addEventListener('click', function(){
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({top:0, behavior: reduce ? 'auto' : 'smooth'});
  });
})();

(function(){
  var toc = document.querySelector('details.pub-toc');
  if (toc && window.matchMedia && window.matchMedia('(max-width:900px)').matches) {
    toc.open = false;
  }
})();

(function(){
  var btn = document.querySelector('.menu-toggle');
  var nav = document.querySelector('.site-nav');
  var overlay = document.querySelector('.menu-overlay');
  var closeBtn = document.querySelector('.menu-close');
  if (!btn || !nav) return;
  function setMenu(open) {
    nav.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    if (overlay) overlay.classList.toggle('show', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  btn.addEventListener('click', function(){ setMenu(!nav.classList.contains('open')); });
  if (closeBtn) closeBtn.addEventListener('click', function(){ setMenu(false); });
  if (overlay) overlay.addEventListener('click', function(){ setMenu(false); });
  nav.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', function(){ setMenu(false); }); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') setMenu(false); });
  window.addEventListener('resize', function(){ if (window.innerWidth > 780) setMenu(false); });
})();
