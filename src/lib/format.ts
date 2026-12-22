import site from '../data/site.json';
import { galleryFor, publicExists } from './media';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function month(value: string) {
  const [y, m] = value.split('-');
  return m ? `${MONTHS[Number(m) - 1]} ${y}` : y;
}

/** "Jan 2024 to Dec 2024", or "Oct 2026 to now" for a current role */
export function period(start: string, end?: string) {
  return `${month(start)} to ${end ? month(end) : 'now'}`;
}

/** Newest first: current roles on top, then by start date */
export function byRecency<T extends { data: { start: string; end?: string } }>(a: T, b: T) {
  return (b.data.end ? 0 : 1) - (a.data.end ? 0 : 1) || b.data.start.localeCompare(a.data.start);
}

/** Work list order: dated work newest first, then the ids in site.json projectOrder, in that order (Portfolio Admin lists every project there) */
export function byListOrder<T extends { id: string; data: { start: string; end?: string } }>(a: T, b: T) {
  const pa = site.projectOrder.indexOf(a.id);
  const pb = site.projectOrder.indexOf(b.id);
  return pa - pb || (pa === -1 ? byRecency(a, b) : 0);
}

/** Where a project's link goes */
export function projectHref(p: { id: string; data: { href?: string } }) {
  return p.data.href ?? `/projects/${p.id}`;
}

/** Image shown for a project in lists: the first of thumb, video poster or still that exists, else its first gallery image */
export function projectStill(p: { id: string; data: { heroVideo?: string; still?: string; thumb?: string; gallery?: string[] } }) {
  const pick = [p.data.thumb, p.data.heroVideo?.replace(/\.mp4$/, '.jpg'), p.data.still].find(publicExists);
  return pick ?? galleryFor(p)[0];
}

/** Length of a role, both end months counted: "1 year", "3 years 6 months", "3 months" */
export function duration(start: string, end?: string) {
  const now = new Date();
  const [sy, sm = '1'] = start.split('-');
  const [ey, em = '12'] = end ? end.split('-') : [String(now.getFullYear()), String(now.getMonth() + 1)];
  const total = (Number(ey) - Number(sy)) * 12 + (Number(em) - Number(sm)) + 1;
  const part = (n: number, word: string) => (n ? `${n} ${word}${n > 1 ? 's' : ''}` : '');
  return [part(Math.floor(total / 12), 'year'), part(total % 12, 'month')].filter(Boolean).join(' ');
}
