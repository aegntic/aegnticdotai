/* AEGNTIC Afterimage: shared non-header identity motion. */
(() => {
  if (window.__aeAfterimageMounted) return;
  window.__aeAfterimageMounted = true;
  const base = '/assets/afterimage/';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Chromium supports VP9's alpha channel. Other engines get a native animated WebP.
  const alphaVideo = /(?:Chrome|Chromium|Edg|OPR)\//.test(navigator.userAgent) &&
    !/(?:CriOS|FxiOS|EdgiOS|iPhone|iPad|iPod)/.test(navigator.userAgent) &&
    !!document.createElement('video').canPlayType('video/webm; codecs="vp9"');
  const records = new Set();
  const observed = new WeakMap();
  const css = document.createElement('style');
  css.textContent = `
    .ae-afterimage{position:relative;display:inline-block;vertical-align:middle;flex:none;aspect-ratio:1;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;filter:none!important;overflow:visible}
    .ae-site-footer__mark>.ae-afterimage{display:block;width:100%;height:100%}
    .mark-skills>.ae-afterimage{width:55px;height:55px}
    .ae-afterimage.aj3-logo{display:block;width:96px;height:96px;margin:0 auto 14px}
    .ae-afterimage>img,.ae-afterimage>video{position:absolute!important;inset:0!important;display:block;width:100%!important;height:100%!important;max-width:none!important;object-fit:contain;margin:0!important;padding:0!important;background:transparent!important;border:0!important;border-radius:0!important;filter:none!important;transform:none!important;transition:none!important}
    .ae-afterimage>video{opacity:0}
    .ae-afterimage.is-playing>video{opacity:1}
    .ae-afterimage.is-playing>.ae-afterimage-poster{visibility:hidden}
    .ae-afterimage[data-surface="dark"]{mix-blend-mode:screen}
  `;
  document.head.append(css);

  function refresh(record) {
    const active = record.visible && !reduced.matches && !document.hidden;
    if (!active) {
      if (record.video) record.video.pause();
      // Hold a still when reduced motion is requested or the page is hidden.
      record.host.classList.remove('is-playing');
      if (record.poster.dataset.animated) {
        record.poster.src = record.still;
        delete record.poster.dataset.animated;
      }
      return;
    }
    if (!record.dark && alphaVideo && !record.videoFailed) {
      if (!record.video) {
        const video = document.createElement('video');
        video.muted = true;
        video.defaultMuted = true;
        video.loop = true;
        video.playsInline = true;
        video.preload = 'none';
        video.setAttribute('aria-hidden', 'true');
        video.addEventListener('playing', () => record.host.classList.add('is-playing'));
        video.addEventListener('error', () => {
          record.videoFailed = true;
          video.remove();
          record.video = null;
          record.host.classList.remove('is-playing');
          refresh(record);
        }, {once:true});
        record.video = video;
        record.host.append(video);
        video.src = base + 'light.webm';
      }
      record.video.play().catch(() => {
        record.videoFailed = true;
        record.video?.remove();
        record.video = null;
        record.host.classList.remove('is-playing');
        refresh(record);
      });
    } else if (!record.poster.dataset.animated) {
      record.poster.src = base + (record.dark ? 'dark.webp' : 'light-fallback.webp');
      record.poster.dataset.animated = 'true';
    }
  }

  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      const record = observed.get(entry.target);
      if (!record) continue;
      record.visible = entry.isIntersecting;
      refresh(record);
    }
  }, {rootMargin:'120px',threshold:0}) : null;

  function mount(target, footer = false) {
    if (target.closest('header, .ae-global-mark, .don-header') || target.matches('.ae-afterimage') ||
        target.querySelector('.ae-afterimage')) return;
    const dark = footer && !!target.closest('.don-dark-theme');
    const host = document.createElement('span');
    host.className = 'ae-afterimage' + (target.classList.contains('aj3-logo') ? ' aj3-logo' : '');
    host.dataset.surface = dark ? 'dark' : 'light';
    const poster = document.createElement('img');
    poster.className = 'ae-afterimage-poster';
    poster.alt = footer ? '' : (target.getAttribute('alt') || 'aegntic');
    poster.width = poster.height = 384;
    const still = base + (dark ? 'dark-poster.webp' : 'poster.webp');
    poster.src = still;
    host.append(poster);
    if (footer) target.replaceChildren(host); else target.replaceWith(host);
    const record = {host, poster, still, dark, visible: !observer, video:null, videoFailed:false};
    records.add(record);
    observed.set(host,record);
    if (observer) observer.observe(host); else refresh(record);
  }
  function scan(root = document) {
    if (root.nodeType !== 1 && root !== document) return;
    const footerSelector = 'footer.ae-site-footer .ae-site-footer__mark';
    const imageSelector = '.mark-skills > img:not(.ae-afterimage-poster), img.aj3-logo';
    if (root.matches?.(footerSelector)) mount(root,true);
    if (root.matches?.(imageSelector)) mount(root);
    root.querySelectorAll(footerSelector).forEach(target => mount(target,true));
    root.querySelectorAll(imageSelector).forEach(target => mount(target));
  }
  scan();
  new MutationObserver(changes => {
    for (const change of changes) for (const node of change.addedNodes) scan(node);
    for (const record of records) if (!record.host.isConnected) {
      record.video?.pause();
      observer?.unobserve(record.host);
      records.delete(record);
    }
  }).observe(document.body,{childList:true,subtree:true});
  const update = () => records.forEach(refresh);
  reduced.addEventListener('change',update);
  document.addEventListener('visibilitychange',update);
})();
