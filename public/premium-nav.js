(() => {
  const groups = {
    home: {
      href: '/', kicker: 'The shortest route in', title: 'Start with the work.',
      cards: [
        ['Position', 'Home', 'What aegntic builds, how it works, and the cleanest way to begin.', '/'],
        ['Proof', 'Selected systems', 'Production work you can open, inspect, and judge for yourself.', '/#work'],
        ['Thinking', 'Research', 'Notes on agents, architecture, privacy, and production reality.', '/research/']
      ]
    },
    systems: {
      href: '/systems/', kicker: 'Infrastructure that remembers', title: 'Systems for durable work.',
      cards: [
        ['Operating system', 'Cognitive OS', 'A multi-harness execution stack with memory, verification, and safety gates.', '/cognitive-os/'],
        ['Coordination', 'clawREFORM', 'A self-evolving agent operating system for coordinated work.', 'https://clawreform.com'],
        ['Memory', 'Prologue', 'Discovery and memory infrastructure that cuts repeat setup from the stack.', 'https://logue.pro']
      ]
    },
    agents: {
      href: '/agents/', kicker: 'Purpose-built operators', title: 'Agents with a real job.',
      cards: [
        ['Autonomous builder', 'Don-Bot', 'Hand off multi-hour builds, recover cleanly from crashes, and approve key moves from Telegram or WhatsApp.', 'https://don.aegntic.ai/'],
        ['Project updates', 'Echo', 'Keeps project evidence separate and prepares updates for your approval.', 'https://echo.aegntic.ai/'],
        ['Evidence', 'veritas-operator', 'Coordinates retrieval, synthesis, and verification as one research pipeline.', '/projects/veritas-operator/'],
        ['Sovereign memory', 'obsidian-indexer', 'Turns local vaults into agent-readable, locally controlled memory.', '/projects/obsidian-indexer/']
      ]
    },
    plugins: {
      href: '/plugins/', kicker: 'Capability, packaged', title: 'Install better judgment.',
      cards: [
        ['Workflows', 'aegntic Skills', 'Production playbooks for deciding, building, checking, and shipping.', '/skills/'],
        ['Research', 'Tab Harvest', 'Turns open browser work into structured intelligence and a knowledge graph.', 'https://github.com/aegntic/tab-harvest'],
        ['Visual tooling', 'mcp.graphics', 'A graphics-focused MCP surface for agent-driven visual production.', '/projects/mcp-graphics/']
      ]
    },
    products: {
      href: '/products/', kicker: 'Clear things you can use', title: 'Products with an outcome.',
      cards: [
        ['Autonomous builder', 'Don-Bot', 'Slice 01 crash-proof starter drops Dec 1. Watch and test the build in the open.', 'https://don.aegntic.ai/'],
        ['AI visibility', 'Algomaxx', 'See when AI answers mention your business and which sources they cite.', 'https://algomaxx.ing/'],
        ['Browser research', 'Tab Harvest', 'Open tabs and transcripts, connected into a knowledge graph.', 'https://github.com/aegntic/tab-harvest'],
        ['Developer ecosystem', 'CLDCDE', 'Tools, patterns, and infrastructure for agentic development.', 'https://cldcde.cc'],
        ['Failure intelligence', 'prompt.fail', 'A public surface for prompt failures and agent edge cases.', 'https://prompt.fail']
      ]
    },
    contact: {
      href: '/#contact', kicker: 'One accountable builder', title: 'Bring the bottleneck.',
      cards: [
        ['Build', 'Agent build', 'A purpose-built agent for a defined task.', '/#contact', 'Agent build'],
        ['Connect', 'Workflow automation', 'Connect repeated steps and fragile hand-offs.', '/#contact', 'Workflow automation'],
        ['Own', 'Internal tool', 'A focused tool shaped around your team.', '/#contact', 'Internal tool']
      ]
    }
  };

  const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const cardMarkup = card => `<a class="ae-menu-card" href="${esc(card[3])}"${card[4] ? ` data-enquiry="${esc(card[4])}"` : ''}><span class="ae-menu-card__meta">${esc(card[0])}</span><span class="ae-menu-card__body"><h3>${esc(card[1])}</h3><p>${esc(card[2])}</p></span></a>`;
  const panelMarkup = ([key, group]) => `<section class="ae-menu__panel" data-ae-panel="${key}" aria-hidden="true"><div class="ae-menu__panel-head"><div><span class="ae-menu__kicker">${esc(group.kicker)}</span><h2 class="ae-menu__title">${esc(group.title)}</h2></div><span class="ae-menu__count">${String(group.cards.length).padStart(2,'0')} selections</span></div><div class="ae-menu__carousel" role="region" aria-roledescription="carousel" tabindex="0" aria-label="${esc(key)} selections">${group.cards.map(cardMarkup).join('')}</div><div class="ae-menu__controls"><p class="ae-menu__hint">Swipe, scroll, or use the arrow keys</p><div class="ae-menu__arrows"><button class="ae-menu__arrow" type="button" data-ae-scroll="-1" aria-label="Scroll ${esc(key)} selections left"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="ae-menu__arrow" type="button" data-ae-scroll="1" aria-label="Scroll ${esc(key)} selections right"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></div></section>`;

  function mount() {
    if (document.querySelector('.ae-global-nav')) return;
    const shell = document.createElement('div');
    shell.innerHTML = `<header class="ae-global-nav"><a class="ae-global-mark" href="/" aria-label="aegntic home"><img src="/ae-logo.webp" alt="aegntic"></a><button class="ae-menu-trigger" type="button" aria-label="Menu" aria-expanded="false" aria-controls="ae-command-menu"><span class="ae-menu-trigger__label" aria-hidden="true"><span class="ae-menu-label">Menu</span><span class="ae-menu-close">Close</span></span><span class="ae-menu-trigger__disc" aria-hidden="true"></span></button></header><nav class="ae-menu" id="ae-command-menu" aria-hidden="true" aria-label="Primary navigation"><div class="ae-menu__veil" data-ae-close></div><div class="ae-menu__shell"><div class="ae-menu__grid"><div class="ae-menu__index"><span class="ae-menu__eyebrow">aegntic / operating surface</span><div class="ae-menu__list">${Object.entries(groups).map(([key,group]) => `<a class="ae-menu__link" href="${group.href}" data-ae-menu-key="${key}">/${key}</a>`).join('')}</div><div class="ae-menu__foot"><a href="/research/">Research</a><a href="/blog/">Writing</a><a href="https://github.com/aegntic">GitHub</a></div></div><div class="ae-menu__stage">${Object.entries(groups).map(panelMarkup).join('')}</div></div></div></nav>`;
    document.body.prepend(...shell.childNodes);
    document.body.classList.add('ae-nav-mounted');
    document.querySelectorAll('body > .nav, body > #site-menu').forEach(el => el.setAttribute('aria-hidden','true'));

    const trigger = document.querySelector('.ae-menu-trigger');
    const menu = document.getElementById('ae-command-menu');
    const links = [...menu.querySelectorAll('[data-ae-menu-key]')];
    const panels = [...menu.querySelectorAll('[data-ae-panel]')];
    const mark = document.querySelector('.ae-global-mark');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const inertBefore = new Map();
    menu.inert = true;
    mark.insertAdjacentHTML('beforeend', '<img class="ae-mark-dimensional" src="/assets/ae-logo-FINAL-nb.png" alt="" aria-hidden="true">');
    if (location.pathname !== '/' && !/^\/home\/?$/.test(location.pathname)) {
      const parent = /^\/blog\/[^/]+/.test(location.pathname) ? ['/blog/', 'Back to writing'] : /^\/projects\/[^/]+/.test(location.pathname) ? ['/projects/', 'Back to projects'] : ['/', 'Back to home'];
      const back = document.createElement('a');
      back.className = 'ae-page-back';
      back.href = parent[0];
      back.setAttribute('aria-label', parent[1]);
      back.innerHTML = '<span aria-hidden="true">←</span> Back';
      document.querySelector('.ae-global-nav').append(back);
    }
    document.addEventListener('keydown', event => {if (event.key === 'Tab') document.body.classList.add('ae-keyboard');});
    document.addEventListener('pointerdown', () => document.body.classList.remove('ae-keyboard'));
    const enquiryScript = document.createElement('script');
    enquiryScript.src = '/enquiry.js';
    document.head.append(enquiryScript);
    const enquiryStyle = document.createElement('link');
    enquiryStyle.rel = 'stylesheet';
    enquiryStyle.href = '/enquiry.css';
    document.head.append(enquiryStyle);
    let active = 'home';
    const path = location.pathname;
    const routeKey = /^\/(systems|cognitive-os)/.test(path)?'systems':path.startsWith('/agents')?'agents':/^\/(plugins|skills)/.test(path)?'plugins':/^\/(products|audits)/.test(path)?'products':path==='/'&&location.hash==='#contact'?'contact':'home';
    links.forEach(link => {if (link.dataset.aeMenuKey === routeKey) link.setAttribute('aria-current','page');});

    function activate(key) {
      if (!groups[key]) return;
      active = key;
      links.forEach(link => {
        const selected = link.dataset.aeMenuKey === key;
        link.classList.toggle('is-active', selected);
      });
      panels.forEach(panel => {
        const selected = panel.dataset.aePanel === key;
        panel.classList.toggle('is-active', selected);
        panel.setAttribute('aria-hidden', selected ? 'false' : 'true');
        panel.inert = !selected;
        if (selected) panel.querySelector('.ae-menu__carousel').scrollLeft = 0;
      });
    }

    function setOpen(open) {
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      menu.setAttribute('aria-hidden', open ? 'false' : 'true');
      document.body.classList.toggle('ae-menu-open', open);
      trigger.setAttribute('aria-label', open ? 'Close' : 'Menu');
      menu.inert = !open;
      if (open) {
        [...document.body.children].filter(element => element !== menu && !element.classList.contains('ae-global-nav') && element.tagName !== 'SCRIPT' && element.tagName !== 'DIALOG').forEach(element => {
          inertBefore.set(element, element.inert);
          element.inert = true;
        });
        mark.classList.remove('is-retreated');
      } else {
        inertBefore.forEach((value, element) => { element.inert = value; });
        inertBefore.clear();
      }
      if (open) activate(active);
      if (open) links.find(link => link.dataset.aeMenuKey === active)?.focus({preventScroll:true});
    }

    document.addEventListener('ae:close-menu', () => setOpen(false));
    menu.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (link && !event.defaultPrevented) {setOpen(false);trigger.focus({preventScroll:true});}
    });

    trigger.addEventListener('click', () => setOpen(trigger.getAttribute('aria-expanded') !== 'true'));
    menu.querySelector('[data-ae-close]').addEventListener('click', () => {
      setOpen(false);
      trigger.focus({preventScroll:true});
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Tab' && trigger.getAttribute('aria-expanded') === 'true') {
        const focusable = [mark, trigger, ...document.querySelectorAll('.ae-page-back'), ...menu.querySelectorAll('a,button,[tabindex="0"]')].filter(element => !element.closest('[inert]') && element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden');
        const index = focusable.indexOf(document.activeElement);
        if (event.shiftKey && index <= 0) {event.preventDefault();focusable.at(-1).focus();}
        else if (!event.shiftKey && (index === focusable.length - 1 || index < 0)) {event.preventDefault();focusable[0].focus();}
      }
      if (event.key === 'Escape' && trigger.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        trigger.focus({preventScroll:true});
      }
    });
    links.forEach(link => {
      const key = link.dataset.aeMenuKey;
      link.addEventListener('mouseenter', () => activate(key));
      link.addEventListener('focus', () => activate(key));
    });
    panels.forEach(panel => {
      const carousel = panel.querySelector('.ae-menu__carousel');
      carousel.addEventListener('keydown', event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        carousel.scrollBy({left:(event.key === 'ArrowRight' ? 1 : -1) * carousel.clientWidth * .72,behavior:'instant'});
      });
      const arrows = [...panel.querySelectorAll('[data-ae-scroll]')];
      const syncArrows = () => {
        const maxScroll = carousel.scrollWidth - carousel.clientWidth;
        arrows.forEach(arrow => {
          const direction = Number(arrow.dataset.aeScroll);
          arrow.disabled = direction < 0 ? carousel.scrollLeft <= 1 : carousel.scrollLeft >= maxScroll - 1;
        });
      };
      arrows.forEach(arrow => arrow.addEventListener('click', () => {
        const direction = Number(arrow.dataset.aeScroll);
        carousel.scrollBy({left: direction * carousel.clientWidth * .72, behavior: 'smooth'});
      }));
      carousel.addEventListener('scroll', syncArrows, {passive: true});
      window.addEventListener('resize', syncArrows);
      syncArrows();
    });

    activate(routeKey);

    // Compact footer index; no second carousel or two-tap navigation.
    const footerLinks = [...document.querySelectorAll('[data-footer-key]')];
    const footerNavigation = document.querySelector('.ae-footer-navigation');
    let footerTween;
    let highlightedFooter;
    function highlightFooter(link, animate = true) {
      if (!link || (highlightedFooter === link && animate)) return;
      footerTween?.kill();
      highlightedFooter = link;
      footerLinks.forEach(item => {
        item.classList.toggle('is-active', item === link);
        const description = item.parentElement.querySelector('.ae-footer-description');
        if (description) description.textContent = '';
      });
      const output = link.parentElement.querySelector('.ae-footer-description');
      const source = document.getElementById(link.getAttribute('aria-describedby'));
      if (!output || !source) return;
      const text = source.textContent;
      if (!animate || reduced.matches || !window.gsap) {output.textContent = text; return;}
      const progress = {characters:0};
      footerTween = window.gsap.to(progress, {characters:text.length, duration:.6, ease:'none',
        onUpdate:() => {output.textContent = text.slice(0, Math.floor(progress.characters));},
        onComplete:() => {output.textContent = text;}
      });
    }
    footerLinks.forEach(link => {
      const current = link.dataset.footerKey === routeKey;
      if (current) link.setAttribute('aria-current', 'page');
      link.addEventListener('mouseenter', () => highlightFooter(link));
      link.addEventListener('focus', () => highlightFooter(link, false));
    });
    const currentFooter = footerLinks.find(link => link.dataset.footerKey === routeKey);
    highlightFooter(currentFooter, false);
    footerNavigation?.addEventListener('mouseleave', () => highlightFooter(footerLinks.find(link => link === document.activeElement) || currentFooter));
    footerNavigation?.addEventListener('focusout', event => {
      if (!footerNavigation.contains(event.relatedTarget)) highlightFooter(currentFooter);
    });
    reduced.addEventListener('change', () => highlightFooter(highlightedFooter, false));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) highlightFooter(highlightedFooter, false);
    });
    trigger.setAttribute('aria-label', 'Menu');

    // Blog reading gets its own scroll viewport: the revealed header occupies
    // separate layout space rather than covering the article underneath it.
    const nav = document.querySelector('.ae-global-nav');
    const readingPage = /^\/blog(?:\/|$)/.test(location.pathname);
    let scroller = window;
    let viewport;
    if (readingPage) {
      viewport = document.createElement('div');
      viewport.className = 'ae-reading-viewport';
      viewport.setAttribute('tabindex', '0');
      viewport.setAttribute('aria-label', 'Writing content');
      [...document.body.children].filter(element =>
        element !== nav && element !== menu &&
        !['SCRIPT', 'STYLE', 'LINK', 'DIALOG'].includes(element.tagName)
      ).forEach(element => viewport.append(element));
      document.body.append(viewport);
      document.body.classList.add('ae-reading-layout');
      scroller = viewport;
    }
    // Non-blog pages retain window scrolling for ScrollTrigger. Their painted
    // content viewport starts at the moving header edge, never behind it.
    const contentRegions = readingPage ? [] : [...document.querySelectorAll('main, body > footer')];
    let clearanceFrame = 0;
    let clearanceUntil = 0;
    function updateClearance() {
      clearanceFrame = 0;
      const edge = Math.max(0, nav.getBoundingClientRect().bottom);
      contentRegions.forEach(region => {
        const top = Math.max(0, edge - region.getBoundingClientRect().top);
        region.style.clipPath = `inset(${top}px 0 0 0)`;
      });
      if (performance.now() < clearanceUntil) clearanceFrame = requestAnimationFrame(updateClearance);
    }
    function refreshClearance() {
      if (readingPage) return;
      clearanceUntil = performance.now() + (reduced.matches ? 0 : 260);
      if (!clearanceFrame) clearanceFrame = requestAnimationFrame(updateClearance);
    }
    if (!readingPage) {
      document.addEventListener('focusin', event => {
        const target = event.target;
        if (!contentRegions.some(region => region.contains(target))) return;
        const edge = Math.max(0, nav.getBoundingClientRect().bottom);
        const top = target.getBoundingClientRect().top;
        if (top < edge + 8) window.scrollBy({top:top - edge - 8, behavior:'instant'});
        refreshClearance();
      });
    }
    const scrollPosition = () => Math.max(0, readingPage ? viewport.scrollTop : window.scrollY);
    let lastPosition = scrollPosition();
    let direction = 0;
    let distance = 0;
    let frame = 0;
    let layoutUntil = 0;
    function showHeader(show) {
      if (readingPage && nav.classList.contains('is-hidden') === show) layoutUntil = performance.now() + (reduced.matches ? 0 : 240);
      nav.classList.toggle('is-hidden', !show);
      document.body.classList.toggle('ae-header-hidden', !show);
      refreshClearance();
    }
    function measureHeader() {
      document.documentElement.style.setProperty('--ae-header-height', `${Math.ceil(nav.getBoundingClientRect().height)}px`);
      refreshClearance();
    }
    function updateHeader() {
      frame = 0;
      refreshClearance();
      const position = scrollPosition();
      const delta = position - lastPosition;
      lastPosition = position;
      if (position <= 8 || trigger.getAttribute('aria-expanded') === 'true' || (document.body.classList.contains('ae-keyboard') && nav.contains(document.activeElement))) {
        direction = 0;
        distance = 0;
        showHeader(true);
        return;
      }
      // Resizing a bottom-pinned viewport can clamp scrollTop; it is not user intent.
      if (readingPage && performance.now() < layoutUntil) return;
      if (!delta) return;
      const nextDirection = Math.sign(delta);
      distance = nextDirection === direction ? distance + Math.abs(delta) : Math.abs(delta);
      direction = nextDirection;
      if (distance >= 8) {showHeader(direction < 0);distance = 0;}
    }
    scroller.addEventListener('scroll', () => {if (!frame) frame = requestAnimationFrame(updateHeader);}, {passive:true});
    nav.addEventListener('focusin', () => showHeader(true));
    trigger.addEventListener('click', () => showHeader(true));
    window.addEventListener('resize', measureHeader, {passive:true});
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(measureHeader).observe(nav);
    measureHeader();
    if (readingPage) {
      // Hash navigation remains within the reading viewport, including initial links.
      const scrollToHash = () => {
        if (!location.hash) return;
        let id;
        try {id = decodeURIComponent(location.hash.slice(1));} catch {return;}
        document.getElementById(id)?.scrollIntoView({block:'start'});
      };
      window.addEventListener('hashchange', scrollToHash);
      requestAnimationFrame(scrollToHash);
    }
    updateHeader();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once:true}); else mount();
})();

// Shared identity motion, intentionally independent of the header mark.
(() => {
  if (document.querySelector('script[src="/afterimage.js"]')) return;
  const script = document.createElement('script');
  script.src = '/afterimage.js';
  script.defer = true;
  document.head.append(script);
})();
