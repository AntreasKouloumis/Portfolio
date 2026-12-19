// Project images come from folders, not from lists of file names.
// public/images/<project id>/ is the gallery: every image in it shows, in name order (01, 02, ...).
// Files or folders starting with _ are skipped, so _spare/ can hold images you are not using.
import { existsSync, readdirSync } from 'node:fs';

const IMAGE = /\.(webp|png|jpe?g|gif|avif)$/i;

/** Every image in public/images/<id>/, sorted by name with numbers in order (2 before 10) */
export function folderImages(id: string): string[] {
  const dir = `public/images/${id}`;
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && IMAGE.test(e.name) && !e.name.startsWith('_'))
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
    .map((name) => `/images/${id}/${name}`);
}

/** True when a /images/... path points at a file that is really there */
export function publicExists(url?: string): url is string {
  return !!url && existsSync(`public${url.split('?')[0]}`);
}

/** The gallery for a project: its folder if it has one, otherwise the listed images that exist */
export function galleryFor(p: { id: string; data: { gallery?: string[] } }): string[] {
  const fromFolder = folderImages(p.id);
  return fromFolder.length ? fromFolder : (p.data.gallery ?? []).filter(publicExists);
}
