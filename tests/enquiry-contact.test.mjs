import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';

const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const homepage = source('index.html');
const enquiry = source('public/enquiry.js');
const candidate = 'hello@aegntic.ai';

test('the visible fallback and contact handler use the same recipient without scripts', () => {
  assert.doesNotMatch(homepage + enquiry, /hello@aegntic\.com/i);
  assert.match(homepage, /id="contact"[^>]*tabindex="-1"/);
  assert.ok(homepage.includes('<a href="mailto:' + candidate + '">' + candidate + '</a>'));
  assert.match(homepage, /data-copy-email hidden/);
  assert.match(homepage, /<noscript><p class="no-script-contact">[^<]*email/i);
  assert.ok(source('functions/api/contact.ts').includes("const RECIPIENT = '" + candidate + "'"));
});

test('contact focuses once, leaves active controls alone, and handles clipboard denial', async () => {
  let copy;
  let hashchange;
  let scrolled = 0;
  const status = {};
  const button = {
    hidden:true,
    addEventListener(type, fn) { if (type === 'click') copy = fn; },
    parentElement:{querySelector:() => status},
  };
  const contact = {
    getBoundingClientRect:() => ({top:420}),
    scrollIntoView() { scrolled++; },
    focus() { document.activeElement = contact; },
  };
  const control = {addEventListener() {}};
  const form = {...control, elements:{service:control, message:control}};
  const dialog = {...control, setAttribute() {}, querySelector:key => key === 'form' ? form : control};
  const document = {
    ...control,
    body:{append() {}},
    getElementById:id => id === 'contact' ? contact : null,
    querySelector:key => key === '[data-copy-email]' ? button : null,
    createElement:() => dialog,
  };
  document.activeElement = document.body;
  let copied;
  const clipboard = {writeText:async text => { copied = text; }};
  vm.runInNewContext(enquiry, {
    document,
    window:{addEventListener(type, fn) { if (type === 'hashchange') hashchange = fn; }},
    location:{hash:'#contact', hostname:'127.0.0.1'},
    navigator:{clipboard},
  });
  assert.ok(dialog.innerHTML.includes('href="mailto:' + candidate + '"'));
  assert.equal(document.activeElement, contact);
  assert.equal(scrolled, 1);
  document.activeElement = button;
  hashchange();
  assert.equal(document.activeElement, button);
  assert.equal(scrolled, 1);
  assert.equal(button.hidden, false);
  await copy();
  assert.equal(copied, candidate);
  assert.equal(status.textContent, 'Email copied');
  clipboard.writeText = async () => { throw new Error('denied'); };
  await copy();
  assert.match(status.textContent, /manually/);
});

test('Don-Bot release survives regeneration of both catalogues', () => {
  const catalogues = source('scripts/build-catalogues.mjs');
  const don = source('public/don-bot/index.html');
  const welcome = source('functions/api/subscribe.ts');
  assert.doesNotMatch(homepage + catalogues + don + welcome, /v0\.6\.0-rc\.1/i);
  assert.equal(catalogues.split("['Don-Bot','Autonomous builder · v0.6.0'").length, 3);
  for (const file of [don, welcome]) assert.ok(file.includes('https://github.com/aegntic/don-bot/releases/tag/v0.6.0'));
});
