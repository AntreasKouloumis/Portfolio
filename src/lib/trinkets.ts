// Which 3D element floats where. Nobody has to choose: the tech stack of a project picks them,
// so a project added in Portfolio Admin gets them too. A page keeps its elements until its stack changes.
import type { TrinketKind } from './stage';

/** What in a stack calls for which element. Devices say more about a project than the handles every engine has. */
const RULES: { kind: TrinketKind; weight: number; tags: RegExp }[] = [
  { kind: 'headset', weight: 3, tags: /quest|oculus|openxr|\bxr\b|\bvr\b|vrif|hmd|steamvr|vive|pico|vision ?pro/i },
  { kind: 'glasses', weight: 3, tags: /\bar\b|arcore|arkit|ar foundation|\bmars\b|mrtk|mixed reality|hololens/i },
  { kind: 'phone', weight: 3, tags: /android|\bios\b|iphone|arcore|arkit|cloud anchors|mobile|flutter|react native/i },
  { kind: 'camera', weight: 3, tags: /camera|tracking|captury|mocap|motion capture|optitrack|vicon|broadcast|sequencer/i },
  { kind: 'pod', weight: 2, tags: /captury|arena|sensor|arduino|esp32|bluetooth/i },
  { kind: 'window', weight: 2, tags: /winforms|wpf|win32|winui|electron|tauri/i },
  // The move handle goes before the rotate one when a stack suits both equally
  { kind: 'move', weight: 1, tags: /unity|unreal|godot|editor|blender|ugui|winforms|wpf|next\.js|react|astro|css|figma/i },
  { kind: 'rotate', weight: 1, tags: /unity|unreal|metahuman|rig|animation|blender|maya/i },
];

/** Random numbers from 0 to 1 that are the same for the same text */
function dice(text: string) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Project { id: string; data: { stack: string[] } }

/** The elements that suit a project, best first. The handles close the list, and it holds at least the three a project page can show */
export function trinketsFor({ id, data }: Project): TrinketKind[] {
  const roll = dice(id);
  const suited = RULES
    .map(({ kind, weight, tags }) => ({ kind, score: weight * data.stack.filter((t) => tags.test(t)).length, handle: weight === 1, tie: roll() }))
    .filter((r) => r.score > 0 || r.handle)
    .sort((a, b) => Number(a.handle) - Number(b.handle) || b.score - a.score || (a.handle ? 0 : a.tie - b.tie))
    .map((r) => r.kind);
  while (suited.length < 3) suited.push(suited[suited.length - 2]);
  return suited;
}

/** One element for each project in a list: its best one that is not beside an earlier project yet */
export function trinketsForList(projects: Project[]): TrinketKind[] {
  const used: TrinketKind[] = [];
  for (const p of projects) {
    const suited = trinketsFor(p);
    used.push(suited.find((k) => !used.includes(k)) ?? suited.find((k) => k !== used.at(-1))!);
  }
  return used;
}

/** A size and a distance from the right edge, a little different for every spot */
export function spotFor(id: string) {
  const roll = dice(id);
  return `width: ${(7.75 + roll() * 2).toFixed(2)}rem; right: ${(3 + roll() * 9).toFixed(1)}%;`;
}
