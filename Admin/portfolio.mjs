// The part of Portfolio Admin that reads and writes the site's files.
// The app runs it as: node Admin/portfolio.mjs load | save | thumbs, with JSON in and JSON out.
// Text lives in src/content/projects/<id>.md, pictures in public/images/<id>/, loops in public/video/,
// and the order of the work list, the texts of the home page and the footer in src/data/site.json.
// Nothing is ever deleted: files that are no longer used move to a _spare folder, which the site skips.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { parse as parseYaml } from 'yaml';

const root = path.resolve(process.env.PORTFOLIO_ROOT ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const projectsDir = path.join(root, 'src/content/projects');
const publicDir = path.join(root, 'public');
const siteFile = path.join(root, 'src/data/site.json');
const IMAGE = /\.(webp|png|jpe?g|gif|avif)$/i;
const MAX_VIDEO = 25 * 1024 * 1024; // Cloudflare refuses larger files

class Problem extends Error {}

// ---------- reading ----------

const clean = (v) => String(v ?? '').replace(/\r/g, '').trim();
const oneLine = (v) => clean(v).replace(/\s*\n\s*/g, ' ');
const hashOf = (text) => createHash('sha1').update(text).digest('hex');
const byName = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
const onDisk = (url) => (url ? path.join(publicDir, url.split('?')[0]) : '');
const toUrl = (file) => '/' + path.relative(publicDir, file).split(path.sep).join('/');
const samePath = (a, b) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();

function split(raw) {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const m = text.match(/^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)([\s\S]*)$/);
  if (!m) throw new Problem('The file does not start with a --- block.');
  return { front: m[1], body: m[2] };
}

/** The fields the app edits, in one fixed shape, so two versions can be compared */
function shape(d) {
  return {
    title: oneLine(d.title),
    tagline: oneLine(d.tagline),
    draft: d.draft === true,
    suite: oneLine(d.suite),
    company: oneLine(d.company),
    role: oneLine(d.role),
    start: clean(d.start),
    end: clean(d.end),
    clients: (d.clients ?? []).map(oneLine).filter(Boolean),
    reference: {
      name: oneLine(d.reference?.name),
      title: oneLine(d.reference?.title),
      linkedin: clean(d.reference?.linkedin),
    },
    stack: (d.stack ?? []).map(oneLine).filter(Boolean),
    youtube: clean(d.youtube),
    downloads: (d.downloads ?? []).map((x) => ({ label: oneLine(x.label), href: clean(x.href) })).filter((x) => x.label || x.href),
    highlights: (d.highlights ?? []).map((h) => ({
      name: oneLine(h.name), role: oneLine(h.role), challenge: oneLine(h.challenge), solution: oneLine(h.solution), impact: oneLine(h.impact),
    })).filter((h) => Object.values(h).some(Boolean)),
  };
}

function galleryFiles(id, listed) {
  const dir = path.join(publicDir, 'images', id);
  const files = fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && IMAGE.test(e.name) && !e.name.startsWith('_')).map((e) => e.name).sort(byName).map((n) => path.join(dir, n))
    : [];
  return files.length ? files : (listed ?? []).map(onDisk).filter((f) => fs.existsSync(f));
}

function read(file, id, folder) {
  const raw = fs.readFileSync(file, 'utf8');
  const { front, body } = split(raw);
  const data = parseYaml(front) ?? {};
  const there = (url) => (url && fs.existsSync(onDisk(url)) ? onDisk(url) : '');
  return {
    id,
    folder: folder ?? '',
    hash: hashOf(raw),
    ...shape(data),
    body: clean(body),
    thumb: there(data.thumb),
    still: there(data.still),
    video: there(data.heroVideo),
    poster: there(data.heroVideo?.replace(/\.mp4$/, '.jpg')),
    gallery: galleryFiles(id, data.gallery),
  };
}

function readAll() {
  const list = [];
  const problems = [];
  const add = (file, id, folder) => {
    try { list.push(read(file, id, folder)); } catch (e) { problems.push(`${path.basename(file)}: ${e.message}`); }
  };
  for (const f of fs.readdirSync(projectsDir).filter((f) => f.endsWith('.md'))) add(path.join(projectsDir, f), f.slice(0, -3));
  // Pages made from a folder in Pages/ are listed for their place in the order, their text stays in that folder
  const made = path.join(projectsDir, 'pages');
  if (fs.existsSync(made)) {
    for (const f of fs.readdirSync(made).filter((f) => f.endsWith('.md'))) {
      const folder = fs.readFileSync(path.join(made, f), 'utf8').match(/^# Made from Pages\/(.+?)\/ by /m)?.[1];
      if (folder) add(path.join(made, f), f.slice(0, -3), path.join(root, 'Pages', folder));
    }
  }
  return { list, problems };
}

/** The same order as byListOrder in src/lib/format.ts */
function inOrder(list, order) {
  return [...list].sort((a, b) => {
    const pa = order.indexOf(a.id);
    const pb = order.indexOf(b.id);
    return pa - pb || (pa === -1 ? (b.end ? 0 : 1) - (a.end ? 0 : 1) || b.start.localeCompare(a.start) : 0);
  });
}

/** The texts of the home page and the footer that the app edits, in one fixed shape */
function homeShape(d) {
  return {
    name: oneLine(d.name),
    title: oneLine(d.title),
    sentence: oneLine(d.sentence),
    intro: oneLine(d.intro),
    showreel: youtubeId(clean(d.showreel)),
    stats: (d.stats ?? []).map((s) => ({ number: oneLine(s.number ?? `${s.value}${s.suffix ?? ''}`), label: oneLine(s.label), from: s.from ?? 0 })),
    workHeading: oneLine(d.workHeading),
    footerHeading: oneLine(d.footerHeading),
    location: oneLine(d.location),
    workAuth: oneLine(d.workAuth).replace(/\.$/, ''),
    email: clean(d.email),
    phone: oneLine(d.phone),
    whatsapp: whatsappLink(clean(d.whatsapp)),
    links: (d.links ?? []).map((l) => ({ label: oneLine(l.label), url: clean(l.url) })).filter((l) => l.label || l.url),
  };
}

/** A phone number becomes the link WhatsApp opens */
const whatsappLink = (v) => (v && /^[+\d\s()-]+$/.test(v) ? `https://wa.me/${v.replace(/\D/g, '').replace(/^00/, '')}` : v);

function readHome(text) {
  const d = JSON.parse(text);
  const fields = homeShape(d);
  const there = (url) => (url && fs.existsSync(onDisk(url)) ? onDisk(url) : '');
  const files = Object.values(d.heroVideo).map(there).filter(Boolean);
  return { hash: hashOf(JSON.stringify([fields, d.heroVideo])), ...fields, video: there(d.heroVideo.mp4), poster: there(d.heroVideo.poster), files };
}

function checkHome(h) {
  const need = (ok, what) => { if (!ok) throw new Problem(`Home page and footer: ${what}`); };
  need(h.name, 'fill in your name.');
  need(h.title, 'fill in your job title.');
  need(h.sentence, 'fill in the line under your name.');
  need(h.intro, 'fill in the description for Google.');
  need(/^[\w-]{11}$/.test(h.showreel), 'the YouTube link of the showreel is not one the site can play.');
  for (const s of h.stats) {
    need(/^\d{1,9}(?!\d)/.test(s.number), `"${s.number}" has to start with a whole number, like 145+.`);
    need(s.label, `the number ${s.number} needs a description.`);
  }
  need(h.workHeading, 'fill in the heading above the projects.');
  need(h.footerHeading, 'fill in the heading of the footer.');
  need(h.location, 'fill in your location.');
  need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(h.email), 'the email address is not complete.');
  need(!h.phone || /^\+?[\d\s()-]{6,}$/.test(h.phone), 'the phone number can only have digits, spaces and a + in front.');
  need(!h.whatsapp || /^https:\/\/\S+$/.test(h.whatsapp), 'WhatsApp needs a phone number with the country code, or a link.');
  for (const l of h.links) {
    need(l.label && l.url, 'every link needs a text and an address.');
    need(/^(https?:\/\/|\/|mailto:)\S+$/.test(l.url), `the link ${l.label} has to start with https://, or with / for a file of the site.`);
  }
}

/** Replaces one value at the top level of site.json and leaves every other line as it is */
function setKey(text, key, v) {
  const start = text.match(new RegExp(`^  "${key}"\\s*:\\s*`, 'm'));
  if (!start) throw new Problem(`site.json has no "${key}".`);
  const from = start.index + start[0].length;
  let depth = 0;
  let inText = false;
  let at = from;
  for (; at < text.length; at++) {
    const c = text[at];
    if (inText) { if (c === '\\') at++; else if (c === '"') inText = false; continue; }
    if (c === '"') inText = true;
    else if (c === '[' || c === '{') depth++;
    else if (depth && (c === ']' || c === '}')) depth--;
    else if (!depth && /[,\r\n}]/.test(c)) break;
  }
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  return text.slice(0, from) + JSON.stringify(v, null, 2).replace(/\n/g, eol + '  ') + text.slice(at);
}

function load() {
  const siteText = fs.readFileSync(siteFile, 'utf8');
  const site = JSON.parse(siteText);
  const { list, problems } = readAll();
  const icons = path.join(publicDir, 'images/icons');
  return {
    home: readHome(siteText),
    projects: inOrder(list, site.projectOrder),
    companies: [...new Set([...site.employers.map((e) => e.name), ...list.map((p) => p.company)])].filter(Boolean),
    clients: site.credits.map((c) => c.name),
    suites: [...new Set([...['OpusGrade', 'LudoGrade'].filter((s) => fs.existsSync(path.join(icons, s + '.webp'))), ...list.map((p) => p.suite)])].filter(Boolean),
    problems,
  };
}

// ---------- writing text ----------

const plain = (s) => /^[A-Za-z][^:#"'\\\n{}[\]&*!|>%@`]*#?$/.test(s) && !/^(true|false|null|yes|no|on|off|y|n)$/i.test(s);
const value = (s) => (plain(s) ? s : JSON.stringify(s));
const quoted = (s) => JSON.stringify(s);

/** One field as lines of front matter, or nothing when it is empty */
function lines(key, v) {
  if (key === 'draft') return v ? ['draft: true'] : [];
  if (key === 'start' || key === 'end') return v ? [`${key}: ${quoted(v)}`] : [];
  if (key === 'stack') return v.length ? ['stack:', ...v.map((s) => `  - ${value(s)}`)] : ['stack: []'];
  if (key === 'clients') return v.length ? ['clients:', ...v.map((s) => `  - ${value(s)}`)] : [];
  if (key === 'reference') return v.name ? ['reference:', `  name: ${value(v.name)}`, `  title: ${value(v.title)}`, ...(v.linkedin ? [`  linkedin: ${quoted(v.linkedin)}`] : [])] : [];
  if (key === 'downloads') return v.length ? ['downloads:', ...v.flatMap((d) => [`  - label: ${value(d.label)}`, `    href: ${/^(https?:\/\/|\/)[\w./%~-]+$/.test(d.href) ? d.href : quoted(d.href)}`])] : [];
  if (key === 'highlights') return v.length ? ['highlights:', ...v.flatMap((h) => [`  - name: ${quoted(h.name)}`, ...['role', 'challenge', 'solution', 'impact'].map((k) => `    ${k}: ${quoted(h[k])}`)])] : [];
  if (['thumb', 'still', 'heroVideo'].includes(key)) return v ? [`${key}: ${/^[\w./-]+$/.test(v) ? v : quoted(v)}`] : [];
  if (key === 'youtube') return v ? [`youtube: ${plain(v) ? v : quoted(v)}`] : [];
  return v ? [`${key}: ${value(v)}`] : [];
}

const KEYS = ['title', 'tagline', 'draft', 'suite', 'company', 'role', 'start', 'end', 'reference', 'still', 'thumb', 'clients', 'stack', 'youtube', 'heroVideo', 'downloads', 'highlights'];

/** Rewrites only the fields that changed, so comments and every other line stay as they are */
function patch(front, changes) {
  const blocks = [];
  for (const line of front ? front.split('\n') : []) {
    const key = line.match(/^([A-Za-z]\w*)\s*:/)?.[1];
    if (key || line.startsWith('#') || !blocks.length) blocks.push({ key, lines: [line] });
    else blocks.at(-1).lines.push(line);
  }
  for (const [key, v] of Object.entries(changes)) {
    const made = lines(key, v);
    const at = blocks.findIndex((b) => b.key === key);
    if (at >= 0) { if (made.length) blocks[at].lines = made; else blocks.splice(at, 1); continue; }
    if (!made.length) continue;
    // A new field goes after the nearest field that comes before it in KEYS
    const before = KEYS.slice(0, KEYS.indexOf(key));
    let spot = 0;
    blocks.forEach((b, i) => { if (b.key && before.includes(b.key)) spot = i + 1; });
    blocks.splice(spot, 0, { key, lines: made });
  }
  return blocks.flatMap((b) => b.lines).join('\n');
}

function check(p) {
  const name = p.title || 'The new project';
  const need = (ok, what) => { if (!ok) throw new Problem(`${name}: ${what}`); };
  need(p.title, 'fill in a title.');
  need(p.tagline, 'fill in the tagline.');
  need(p.company, 'fill in the company.');
  need(p.role, 'fill in your role.');
  need(/^\d{4}-(0[1-9]|1[0-2])$/.test(p.start), 'the start has to look like 2026-12.');
  need(!p.end || /^\d{4}-(0[1-9]|1[0-2])$/.test(p.end), 'the end has to look like 2026-12, or stay empty for current work.');
  need(!p.end || p.end >= p.start, 'the end is before the start.');
  need(!(p.reference.title || p.reference.linkedin) || p.reference.name, 'the reference needs a name.');
  need(!p.reference.name || p.reference.title, 'the reference needs a job title.');
  need(!p.reference.linkedin || /^https?:\/\/\S+$/.test(p.reference.linkedin), 'the reference link has to start with https://.');
  need(!p.youtube || /^[\w-]{11}$/.test(p.youtube), 'the YouTube link is not one the site can play.');
  for (const d of p.downloads) need(d.label && d.href, 'every download needs a button text and a link.');
  for (const h of p.highlights) need(h.name, 'every case study needs a name.');
}

function youtubeId(v) {
  return v.match(/(?:youtu\.be\/|[?&]v=|shorts\/|embed\/|live\/)([\w-]{11})/)?.[1] ?? v;
}

const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');

// ---------- saving ----------

async function save({ projects, order, home }) {
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-admin-'));
  const undo = [];
  const move = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.renameSync(from, to); undo.push(() => fs.renameSync(to, from)); };
  const place = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to, fs.constants.COPYFILE_EXCL); undo.push(() => fs.unlinkSync(to)); };
  const write = (file, text) => {
    const old = fs.existsSync(file) ? fs.readFileSync(file) : null;
    fs.writeFileSync(file + '.tmp', text);
    fs.renameSync(file + '.tmp', file);
    undo.push(() => (old ? fs.writeFileSync(file, old) : fs.unlinkSync(file)));
  };
  const free = (dir, name, ext) => {
    for (let n = 1; ; n++) {
      const f = path.join(dir, name + (n > 1 ? `-${n}` : '') + ext);
      if (!fs.existsSync(f)) return f;
    }
  };
  const spare = (file) => {
    const { name, ext } = path.parse(file);
    move(file, free(path.join(path.dirname(file), '_spare'), name, ext));
  };

  let staged = 0;
  // sharp leaves metadata out unless asked, so camera, editor and AI tags never reach the site
  const picture = async (file, ext) => {
    if (!fs.existsSync(file)) throw new Problem(`${path.basename(file)} is no longer there.`);
    const out = path.join(stage, `${staged++}${ext}`);
    try {
      const img = sharp(file).rotate().resize({ width: 1920, withoutEnlargement: true });
      await (ext === '.jpg' ? img.jpeg({ quality: 84 }) : img.webp({ quality: 86 })).toFile(out);
    } catch { throw new Problem(`${path.basename(file)} is not a picture that can be read.`); }
    return out;
  };

  const film = async (file, still) => {
    if (!/\.mp4$/i.test(file)) throw new Problem(`${path.basename(file)}: the site plays mp4 files only.`);
    if (!fs.existsSync(file)) throw new Problem(`${path.basename(file)} is no longer there.`);
    if (fs.statSync(file).size > MAX_VIDEO) throw new Problem(`${path.basename(file)} is over 25 MB, which Cloudflare refuses. Export a smaller one.`);
    return { from: file, poster: still ? await picture(still, '.jpg') : null };
  };

  try {
    // First everything that can go wrong, before any file of the site changes
    const taken = new Set(fs.readdirSync(projectsDir).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)));
    const made = path.join(projectsDir, 'pages');
    if (fs.existsSync(made)) for (const f of fs.readdirSync(made)) taken.add(f.replace(/\.md$/, ''));
    const jobs = [];
    const ids = {};
    for (const p of projects) {
      const next = shape(p);
      next.youtube = youtubeId(next.youtube);
      next.body = clean(p.body);
      check(next);
      const isNew = !p.id;
      const id = isNew ? slug(next.title) : p.id;
      if (!id) throw new Problem(`${next.title}: the title needs letters or numbers, they become the address.`);
      if (isNew && taken.has(id)) throw new Problem(`${next.title}: a project with the address /projects/${id} already exists. Pick another title.`);
      taken.add(id);
      ids[p.key] = id;
      const file = path.join(projectsDir, id + '.md');
      const raw = isNew ? '' : fs.readFileSync(file, 'utf8');
      if (!isNew && hashOf(raw) !== p.hash) throw new Problem(`${next.title} was changed outside Portfolio Admin since you opened it. Reload, then make your change again.`);
      const old = isNew ? null : read(file, id);
      const { front, body } = isNew ? { front: '', body: '' } : split(raw);

      const changes = {};
      const was = isNew ? {} : shape(parseYaml(front) ?? {});
      for (const key of Object.keys(was).length ? Object.keys(was) : KEYS) {
        if (key in next && JSON.stringify(next[key]) !== JSON.stringify(was[key])) changes[key] = next[key];
      }

      const job = { id, file, raw, front, body, next, old, isNew, changes, media: {}, gallery: null };
      for (const [slot, name] of [['thumb', `${id}-thumb`], ['still', `${id}-banner`]]) {
        const want = p[slot] ?? '';
        const have = old?.[slot] ?? '';
        if (want === have || (want && have && samePath(want, have))) continue;
        job.media[slot] = want ? { from: await picture(want, '.webp'), to: ['images', name, '.webp'] } : null;
      }
      const wantVideo = p.video ?? '';
      const haveVideo = old?.video ?? '';
      if (wantVideo !== haveVideo && !(wantVideo && haveVideo && samePath(wantVideo, haveVideo))) {
        if (wantVideo) {
          job.media.heroVideo = { ...(await film(wantVideo, p.poster)), to: ['video', id, '.mp4'] };
        } else job.media.heroVideo = null;
      }
      const wantGallery = p.gallery ?? [];
      const haveGallery = old?.gallery ?? [];
      if (wantGallery.length !== haveGallery.length || wantGallery.some((f, i) => !samePath(f, haveGallery[i]))) {
        const dir = path.join(publicDir, 'images', id);
        job.gallery = [];
        for (const f of wantGallery) {
          const inside = samePath(path.dirname(f), dir);
          if (inside && !fs.existsSync(f)) throw new Problem(`${path.basename(f)} is no longer there.`);
          job.gallery.push({ source: f, inside, from: inside ? f : await picture(f, '.webp') });
        }
      }
      jobs.push(job);
    }

    let homeJob = null;
    if (home) {
      const old = readHome(fs.readFileSync(siteFile, 'utf8'));
      if (old.hash !== home.hash) throw new Problem('The home page was changed outside Portfolio Admin since you opened it. Reload, then make your change again.');
      const next = homeShape(home);
      checkHome(next);
      const newVideo = home.video && !(old.video && samePath(home.video, old.video));
      if (newVideo && !home.poster) throw new Problem('Home page and footer: Windows could not take a still from that video. Export it as an H.264 mp4.');
      homeJob = { old, next, video: newVideo ? await film(home.video, home.poster) : null };
    }

    // Then the files themselves. When one step fails, the steps before it are taken back.
    const unused = [];
    for (const job of jobs) {
      for (const [key, m] of Object.entries(job.media)) {
        const oldFile = job.old?.[key === 'heroVideo' ? 'video' : key];
        if (oldFile) unused.push(oldFile);
        if (!m) { job.changes[key] = ''; continue; }
        const [folder, name, ext] = m.to;
        const to = free(path.join(publicDir, folder), name, ext);
        place(m.from, to);
        if (m.poster) {
          const jpg = to.replace(/\.mp4$/, '.jpg');
          if (fs.existsSync(jpg)) spare(jpg);
          place(m.poster, jpg);
        }
        job.changes[key] = toUrl(to);
      }
      if (job.gallery) arrange(job, { move, place, spare });

      const front = patch(job.front, job.changes);
      const bodyChanged = job.isNew || clean(job.body) !== job.next.body;
      const text = `---\n${front}\n---\n${bodyChanged ? (job.next.body ? `\n${job.next.body}\n` : '') : job.body}`;
      // What was written has to read back as what was asked for
      const back = split(text);
      const { body, ...fields } = job.next;
      if (JSON.stringify(shape(parseYaml(back.front))) !== JSON.stringify(fields) || clean(back.body) !== body) throw new Error(`${job.next.title}: the text did not read back the same, so it was not saved.`);
      const out = job.raw.includes('\r\n') ? text.replace(/\n/g, '\r\n') : text;
      if (out !== job.raw) write(job.file, out);
    }

    if (order || homeJob) {
      const text = fs.readFileSync(siteFile, 'utf8');
      let out = text;
      if (order) {
        const list = order.map((k) => ids[k] ?? k);
        const found = /"projectOrder"\s*:\s*\[[^\]]*\]/;
        if (!found.test(text)) throw new Problem('site.json has no "projectOrder" list.');
        out = text.replace(found, () => `"projectOrder": [${list.map((i) => JSON.stringify(i)).join(', ')}]`);
      }
      if (homeJob) {
        const { old, next, video } = homeJob;
        for (const [key, v] of Object.entries(next)) {
          if (JSON.stringify(v) === JSON.stringify(old[key])) continue;
          out = setKey(out, key, key !== 'stats' ? v : v.map((s) => {
            const [, number, suffix] = s.number.match(/^(\d+)(.*)$/);
            return { value: Number(number), ...(suffix && { suffix }), ...(s.from && { from: s.from }), label: s.label };
          }));
        }
        if (video) {
          let to = free(path.join(publicDir, 'video'), 'home', '.mp4');
          place(video.from, to);
          const jpg = to.replace(/\.mp4$/, '.jpg');
          if (fs.existsSync(jpg)) spare(jpg);
          place(video.poster, jpg);
          out = setKey(out, 'heroVideo', { mp4: toUrl(to), webm: '', poster: toUrl(jpg) });
          unused.push(...old.files);
        }
        if (JSON.stringify(homeShape(JSON.parse(out))) !== JSON.stringify(next)) throw new Error('the home page did not read back the same, so it was not saved.');
      }
      if (out !== text) write(siteFile, out);
    }

    // Pictures and loops nothing points at any more
    const { list } = readAll();
    const used = new Set(list.flatMap((p) => [p.thumb, p.still, p.video, ...p.gallery]).concat(readHome(fs.readFileSync(siteFile, 'utf8')).files).filter(Boolean).map((f) => path.resolve(f).toLowerCase()));
    for (const f of new Set(unused)) {
      if (used.has(path.resolve(f).toLowerCase()) || !fs.existsSync(f)) continue;
      const jpg = f.replace(/\.mp4$/i, '.jpg');
      spare(f);
      if (jpg !== f && fs.existsSync(jpg)) spare(jpg);
    }
    return { ids };
  } catch (e) {
    for (const back of undo.reverse()) try { back(); } catch { /* the rest still goes back */ }
    throw e;
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

/** Puts the gallery folder in the wanted order. The site sorts by name, so the numbers in front carry the order. */
function arrange(job, { move, place, spare }) {
  const dir = path.join(publicDir, 'images', job.id);
  const keep = new Set(job.gallery.filter((g) => g.inside).map((g) => path.resolve(g.source).toLowerCase()));
  for (const f of job.old?.gallery ?? []) if (samePath(path.dirname(f), dir) && !keep.has(path.resolve(f).toLowerCase())) spare(f);

  const stem = (f) => slug(path.parse(f).name.replace(/^\d+[-_ ]*/, ''));
  const named = (n, g) => `${String(n).padStart(2, '0')}${stem(g.source) ? '-' + stem(g.source) : ''}${path.extname(g.from)}`;
  // Names stay when the order already holds with new pictures numbered after the last one
  let last = Math.max(0, ...job.gallery.filter((g) => g.inside).map((g) => Number(path.basename(g.source).match(/^\d+/)?.[0] ?? 0)));
  let names = job.gallery.map((g) => (g.inside ? path.basename(g.source) : named(++last, g)));
  const sorted = [...names].sort(byName);
  if (new Set(names.map((n) => n.toLowerCase())).size !== names.length || names.some((n, i) => n !== sorted[i])) names = job.gallery.map((g, i) => named(i + 1, g));

  // Through a temporary name first, because two pictures can trade places
  const steps = job.gallery.map((g, i) => ({ ...g, to: path.join(dir, names[i]) })).filter((g) => !g.inside || path.basename(g.from) !== path.basename(g.to));
  steps.forEach((g, i) => { if (g.inside) { const t = path.join(dir, `_moving-${i}${path.extname(g.from)}`); move(g.from, t); g.from = t; } });
  for (const g of steps) if (g.inside) move(g.from, g.to); else place(g.from, g.to);
}

// ---------- previews ----------

/** Small PNGs for the app, kept in the temp folder until the picture changes */
async function thumbs({ files }) {
  const dir = path.join(os.tmpdir(), 'PortfolioAdmin');
  fs.mkdirSync(dir, { recursive: true });
  const out = {};
  await Promise.all(files.map(async (f) => {
    try {
      const s = fs.statSync(f);
      const png = path.join(dir, hashOf(`${f}|${s.mtimeMs}|${s.size}`) + '.png');
      if (!fs.existsSync(png)) await sharp(f).rotate().resize({ width: 480, height: 270, fit: 'cover' }).png().toFile(png);
      out[f] = png;
    } catch { out[f] = ''; }
  }));
  return out;
}

const commands = { load, save, thumbs };
try {
  const chunks = [];
  if (process.argv[2] !== 'load') for await (const c of process.stdin) chunks.push(c);
  const input = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, '')) : {};
  process.stdout.write(JSON.stringify({ ok: true, result: await commands[process.argv[2]](input) }));
} catch (e) {
  process.stdout.write(JSON.stringify({ ok: false, error: e instanceof Problem ? e.message : `Something went wrong: ${e.message}` }));
}
