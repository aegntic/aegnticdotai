#!/usr/bin/env node
/**
 * Static site generator for aegntic.ai
 * Builds blog, research, projects, audits into public/ so Vite copies them to dist/.
 * Uses system pandoc for markdown. No new npm deps.
 */
import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  rmSync,
  existsSync,
  cpSync,
} from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCatalogues } from './build-catalogues.mjs';
import { syncSharedShell } from './sync-shared-shell.mjs';
import { withSharedFooter } from './shared-footer.mjs';
import { retrospectiveDate, archiveDateLabel, postOrder } from './blog-dates.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const BLOG_SRC = join(ROOT, 'public/content/blog');
const PROJECTS_SRC = join(ROOT, 'content/projects.json');
const OUT = join(ROOT, 'public');
const SITE = 'https://aegntic.ai';

function esc(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseTags(raw = '') {
  return [...String(raw).matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
}

function parseDate(s = '') {
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDate(d) {
  if (!d) return '';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function parseFrontmatter(raw) {
  if (!raw.startsWith('---')) return { meta: {}, body: raw };
  const end = raw.indexOf('\n---', 3);
  if (end === -1) return { meta: {}, body: raw };
  const fm = raw.slice(3, end).trim();
  const body = raw.slice(end + 4).replace(/^\s+/, '');
  const meta = {};
  for (const line of fm.split('\n')) {
    const i = line.indexOf(':');
    if (i === -1) continue;
    const k = line.slice(0, i).trim();
    let v = line.slice(i + 1).trim();
    if (
      (v.startsWith("'") && v.endsWith("'")) ||
      (v.startsWith('"') && v.endsWith('"'))
    ) {
      v = v.slice(1, -1);
    }
    meta[k] = v;
  }
  return { meta, body };
}

function authorLd(authorField = '') {
  const person = {
    '@type': 'Person',
    name: 'Mattae Cooper',
    url: SITE,
  };
  const raw = String(authorField || '').trim();
  if (!raw) return person;
  const comma = raw.indexOf(',');
  if (comma === -1) {
    person.name = raw;
    return person;
  }
  person.name = raw.slice(0, comma).trim();
  const jobTitle = raw.slice(comma + 1).trim();
  if (jobTitle) person.jobTitle = jobTitle;
  return person;
}

function plainFaqText(markdown) {
  return String(markdown)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
    .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractFaqs(markdown) {
  const lines = String(markdown).split('\n');
  const start = lines.findIndex((line) => line.trim() === '## FAQ');
  if (start === -1) return [];
  const faqs = [];
  let question = '';
  let answer = [];
  const flush = () => {
    const text = plainFaqText(answer.join('\n'));
    if (question && text) faqs.push({ question: plainFaqText(question), text });
    question = '';
    answer = [];
  };
  for (const line of lines.slice(start + 1)) {
    if (/^## /.test(line)) break;
    const heading = line.match(/^###\s+(.+)$/);
    if (heading) {
      flush();
      question = heading[1].trim();
      continue;
    }
    if (question) answer.push(line);
  }
  flush();
  return faqs;
}

function blogJsonLd(post) {
  const url = `${SITE}/blog/${post.slug}/`;
  const posting = {
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description || post.title,
    datePublished: post.date ? post.date.toISOString().slice(0, 10) : undefined,
    author: authorLd(post.author),
    mainEntityOfPage: url,
  };
  const faqs = extractFaqs(post.body);
  if (!faqs.length) {
    return {
      '@context': 'https://schema.org',
      ...posting,
    };
  }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      posting,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE}/blog/` },
          { '@type': 'ListItem', position: 3, name: post.title, item: url },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.text },
        })),
      },
    ],
  };
}

function mdToHtml(markdown) {
  return execFileSync(
    'pandoc',
    ['-f', 'markdown', '-t', 'html5', '--wrap=none'],
    { input: markdown, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 },
  );
}

function shell({
  title,
  description,
  canonical,
  body,
  active = '',
  jsonLd = null,
}) {
  const ld = jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(canonical)}">
  <meta name="theme-color" content="#e9eef1">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${SITE}/og-aegntic-skeleton.png">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <link rel="stylesheet" href="/site.css">
  <link rel="stylesheet" href="/design-system.css">
  <link rel="stylesheet" href="/premium-nav.css">
  <script src="/premium-nav.js" defer></script>
  ${ld}
</head>
<body>
  <noscript><nav aria-label="Basic navigation"><a href="/">Home</a> · <a href="/products/">Products</a> · <a href="/#contact">Contact</a></nav></noscript>
  ${body}
  <footer class="footer">
    <img src="/ae-logo.webp" alt="AEGNTIC" style="height:1.75rem;width:auto;opacity:.5;margin:0 auto">
    <div class="footer-links">
      <a href="/systems/">Systems</a>
      <a href="/agents/">Agents</a>
      <a href="/plugins/">Plugins</a>
      <a href="/products/">Products</a>
      <a href="/research/">Research</a>
      <a href="https://github.com/aegntic" target="_blank" rel="noopener">GitHub</a>
      <a href="https://x.com/aegntic_ai" target="_blank" rel="noopener">X</a>
      <a href="mailto:hello@aegntic.ai">Contact</a>
    </div>
    <div class="footer-copy">&copy; ${new Date().getFullYear()} Mattae Cooper · aegntic.ai</div>
  </footer>
  <script src="/aegntic-join-popup.js" defer></script>
</body>
</html>
`;
}

function loadPosts() {
  const files = readdirSync(BLOG_SRC).filter((f) => f.endsWith('.md'));
  const posts = files.map((file) => {
    const slug = file.replace(/\.md$/, '');
    const raw = readFileSync(join(BLOG_SRC, file), 'utf8');
    const { meta, body } = parseFrontmatter(raw);
    const title =
      meta.title ||
      body
        .split('\n')
        .find((l) => l.startsWith('# '))
        ?.slice(2)
        .trim() ||
      slug;
    const description = meta.description || '';
    const tags = parseTags(meta.tags || '');
    const date = parseDate(meta.pubDate || '');
    const retrospective = retrospectiveDate(meta.retrospectiveDate);
    if (retrospective && (!date || retrospective > date)) throw new Error(`Invalid publication date for ${slug}`);
    return {
      slug,
      title,
      description,
      tags,
      date,
      retrospective,
      pubDate: meta.pubDate || '',
      author: meta.author || '',
      body,
      raw,
    };
  });
  posts.sort(postOrder);
  return posts;
}

function write(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function cleanGenerated() {
  for (const dir of ['blog', 'research', 'projects', 'audits', 'about']) {
    const p = join(OUT, dir);
    if (existsSync(p)) rmSync(p, { recursive: true, force: true });
  }
}

function buildBlog(posts) {
  const archive = posts.filter(p => p.retrospective);
  const currentPosts = posts.filter(p => !p.retrospective);
  // Retrospective reconstructions have their own discoverable collection.
  const items = currentPosts
    .map(
      (p) => `<a class="list-item" href="/blog/${esc(p.slug)}/" data-tags="${esc(p.tags.join(','))}">
  <div class="list-title">${esc(p.title)}</div>
  <p>${esc(p.description || p.title)}</p>
  <div class="list-meta">
    ${p.date ? `<span>${esc(formatDate(p.date))}</span>` : ''}
    ${p.tags
      .slice(0, 4)
      .map((t) => `<span class="tag">${esc(t)}</span>`)
      .join('')}
  </div>
</a>`,
    )
    .join('\n');

  const allTags = [...new Set(currentPosts.flatMap((p) => p.tags))].sort((a, b) =>
    a.localeCompare(b),
  );
  const filters = [
    `<button type="button" class="filter active" data-filter="*">All</button>`,
    ...allTags
      .slice(0, 24)
      .map(
        (t) =>
          `<button type="button" class="filter" data-filter="${esc(t)}">${esc(t)}</button>`,
      ),
  ].join('\n      ');

  const indexBody = `<main class="page">
  <div class="hero-mini">
    <div class="eyebrow">Writing</div>
    <h1 class="page-title">Blog</h1>
    <p class="page-desc">${currentPosts.length} posts on agents, MCP, architecture, shipping systems, and the Aegntic stack. Full text, no JS required.</p>
  </div>
  ${archive.length ? `<section aria-labelledby="field-notes-heading" style="margin:2rem 0;padding:1.5rem;border:1px solid var(--rule);border-radius:1rem"><div class="eyebrow">Retrospective collection</div><h2 id="field-notes-heading"><a href="/blog/field-notes/">Weekly field notes</a></h2><p>${archive.length} reconstructed weeks of AI developments and working notes. Historical weeks are context dates, not original publication dates.</p><a class="btn-ghost btn" href="/blog/field-notes/">Browse the weekly archive →</a></section>` : ''}
  <div class="filters" id="filters">${filters}</div>
  <div class="list" id="post-list">${items}</div>
</main>
<script>
(() => {
  const filters = document.getElementById('filters');
  const list = document.getElementById('post-list');
  if (!filters || !list) return;
  filters.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    const f = btn.getAttribute('data-filter');
    filters.querySelectorAll('.filter').forEach((b) => b.classList.toggle('active', b === btn));
    list.querySelectorAll('.list-item').forEach((item) => {
      const tags = (item.getAttribute('data-tags') || '').split(',').filter(Boolean);
      const show = f === '*' || tags.includes(f);
      item.classList.toggle('hidden-by-filter', !show);
    });
  });
})();
</script>`;

  write(
    join(OUT, 'blog/index.html'),
    shell({
      title: 'Blog — aegntic.ai',
      description:
        'Writing from Mattae Cooper (@aegntic) on AI agents, MCP, architecture, and shipping production systems.',
      canonical: `${SITE}/blog/`,
      body: indexBody,
      active: 'blog',
    }),
  );

  if (archive.length) {
    const years = [...new Set(archive.map(p => p.retrospective.getUTCFullYear()))];
    const sections = years.map(year => `<section id="year-${year}" aria-labelledby="heading-${year}"><h2 id="heading-${year}">${year}</h2><div class="list">${archive.filter(p => p.retrospective.getUTCFullYear() === year).map(p => `<a class="list-item" href="/blog/${esc(p.slug)}/"><div class="eyebrow">Week of <time datetime="${p.retrospective.toISOString().slice(0,10)}">${esc(archiveDateLabel(p.retrospective))}</time></div><div class="list-title">${esc(p.title)}</div><p>${esc(p.description)}</p><div class="list-meta">Retrospective · Published <time datetime="${p.date.toISOString().slice(0,10)}">${esc(archiveDateLabel(p.date))}</time></div></a>`).join('')}</div></section>`).join('');
    write(join(OUT, 'blog/field-notes/index.html'), shell({title:'Weekly field notes — aegntic.ai',description:'A clearly labelled retrospective weekly archive of AI developments and working notes.',canonical:`${SITE}/blog/field-notes/`,body:`<main class="page"><a class="back" href="/blog/">← Blog</a><header class="hero-mini"><div class="eyebrow">Retrospective collection</div><h1 class="page-title">Field notes</h1><p class="page-desc">${archive.length} weekly reconstructions. “Week of” is the historical context; “Published” records the publication date. These were not published contemporaneously. Each entry distinguishes sourced developments from retrospective analysis.</p></header><nav aria-label="Browse archive by year" class="filters">${years.map(year => `<a class="filter" href="#year-${year}">${year}</a>`).join('')}</nav>${sections}</main>`,active:'blog'}));
  }

  for (const p of posts) {
    if (process.argv.includes('--archive-only') && !p.retrospective) continue;
    let html;
    try {
      html = mdToHtml(p.body);
    } catch (err) {
      console.error('pandoc failed for', p.slug, err.message);
      html = `<pre>${esc(p.body)}</pre>`;
    }
    // drop duplicate H1 if present
    html = html.replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>\s*/i, '');
    const body = `<main class="page">
  <a class="back" href="/blog/">← Blog</a>
  <article class="prose">
    <div class="eyebrow">${p.retrospective ? `Week of <time datetime="${p.retrospective.toISOString().slice(0,10)}">${esc(archiveDateLabel(p.retrospective))}</time>` : p.date ? esc(formatDate(p.date)) : 'Essay'}</div>
    ${p.retrospective ? `<p class="retrospective-meta">Retrospective reconstruction · Published <time datetime="${p.date.toISOString().slice(0,10)}">${esc(archiveDateLabel(p.date))}</time> · <a href="/blog/field-notes/">Weekly archive</a></p>` : ''}
    <h1>${esc(p.title)}</h1>
    ${p.description ? `<p><em>${esc(p.description)}</em></p>` : ''}
    <div class="card-tags" style="margin:0 0 1.75rem">${p.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
    ${html}
  </article>
  <div class="cta-row">
    <a class="btn-ghost btn" href="/blog/">All posts</a>
    <a class="btn" href="mailto:hello@aegntic.ai">Work with me</a>
  </div>
</main>`;
    write(
      join(OUT, `blog/${p.slug}/index.html`),
      shell({
        title: `${p.title} — aegntic.ai`,
        description: p.description || p.title,
        canonical: `${SITE}/blog/${p.slug}/`,
        body,
        active: 'blog',
        jsonLd: blogJsonLd(p),
      }),
    );
  }
}

function buildResearch(posts) {
  posts = posts.filter(p => !p.retrospective);
  // Research = technical archive; same posts, research framing. Prefer agent/MCP/architecture tags first.
  const weight = (p) => {
    const t = p.tags.map((x) => x.toLowerCase());
    let s = 0;
    if (t.some((x) => /mcp|agent|architecture|research|zk|privacy|security/.test(x))) s += 3;
    if (t.some((x) => /ai|llm|automation|pipeline/.test(x))) s += 1;
    return s;
  };
  const ordered = [...posts].sort((a, b) => weight(b) - weight(a) || (b.date - a.date));

  const featured = ordered[0];
  const rest = ordered.slice(1);

  const featuredHtml = featured
    ? `<a class="card" href="/blog/${esc(featured.slug)}/" style="margin-bottom:1.5rem">
  <div class="card-body">
    <div class="card-meta">Featured research</div>
    <div class="card-title" style="font-size:1.35rem">${esc(featured.title)}</div>
    <p class="card-sub">${esc(featured.description || '')}</p>
    <div class="card-tags">${featured.tags.slice(0, 5).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
  </div>
</a>`
    : '';

  const items = rest
    .map(
      (p) => `<a class="list-item" href="/blog/${esc(p.slug)}/">
  <div class="list-title">${esc(p.title)}</div>
  <p>${esc(p.description || p.title)}</p>
  <div class="list-meta">
    ${p.date ? `<span>${esc(formatDate(p.date))}</span>` : ''}
    ${p.tags.slice(0, 3).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
  </div>
</a>`,
    )
    .join('\n');

  const body = `<main class="page">
  <div class="hero-mini">
    <div class="eyebrow">aegntic.research</div>
    <h1 class="page-title">Research</h1>
    <p class="page-desc">Long-form notes on agents, MCP, architecture, privacy, and production systems. Canonical articles live under /blog/ — this index is the research directory.</p>
  </div>
  ${featuredHtml}
  <div class="list">${items}</div>
</main>`;

  write(
    join(OUT, 'research/index.html'),
    shell({
      title: 'Research — aegntic.ai',
      description:
        'Research directory: agents, MCP, architecture, privacy, and production AI systems by Mattae Cooper.',
      canonical: `${SITE}/research/`,
      body,
      active: 'research',
    }),
  );
}

// Keep the full-bleed project page identical with and without Pandoc.
function buildCognitiveProject() {
  const template = readFileSync(join(ROOT, 'content/cognitive-os-project.html'), 'utf8');
  write(join(OUT, 'projects/cognitive-os/index.html'), withSharedFooter(template));
}

function buildProjects(projects) {
  const cards = projects
    .map(
      (p) => `<a class="card" href="/projects/${esc(p.slug)}/">
  <div class="card-img">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy">` : ''}</div>
  <div class="card-body">
    <div class="card-meta">${esc(p.status || p.subtitle || 'Project')}</div>
    <div class="card-title">${esc(p.title)}</div>
    <p class="card-sub">${esc(p.summary)}</p>
    <div class="card-tags">${(p.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
  </div>
</a>`,
    )
    .join('\n');

  const indexBody = `<main class="page">
  <div class="hero-mini">
    <div class="eyebrow">Selected work</div>
    <h1 class="page-title">Projects</h1>
    <p class="page-desc">Shipped systems — production products, open-source operator tooling, and research surfaces. No demos-as-portfolio.</p>
  </div>
  <div class="grid grid-3">${cards}</div>
</main>`;

  write(
    join(OUT, 'projects/index.html'),
    shell({
      title: 'Projects — aegntic.ai',
      description:
        'Selected projects by Mattae Cooper (@aegntic), including Algomaxx, CLDCDE, clawREFORM and Prologue.',
      canonical: `${SITE}/projects/`,
      body: indexBody,
      active: 'projects',
    }),
  );

  for (const p of projects) {
    if (p.slug === 'cognitive-os') {
      buildCognitiveProject();
      continue;
    }
    const ctaHref = p.url || '/';
    const ctaLabel = p.ctaLabel || (p.external ? 'Open project' : 'View');
    const body = `<main class="page">
  <a class="back" href="/projects/">← Projects</a>
  <article class="prose">
    <span class="status-pill">${esc(p.status || 'Project')}</span>
    <h1>${esc(p.title)}</h1>
    <p><em>${esc(p.subtitle || '')}${p.subtitle ? ' — ' : ''}${esc(p.summary)}</em></p>
    <div class="card-tags" style="margin:0 0 1.5rem">${(p.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
    ${p.image ? `<p><img src="${esc(p.image)}" alt="${esc(p.title)}" style="border-radius:1rem;border:1px solid var(--rule)"></p>` : ''}
    ${p.body
      .split(/\n\n+/)
      .map((para) => `<p>${esc(para).replace(/\n/g, '<br>')}</p>`)
      .join('\n')}
  </article>
  <div class="cta-row">
    <a class="btn" href="${esc(ctaHref)}"${ctaHref === '/#contact' ? ' data-enquiry="Something else"' : ''}${p.external ? ' target="_blank" rel="noopener"' : ''}>${esc(ctaLabel)}</a>
    <a class="btn-ghost btn" href="/projects/">All projects</a>
    <a class="btn-ghost btn" href="mailto:hello@aegntic.ai">Work with me</a>
  </div>
</main>`;
    write(
      join(OUT, `projects/${p.slug}/index.html`),
      shell({
        title: `${p.title} — aegntic.ai`,
        description: p.summary,
        canonical: `${SITE}/projects/${p.slug}/`,
        body,
        active: 'projects',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: p.title,
          description: p.summary,
          url: `${SITE}/projects/${p.slug}/`,
          author: { '@type': 'Person', name: 'Mattae Cooper' },
        },
      }),
    );
  }
}

function buildAudits() {
  const retired = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=/products/"><link rel="canonical" href="https://aegntic.ai/products/"><title>Products : : aegntic.ai</title></head><body><p>This offer has been retired. <a href="/products/">Explore the products</a>.</p></body></html>';
  for (const path of ['audits/index.html', 'audits.html', 'projects/ae-audits/index.html']) write(join(OUT, path), retired);
}

function buildAbout() {
  const body = `<main class="page">
  <div class="hero-mini">
    <div class="eyebrow">aegntic</div>
    <h1 class="page-title">About</h1>
    <p class="page-desc">Mattae Cooper (@aegntic) — independent AI-agent engineer. Production systems, solo, end to end.</p>
  </div>
  <article class="prose">
    <p>I design, build, and ship AI-agent systems alone — architecture through deployment — in Rust, Go, TypeScript, and Python. Onchain trade execution, large Go backends on Postgres and AWS, edge products on Cloudflare Workers: real systems in production.</p>
    <p>No agency, no handoff. Custom agent builds, automation that removes manual work, and developer tooling for the Claude Code ecosystem. The proof is public.</p>
    <p><strong>Contact:</strong> <a href="mailto:hello@aegntic.ai">hello@aegntic.ai</a> · <a href="https://github.com/aegntic">GitHub</a> · <a href="https://x.com/aegntic_ai">X</a></p>
  </article>
</main>`;
  write(
    join(OUT, 'about/index.html'),
    shell({
      title: 'About — aegntic.ai',
      description:
        'Mattae Cooper (@aegntic) — independent AI-agent engineer who ships production systems solo, end to end.',
      canonical: `${SITE}/about/`,
      body,
      active: 'home',
    }),
  );
}

function buildSitemap(posts, projects) {
  const urls = [
    ['/', '1.0', 'weekly'],
    ['/systems/', '0.9', 'weekly'],
    ['/agents/', '0.9', 'weekly'],
    ['/plugins/', '0.9', 'weekly'],
    ['/products/', '0.9', 'weekly'],
    ['/projects/', '0.9', 'weekly'],
    ['/research/', '0.9', 'weekly'],
    ['/blog/', '0.9', 'weekly'],
    ...(posts.some(p => p.retrospective) ? [['/blog/field-notes/', '0.8', 'weekly']] : []),
    ['/skills/', '0.8', 'monthly'],
    ['/about/', '0.6', 'monthly'],
    ...projects.map((p) => [`/projects/${p.slug}/`, '0.7', 'monthly']),
    ...posts.map((p) => [`/blog/${p.slug}/`, '0.6', 'yearly']),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    ([loc, priority, changefreq]) => `  <url>
    <loc>${SITE}${loc}</loc>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;
  writeFileSync(join(OUT, 'sitemap.xml'), xml);
}

function buildLlms(posts, projects) {
  const projectLines = projects
    .map((p) => `- ${p.title} — ${p.summary} (${SITE}/projects/${p.slug}/)`)
    .join('\n');
  const postLines = posts.filter(p => !p.retrospective)
    .slice(0, 40)
    .map((p) => `- ${p.title} (${SITE}/blog/${p.slug}/)`)
    .join('\n');
  const more =
    posts.length > 40 ? `\n- …and ${posts.length - 40} more at ${SITE}/blog/\n` : '\n';

  const txt = `# aegntic.ai

> Mattae Cooper (@aegntic) — independent AI-agent engineer who designs, builds, and ships production AI-agent systems solo, end to end. Available for hire.

## Services
- Custom AI-agent builds — architecture through production (Rust, Go, TypeScript, Python)
- Automation systems — workflows, integrations, backends in production
- Developer tooling — Claude Code ecosystem, MCP, CLIs

## Projects
${projectLines}

## Research & blog
Full archive: ${SITE}/research/ and ${SITE}/blog/
${postLines}${more}${posts.some(p => p.retrospective) ? `\nRetrospective weekly collection (historical context dates, not contemporaneous publication): ${SITE}/blog/field-notes/\n` : ''}
## Contact
- Email: hello@aegntic.ai
- GitHub: https://github.com/aegntic
- X: https://x.com/aegntic_ai
- About: ${SITE}/about/

## Site map
- Home: ${SITE}/
- Systems: ${SITE}/systems/
- Agents: ${SITE}/agents/
- Plugins: ${SITE}/plugins/
- Products: ${SITE}/products/
- Projects: ${SITE}/projects/
- Research: ${SITE}/research/
- Blog: ${SITE}/blog/
- Audits: ${SITE}/audits/
- robots: ${SITE}/robots.txt
- sitemap: ${SITE}/sitemap.xml
`;
  writeFileSync(join(OUT, 'llms.txt'), txt);
}

function ensureAssets() {
  // project wireframes already under public/assets
  // root portfolio images needed at absolute paths for nested pages
  const rootImgs = [
    'work-open-inventory.png',
    'work-cldcde.jpg',
    'work-clawreform.jpg',
    'work-veritas.png',
    'work-aetools.jpg',
    'work-prologue.jpg',
    'ae-logo.webp',
  ];
  for (const name of rootImgs) {
    const src = join(ROOT, name);
    const dest = join(OUT, name);
    if (existsSync(src) && !existsSync(dest)) {
      cpSync(src, dest);
    }
  }
}

function buildArchiveOnly() {
  execFileSync('pandoc', ['-v'], {stdio:'ignore'});
  const posts = loadPosts();
  const archive = posts.filter(p => p.retrospective);
  if (!archive.length) throw new Error('No retrospective content available');
  const indexPath = join(OUT, 'blog/index.html');
  const existingIndex = readFileSync(indexPath, 'utf8');
  buildBlog(posts);
  const generatedIndex = readFileSync(indexPath, 'utf8');
  const collectionCard = generatedIndex.match(/<section aria-labelledby="field-notes-heading"[\s\S]*?<\/section>/)?.[0];
  if (!collectionCard) throw new Error('Missing archive discovery card');
  const updatedIndex = existingIndex.includes('aria-labelledby="field-notes-heading"')
    ? existingIndex.replace(/<section aria-labelledby="field-notes-heading"[\s\S]*?<\/section>/, collectionCard)
    : existingIndex.replace('<div class="filters" id="filters">', `${collectionCard}\n  <div class="filters" id="filters">`);
  if (!updatedIndex.includes('aria-labelledby="field-notes-heading"')) throw new Error('No insertion point for archive discovery');
  write(indexPath, updatedIndex);
  for (const slug of ['', 'field-notes/', ...archive.map(p => `${p.slug}/`)]) {
    const path = join(OUT, 'blog', slug, 'index.html');
    write(path, withSharedFooter(readFileSync(path, 'utf8')));
  }
  const sitemapPath = join(OUT, 'sitemap.xml');
  let sitemap = readFileSync(sitemapPath, 'utf8');
  const urls = ['/blog/field-notes/', ...archive.map(p => `/blog/${p.slug}/`)];
  const added = urls.filter(path => !sitemap.includes(`<loc>${SITE}${path}</loc>`)).map(path => `  <url><loc>${SITE}${path}</loc><changefreq>yearly</changefreq><priority>0.6</priority></url>`).join('\n');
  if (added) sitemap = sitemap.replace('</urlset>', `${added}\n</urlset>`);
  write(sitemapPath, sitemap);
  const llmsPath = join(OUT, 'llms.txt');
  const llms = readFileSync(llmsPath, 'utf8');
  if (!llms.includes(`${SITE}/blog/field-notes/`)) write(llmsPath, `${llms}\n## Retrospective weekly collection\nHistorical context dates, not contemporaneous publication: ${SITE}/blog/field-notes/\n`);
  console.log(`built retrospective collection: ${archive.length} articles; existing pages preserved`);
}

function main() {
  if (process.argv.includes('--archive-only')) {buildArchiveOnly();return;}
  const homePath = join(ROOT, 'index.html');
  const homeSource = readFileSync(homePath, 'utf8');
  const home = withSharedFooter(homeSource);
  if (home !== homeSource) writeFileSync(homePath, home);
  buildCatalogues(OUT);
  buildAudits();
  syncSharedShell(OUT);
  if (!existsSync(BLOG_SRC)) {
    console.error('Missing blog source:', BLOG_SRC);
    process.exit(1);
  }
  try {
    execFileSync('pandoc', ['-v'], { stdio: 'ignore' });
  } catch {
    // Cloudflare build images often lack pandoc. If pages were committed,
    // keep them and let vite copy public/ → dist/.
    if (existsSync(join(OUT, 'blog/index.html'))) {
      buildCognitiveProject();
      console.warn('pandoc missing — reusing committed public/{blog,projects,research,...}');
      process.exit(0);
    }
    console.error('pandoc required on PATH (or commit generated public pages)');
    process.exit(1);
  }

  const projects = JSON.parse(readFileSync(PROJECTS_SRC, 'utf8'));
  const posts = loadPosts();

  cleanGenerated();
  ensureAssets();
  buildBlog(posts);
  buildResearch(posts);
  buildProjects(projects);
  buildAudits();
  buildAbout();
  buildSitemap(posts, projects);
  buildLlms(posts, projects);
  syncSharedShell(OUT);

  // robots
  writeFileSync(
    join(OUT, 'robots.txt'),
    `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`,
  );

  console.log(
    `built: ${posts.length} posts, ${projects.length} projects → public/{blog,research,projects,audits,about}`,
  );
}

main();
