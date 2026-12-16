import { defineConfig } from 'astro/config';

export default defineConfig({
  devToolbar: { enabled: false },
  site: 'https://www.antreaskouloumis.com',
  // Old Google Sites URLs keep working
  redirects: {
    '/projects': '/',
    '/toolkit': '/projects/unity-toolkit',
  },
});
