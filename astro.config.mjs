import path from 'node:path';
import { defineConfig } from 'astro/config';
import { buildPages, pagesDir } from './scripts/pages.mjs';

// Turns the folders in Pages/ into project pages before every dev and build,
// and while Run is open, again each time a file in Pages/ is saved, added or removed.
function pagesFolders() {
  return {
    name: 'pages-folders',
    hooks: {
      'astro:config:setup': async () => { await buildPages(); },
      'astro:server:setup': ({ server }) => {
        let timer;
        server.watcher.add(pagesDir);
        server.watcher.on('all', (event, file) => {
          const full = path.resolve(file);
          if (full !== pagesDir && !full.startsWith(pagesDir + path.sep)) return;
          clearTimeout(timer);
          timer = setTimeout(async () => {
            await buildPages();
            server.ws.send({ type: 'full-reload' });
          }, 400);
        });
      },
    },
  };
}

export default defineConfig({
  devToolbar: { enabled: false },
  integrations: [pagesFolders()],
  site: 'https://www.antreaskouloumis.com',
  // Old Google Sites URLs keep working
  redirects: {
    '/projects': '/',
    '/toolkit': '/projects/unity-toolkit',
  },
});
