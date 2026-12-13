(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const paused = () => motion.matches || document.body.classList.contains('motion-paused');
  const artwork = document.querySelector('.world-art img,.contact-arm img');
  function loadRobots() {
    if (motion.matches || !window.WebGL2RenderingContext) return;
    motion.removeEventListener('change',loadRobots);
    import('./robot-scene.js').then(module => module.startRobots(motion))
      .catch(error => console.warn('Using static robot artwork',error));
  }
  if (artwork) {
    motion.addEventListener('change',loadRobots);
    if (artwork.complete) loadRobots();
    else artwork.addEventListener('load',loadRobots,{once:true});
  }
  if (document.querySelector('.pre-hero__stage')) {
    import('./don-motion.js').catch(error => console.warn('Using static Don-Bot artwork',error));
  }

  // Native navigation stays in charge of history, fragments, downloads and modifier keys.
  const feedback = new WeakMap();
  document.addEventListener('click',event=>{
    const link = event.target.closest('a[href]');
    if (!link || paused() || !link.animate || event.button !== 0) return;
    feedback.get(link)?.cancel();
    const effect = link.animate([
      {scale:'.98',opacity:.68},
      {scale:'1',opacity:1}
    ],{duration:280,easing:'cubic-bezier(.18,.78,.22,1)'});
    feedback.set(link,effect);
  },true);
  const skipIfPaused = event => {
    if (paused()) event.viewTransition?.skipTransition();
  };
  window.addEventListener('pageswap',skipIfPaused);
  window.addEventListener('pagereveal',skipIfPaused);
})();
