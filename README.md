<p align="center"><img src=".github/icon.png" width="96" alt="Antreas Kouloumis"></p>

# antreaskouloumis.com

Source of my portfolio site, built with [Astro](https://astro.build) and deployed on Cloudflare Workers.

Each project is one Markdown file in `src/content/projects/`, checked against a schema in `src/content.config.ts`, so a missing role, date or highlight fails the build instead of shipping a broken page. The pages are static HTML with a few small scripts for the video popup, the gallery carousel, hover previews and the counting stats.

## Run it

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static site in dist/
```

## Content

- **Portfolio Admin:** `Admin/build.bat` builds and opens a small Windows app that lists every project with its text, pictures and videos, shows or hides them, changes their order and adds new ones. Its first row holds the texts of the home page and the footer. It writes the files below.
- **Projects:** copy a file in `src/content/projects/` and edit the frontmatter. The file name becomes the URL.
- **Site settings:** name, banner sentence, client and studio logos, stats and contact details live in `src/data/site.json`.
- **Media:** gallery images go in `public/images/`, banner loops in `public/video/` with a `.jpg` of the same name as the poster frame.
- **In the browser:** the repo is set up for [Pages CMS](https://pagescms.org), which shows projects and settings as forms and commits on save.

## Deploy

Every push to `main` builds and deploys through Cloudflare (`wrangler.jsonc`). Pull requests get a preview build.

## License

The code is under the MIT license. It does not cover the project content, footage and logos. The project content, footage and logos belong to me and the companies named on the site, so please don't reuse them.
