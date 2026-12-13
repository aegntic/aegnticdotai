import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Vite copies the public HTML tree verbatim. Add shared assets to the output
// without rewriting the source of every published article.
const tags = '<link rel="stylesheet" href="/motion.css"><script defer src="/site-motion.js"></script>';
function withMotion(html) {
  if (/http-equiv="refresh"/i.test(html) || html.includes('src="/site-motion.js"')) return html;
  return html.replace('</head>',tags+'\n</head>');
}

export function pageMotion() {
  return {
    name: 'aegntic-page-motion',
    transformIndexHtml: withMotion,
    configureServer(server) {
      const pages = new Set(readdirSync(server.config.publicDir,{recursive:true})
        .filter(file => file.endsWith('.html')));
      server.middlewares.use((request,response,next)=>{
        const path = request.url.split('?')[0].slice(1);
        if (!path || path === 'index.html') return next();
        const file = path.endsWith('/') ? path+'index.html' : path;
        if (!pages.has(file)) return next();
        response.setHeader('Content-Type','text/html; charset=utf-8');
        response.end(withMotion(readFileSync(join(server.config.publicDir,file),'utf8')));
      });
    },
    writeBundle({dir}) {
      for (const filename of readdirSync(dir,{recursive:true})) {
        if (!filename.endsWith('.html')) continue;
        const file = join(dir,filename);
        const source = readFileSync(file,'utf8');
        const html = withMotion(source);
        if (html !== source) writeFileSync(file,html);
      }
    }
  };
}
