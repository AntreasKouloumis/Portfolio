// Turns every folder in Pages/ into a project page.
// Pages/<Name>/page.txt holds the text; images in the folder become the banner,
// the list image and the gallery; .exe, .zip, .msi and .pdf files become download buttons.
// astro.config.mjs runs it at every dev and build, and again whenever Pages/ changes while Run is open.
// Folders starting with _ are skipped. Run it by hand with: node scripts/pages.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const pagesDir = path.join(root, 'Pages');
const outMd = path.join(root, 'src/content/projects/pages');
const outImg = path.join(root, 'public/images/pages');
const outDl = path.join(root, 'public/downloads/pages');
const imageExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
const downloadExt = ['.exe', '.zip', '.msi', '.pdf'];

let sharp = null;
try { sharp = (await import('sharp')).default; } catch { /* images are copied as they are */ }

const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-');
const yaml = (s) => JSON.stringify(String(s));
const fresh = (src, dst) => fs.existsSync(dst) && fs.statSync(dst).mtimeMs >= fs.statSync(src).mtimeMs;

// "Key: value" lines, then the overview, then "== Name" blocks for the case study
function parse(text, folder) {
  const lines = text.replace(/^\uFEFF/, '').replace(/\r/g, '').split('\n');
  const fields = {};
  let i = 0;
  for (; i < lines.length; i++) {
    const m = lines[i].match(/^([A-Za-z]+)\s*:\s*(.*)$/);
    if (!m) { if (lines[i].trim() === '') { i++; break; } else break; }
    fields[m[1].toLowerCase()] = m[2].trim();
  }
  const body = [];
  const highlights = [];
  let current = null;
  for (; i < lines.length; i++) {
    const line = lines[i];
    const head = line.match(/^==\s*(.+?)\s*=*\s*$/);
    if (head) { current = { name: head[1], role: '', challenge: '', solution: '', impact: '' }; highlights.push(current); continue; }
    if (current) {
      const m = line.match(/^(Role|Challenge|Solution|Impact)\s*:\s*(.*)$/i);
      if (m) current[m[1].toLowerCase()] = m[2].trim();
      else if (line.trim() && current.lastKey) current[current.lastKey] += ' ' + line.trim();
      if (m) current.lastKey = m[1].toLowerCase();
      continue;
    }
    body.push(line);
  }
  for (const h of highlights) delete h.lastKey;
  if (!fields.title) fields.title = folder;
  return { fields, body: body.join('\n').trim(), highlights };
}

function youtubeId(v) {
  if (!v) return null;
  const m = v.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  return m ? m[1] : (/^[\w-]{11}$/.test(v) ? v : null);
}

async function image(src, dstDir, name) {
  fs.mkdirSync(dstDir, { recursive: true });
  const ext = path.extname(src).toLowerCase();
  if (sharp && ext !== '.gif') {
    const dst = path.join(dstDir, name + '.webp');
    // sharp writes no metadata unless asked, so camera, editor and AI tags are dropped
    if (!fresh(src, dst)) await sharp(src).rotate().resize({ width: 1920, withoutEnlargement: true }).webp({ quality: 86 }).toFile(dst);
    return path.basename(dst);
  }
  const dst = path.join(dstDir, name + ext);
  if (!fresh(src, dst)) fs.copyFileSync(src, dst);
  return path.basename(dst);
}

export async function buildPages() {
const problems = [];
const made = new Set();
const folders = fs.existsSync(pagesDir)
  ? fs.readdirSync(pagesDir, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('_')).map((d) => d.name)
  : [];

for (const folder of folders) {
  const dir = path.join(pagesDir, folder);
  const txt = ['page.txt', 'page.md'].map((f) => path.join(dir, f)).find((f) => fs.existsSync(f));
  if (!txt) { problems.push(`${folder}: no page.txt, skipped`); continue; }
  const { fields, body, highlights } = parse(fs.readFileSync(txt, 'utf8'), folder);
  const id = slug(fields.url || folder);
  if (fs.existsSync(path.join(root, 'src/content/projects', id + '.md'))) { problems.push(`${folder}: a project called "${id}" already exists, rename the folder`); continue; }
  made.add(id);

  const files = fs.readdirSync(dir).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const images = files.filter((f) => imageExt.includes(path.extname(f).toLowerCase()));
  const stem = (f) => path.parse(f).name.toLowerCase();
  const bannerFile = images.find((f) => stem(f) === 'banner') || images[0];
  const thumbFile = images.find((f) => stem(f) === 'thumb') || bannerFile;
  const imgDir = path.join(outImg, id);
  const url = (f) => `/images/pages/${id}/${f}`;

  let still = null, thumb = null;
  const gallery = [];
  for (const f of images) {
    const out = await image(path.join(dir, f), imgDir, slug(path.parse(f).name) || 'image');
    if (f === bannerFile) still = url(out);
    if (f === thumbFile) thumb = url(out);
    if (stem(f) !== 'banner' && stem(f) !== 'thumb') gallery.push(url(out));
  }

  const downloads = [];
  for (const f of files.filter((f) => downloadExt.includes(path.extname(f).toLowerCase()))) {
    const dlDir = path.join(outDl, id);
    fs.mkdirSync(dlDir, { recursive: true });
    if (!fresh(path.join(dir, f), path.join(dlDir, f))) fs.copyFileSync(path.join(dir, f), path.join(dlDir, f));
    downloads.push({ label: 'Download ' + path.parse(f).name, href: `/downloads/pages/${id}/${encodeURIComponent(f)}` });
  }

  const today = new Date().toISOString().slice(0, 7);
  const fm = [
    '---',
    `# Made from Pages/${folder}/ by scripts/pages.mjs. Edit the folder, not this file.`,
    `title: ${yaml(fields.title)}`,
    `tagline: ${yaml(fields.tagline || '')}`,
    `company: ${yaml(fields.company || 'Personal project')}`,
    `role: ${yaml(fields.role || 'Author')}`,
    `start: ${yaml(fields.start || today)}`,
  ];
  if (fields.end) fm.push(`end: ${yaml(fields.end)}`);
  if (/^(yes|true)$/i.test(fields.draft || '')) fm.push('draft: true');
  if (still) fm.push(`still: ${yaml(still)}`);
  if (thumb) fm.push(`thumb: ${yaml(thumb)}`);
  const yt = youtubeId(fields.youtube || fields.video);
  if (yt) fm.push(`youtube: ${yaml(yt)}`);
  const list = (s) => (s || '').split(',').map((x) => x.trim()).filter(Boolean);
  fm.push('stack:', ...(list(fields.stack).length ? list(fields.stack) : ['Unity']).map((s) => `  - ${yaml(s)}`));
  if (list(fields.clients).length) fm.push('clients:', ...list(fields.clients).map((s) => `  - ${yaml(s)}`));
  if (gallery.length) fm.push('gallery:', ...gallery.map((g) => `  - ${yaml(g)}`));
  if (downloads.length) fm.push('downloads:', ...downloads.flatMap((d) => [`  - label: ${yaml(d.label)}`, `    href: ${yaml(d.href)}`]));
  if (highlights.length) fm.push('highlights:', ...highlights.flatMap((h) => [
    `  - name: ${yaml(h.name)}`, `    role: ${yaml(h.role)}`, `    challenge: ${yaml(h.challenge)}`, `    solution: ${yaml(h.solution)}`, `    impact: ${yaml(h.impact)}`]));
  fm.push('---', '', body, '');
  fs.mkdirSync(outMd, { recursive: true });
  const target = path.join(outMd, id + '.md');
  const text = fm.join('\n');
  if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== text) fs.writeFileSync(target, text);
  if (!fields.tagline) problems.push(`${folder}: no Tagline line`);
  if (!images.length) problems.push(`${folder}: no images, the page has no banner`);
}

// Remove pages whose folder is gone
for (const dir of [outMd, outImg, outDl]) {
  if (!fs.existsSync(dir)) continue;
  for (const e of fs.readdirSync(dir)) {
    const id = e.replace(/\.md$/, '');
    if (!made.has(id)) fs.rmSync(path.join(dir, e), { recursive: true, force: true });
  }
}

console.log(`Pages: ${made.size} page${made.size === 1 ? '' : 's'} from Pages/` + (made.size ? ` (${[...made].join(', ')})` : ''));
for (const p of problems) console.log('  ' + p);
return made.size;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await buildPages();
