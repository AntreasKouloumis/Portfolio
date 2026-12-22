// Real-time 3D elements: VR devices with a small animation each, and the handles of a game engine.
// Loaded after the page itself (see Trinket.astro and Stage.astro). Which one goes where: trinkets.ts.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type TrinketKind =
  | 'headset' | 'camera' | 'pod' | 'phone' | 'glasses' // devices
  | 'window' // a desktop app
  | 'move' | 'rotate'; // the handles of the scene view

const TEAL = 0x53d2c7;
const POP = 0xb414ff;
const { sin, cos, abs, sign, PI, min, max } = Math;

/** Studio with softboxes: white above and in front, a little teal on one side and purple on the other. */
function studio(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x1a2029);
  const box = (color: number, power: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  box(0xffffff, 7, 6, 3, 0, 6, 2);
  box(0xffffff, 2.2, 4, 4, 3, 2, 6);
  box(TEAL, 5, 1.6, 7, -6, 0.5, -1);
  box(POP, 5, 1.4, 7, 6, 0, -2.5);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const map = pmrem.fromScene(room, 0.03).texture;
  pmrem.dispose();
  return map;
}

/** Tinted see-through plastic: clear when faced, glowing teal to purple where the surface turns away. */
function shell() {
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x1b4f58, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12, transparent: true, envMapIntensity: 0.8 });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      float facing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
      float rim = pow(1.0 - facing, 1.6);
      vec3 tint = mix(vec3(0.05, 0.75, 0.62), vec3(0.42, 0.02, 1.0), smoothstep(-0.65, 0.75, normal.x * 0.8 - normal.y * 0.55));
      totalEmissiveRadiance += tint * (0.2 + rim * 1.4);
      diffuseColor.a = mix(0.5, 0.97, rim);`);
  };
  return mat;
}
const dark = () => new THREE.MeshPhysicalMaterial({ color: 0x0b0f15, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 });
const rubber = () => new THREE.MeshStandardMaterial({ color: 0x39465a, roughness: 0.7, side: THREE.DoubleSide });
const clear = () => new THREE.MeshPhysicalMaterial({ color: 0x9fe9e2, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.18, envMapIntensity: 0.3, depthWrite: false });
const led = (color = TEAL) => new THREE.MeshBasicMaterial({ color, toneMapped: false });

/** Rounded box: a sphere pushed out to a superellipsoid, then optionally shaped further. */
const blobs = new Map<string, THREE.BufferGeometry>();
function blob(a: number, b: number, c: number, n = 3, shape?: (p: THREE.Vector3) => void, detail = 24) {
  const key = [a, b, c, n, detail].join();
  const made = blobs.get(key);
  if (made) return made;
  let geo: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail);
  geo.deleteAttribute('uv');
  geo.deleteAttribute('normal');
  geo = mergeVertices(geo);
  const pos = geo.attributes.position;
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    p.multiplyScalar((abs(p.x / a) ** n + abs(p.y / b) ** n + abs(p.z / c) ** n) ** (-1 / n));
    shape?.(p);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  blobs.set(key, geo);
  return geo;
}

/** Flat strap that follows a curve, its width along `up`. */
function strap(curve: THREE.Curve<THREE.Vector3>, up: THREE.Vector3, width: number, thick: number) {
  const steps = 96;
  const ring = 20;
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const at = curve.getPoint(i / steps);
    const side = curve.getTangent(i / steps).cross(up).normalize();
    for (let j = 0; j < ring; j++) {
      const t = (j / ring) * 2 * PI;
      const u = sign(cos(t)) * abs(cos(t)) ** 0.5 * width;
      const v = sign(sin(t)) * abs(sin(t)) ** 0.7 * thick;
      pos.push(at.x + up.x * u + side.x * v, at.y + up.y * u + side.y * v, at.z + up.z * u + side.z * v);
      if (i < steps) {
        const a = i * ring + j;
        const b = i * ring + ((j + 1) % ring);
        index.push(a, b, a + ring, b, b + ring, a + ring);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

const bend = (p: THREE.Vector3) => { p.z -= 0.3 * p.x * p.x; };

type Add = (geo: THREE.BufferGeometry, mat: THREE.Material, x?: number, y?: number, z?: number, parent?: THREE.Object3D) => THREE.Mesh;

/** A lens seen from the front: dark barrel, thin ring, domed glass */
function lens(add: Add, r: number, x: number, y: number, z: number) {
  add(new THREE.CylinderGeometry(r, r, 0.1, 48).rotateX(PI / 2), dark(), x, y, z);
  const ring = led();
  add(new THREE.TorusGeometry(r * 0.94, r * 0.07, 12, 56), ring, x, y, z + 0.05);
  const glass = add(new THREE.SphereGeometry(r * 0.72, 32, 20), dark(), x, y, z + 0.03);
  glass.scale.z = 0.4;
  return ring;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const PALE = 0xd98aff;
const MINT = 0x9af5ec;
const step = THREE.MathUtils.smoothstep;
const mod = (t: number, n: number) => ((t % n) + n) % n;
/** Rises from 0 to 1 at `from` and falls back at `to` */
const during = (p: number, from: number, to: number, soft = 0.4) => step(p, from, from + soft) * (1 - step(p, to, to + soft));

/** See-through light, for holograms and guides */
const holo = (color: number, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const tint = (color: number) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 0.5 });

/** Round bars between pairs of points, as one mesh */
function bars(pairs: [THREE.Vector3, THREE.Vector3][], r: number) {
  return mergeGeometries(pairs.map(([a, b]) => {
    const along = b.clone().sub(a);
    return new THREE.CylinderGeometry(r, r, along.length(), 8)
      .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), along.normalize()))
      .translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  }));
}

/** The edges of a shape as round bars */
function wire(geo: THREE.BufferGeometry, r: number) {
  const pos = new THREE.EdgesGeometry(geo, 1).attributes.position;
  const pairs: [THREE.Vector3, THREE.Vector3][] = [];
  for (let i = 0; i < pos.count; i += 2) pairs.push([new THREE.Vector3().fromBufferAttribute(pos, i), new THREE.Vector3().fromBufferAttribute(pos, i + 1)]);
  return bars(pairs, r);
}
const cubeWire = (size: number, r: number) => wire(new THREE.BoxGeometry(size, size, size), r);

/** A cone of light along +y that fades out towards its wide end */
function beam(near: number, far: number, length: number, color: number, strength: number) {
  const geo = new THREE.CylinderGeometry(far, near, length, 40, 8, true).translate(0, length / 2, 0);
  const pos = geo.attributes.position;
  const c = new THREE.Color(color);
  const rgba: number[] = [];
  for (let i = 0; i < pos.count; i++) rgba.push(c.r, c.g, c.b, strength * (1 - pos.getY(i) / length));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(rgba, 4));
  const mat = holo(0xffffff, 1);
  mat.vertexColors = true;
  return { geo, mat };
}

/** Four faces of light between four lines that start at `from` and run along `along`. They fade out towards the end */
function fence(from: THREE.Vector3[], along: THREE.Vector3[], color: number, strength: number) {
  const steps = 10;
  const c = new THREE.Color(color);
  const rgba: number[] = [];
  const index: number[] = [];
  from.forEach((_, side) => {
    for (let i = 0; i <= steps; i++) {
      const alpha = strength * (1 - i / steps) ** 1.2;
      rgba.push(c.r, c.g, c.b, alpha, c.r, c.g, c.b, alpha);
      const a = (side * (steps + 1) + i) * 2;
      if (i < steps) index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.Float32BufferAttribute(new Float32Array((rgba.length / 4) * 3), 3);
  geo.setAttribute('position', pos);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(rgba, 4));
  geo.setIndex(index);
  const mat = holo(0xffffff, 1);
  mat.vertexColors = true;
  const p = V(0, 0, 0);
  /** Lets the faces reach as far as the lines do, from 0 to 1 */
  const grow = (out: number) => {
    let n = 0;
    from.forEach((_, side) => {
      for (let i = 0; i <= steps; i++) {
        for (const k of [side, (side + 1) % from.length]) {
          p.copy(from[k]).addScaledVector(along[k], (out * i) / steps);
          pos.setXYZ(n++, p.x, p.y, p.z);
        }
      }
    });
    pos.needsUpdate = true;
  };
  return { geo, mat, grow };
}

/** Six shutter blades over a lens. `open` runs from 0 (shut) to 1 */
function iris() {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { open: { value: 1 } },
    vertexShader: 'varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform float open;
      varying vec2 at;
      void main() {
        float first = -9.0;
        float second = -9.0;
        for (int i = 0; i < 6; i++) {
          float a = float(i) * 1.0471976 + (1.0 - open) * 0.9;
          float d = dot(at, vec2(cos(a), sin(a)));
          if (d > first) { second = first; first = d; } else if (d > second) { second = d; }
        }
        if (first < open * 1.05) discard;
        float seam = smoothstep(0.02, 0.07, first - second);
        gl_FragColor = vec4(mix(vec3(0.33, 0.82, 0.78), vec3(0.07, 0.1, 0.14) + 0.1 * first, seam), 1.0);
      }`,
  });
}

const LIT = new THREE.Color(TEAL);
// Every element faces +z and fits a box about two units wide. root.userData.tick(seconds) moves the
// parts of a device, and at two seconds it shows its best side: that is the picture for people who asked for less motion.
const builders: Record<TrinketKind, (add: Add, root: THREE.Group) => void> = {
  // Quest-like: short, round front, three camera windows spread across it, soft cushion, two straps
  // Now and then it sends a line of light forward from each corner of its front, with a fading face between each two
  headset(add, root) {
    add(blob(0.74, 0.5, 0.36, 2.35, bend, 48), shell());
    add(blob(0.66, 0.46, 0.28, 2.4, (p) => {
      if (p.y < 0) p.y *= 1 - 0.22 * Math.exp(-((p.x / 0.22) ** 2));
      bend(p);
    }, 32), rubber(), 0, -0.04, -0.34);
    for (const x of [-0.31, 0, 0.31]) {
      const eye = add(new THREE.CapsuleGeometry(0.07, 0.15, 14, 36), dark(), x, 0.05, 0.35 - 0.52 * x * x);
      eye.scale.z = 0.4;
      eye.rotation.y = 1.05 * x;
    }
    const band = new THREE.CatmullRomCurve3([V(0.62, 0.03, -0.4), V(0.73, 0.03, -0.75), V(0.67, 0, -1.18), V(0.38, -0.04, -1.5), V(0, -0.05, -1.6), V(-0.38, -0.04, -1.5), V(-0.67, 0, -1.18), V(-0.73, 0.03, -0.75), V(-0.62, 0.03, -0.4)]);
    add(strap(band, V(0, 1, 0), 0.08, 0.03), shell());
    add(strap(new THREE.CatmullRomCurve3([V(0, 0.38, -0.34), V(0, 0.68, -0.62), V(0, 0.75, -0.95), V(0, 0.5, -1.38), V(0, 0, -1.6)]), V(1, 0, 0), 0.08, 0.026), shell());

    const reach = 0.72;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; // around the front, so neighbours follow each other
    const from = corners.map(([x, y]) => V(x * 0.56, y * 0.34, -0.08));
    const along = corners.map(([x, y]) => V(x * 0.42, y * 0.3, 1).normalize());
    const faces = fence(from, along.map((d) => d.clone().multiplyScalar(reach)), TEAL, 0.9);
    const between = add(faces.geo, faces.mat);
    between.frustumCulled = false; // its shape changes while it grows
    const rays = from.map((p, i) => {
      const { geo, mat } = beam(0.014, 0.014, reach, TEAL, 1);
      const ray = add(geo, mat, p.x, p.y, p.z);
      ray.quaternion.setFromUnitVectors(V(0, 1, 0), along[i]);
      return ray;
    });
    root.userData.tick = (t: number) => {
      const p = mod(t, 5);
      const out = step(p, 0.4, 1.3);
      const fade = 1 - step(p, 2.3, 3.1);
      between.visible = out > 0 && fade > 0;
      if (between.visible) faces.grow(out);
      faces.mat.opacity = fade;
      rays.forEach((ray) => {
        ray.visible = between.visible;
        ray.scale.y = max(0.01, out);
        (ray.material as THREE.MeshBasicMaterial).opacity = fade;
      });
    };
  },
  // Tracking camera on a wall bracket. The plate stays put, the head turns, and now and then it takes a shot
  camera(add, root) {
    add(new RoundedBoxGeometry(0.62, 0.9, 0.1, 6, 0.05), rubber(), 0, 0.1, -0.95);
    for (const y of [-0.22, 0.42]) add(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 20).rotateX(PI / 2), dark(), 0, y, -0.89);
    add(new THREE.CylinderGeometry(0.075, 0.075, 0.62, 24).rotateX(PI / 2), rubber(), 0, 0.1, -0.62);
    add(new THREE.SphereGeometry(0.15, 28, 20), dark(), 0, 0.1, -0.32);
    const head = new THREE.Group();
    head.position.set(0, 0.1, -0.32);
    root.add(head);
    root.userData.head = head;
    add(new RoundedBoxGeometry(0.72, 0.62, 0.95, 8, 0.17), shell(), 0, 0, 0.42, head);
    add(new THREE.CylinderGeometry(0.17, 0.17, 0.6, 32).rotateX(PI / 2), rubber(), 0, 0, 0.45, head);
    const ring = lens((geo, mat, x, y, z) => add(geo, mat, x, y, z, head), 0.23, 0, 0, 0.9);
    const blades = iris();
    add(new THREE.CircleGeometry(0.2, 48), blades, 0, 0, 1.0, head);
    const flash = holo(0xe8fffb, 0);
    add(new THREE.CircleGeometry(0.34, 48), flash, 0, 0, 1.02, head);
    root.userData.tick = (t: number) => {
      const p = mod(t, 5);
      // Two quick shots in a row every other time
      const click = (at: number) => max(0, 1 - abs(p - at) / 0.16);
      const shut = max(click(0.2), mod(Math.floor(t / 5), 2) ? click(0.65) : 0);
      blades.uniforms.open.value = 1 - min(1, shut * 1.25);
      const after = p > 0.2 ? Math.exp(-(p - 0.2) * 7) : 0;
      flash.opacity = 0.55 * after * (1 - shut);
      ring.color.copy(LIT).multiplyScalar(1 + after * 1.5);
    };
  },
  // Touch light for reaction games: a round button on a flared foot, a ring of LEDs under a clear cap
  pod(add, root) {
    const turned = (points: [number, number][]) =>
      new THREE.LatheGeometry(new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(48), 72).rotateX(PI / 2);
    add(turned([[0, -0.4], [0.9, -0.4], [0.98, -0.36], [0.94, -0.26], [0.8, -0.08], [0.77, 0.04], [0.7, 0.07], [0, 0.07]]), rubber());
    // Grip notches around the foot
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6) * 2 * PI;
      const notch = add(new RoundedBoxGeometry(0.1, 0.34, 0.12, 4, 0.045), dark(), cos(a) * 0.9, sin(a) * 0.9, -0.3);
      notch.rotation.z = a;
    }
    add(new THREE.TorusGeometry(0.76, 0.03, 14, 96), led(), 0, 0, 0.05);
    add(new THREE.CylinderGeometry(0.7, 0.7, 0.03, 72).rotateX(PI / 2), new THREE.MeshStandardMaterial({ color: 0x0e3438, roughness: 0.9, emissive: TEAL, emissiveIntensity: 0.1, envMapIntensity: 0.25 }), 0, 0, 0.075);
    const lights: THREE.MeshBasicMaterial[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * PI;
      const mat = led();
      lights.push(mat);
      const bar = add(new THREE.CapsuleGeometry(0.045, 0.13, 8, 16), mat, cos(a) * 0.5, sin(a) * 0.5, 0.1);
      bar.rotation.z = a - PI / 2;
    }
    const rim = add(new THREE.TorusGeometry(0.2, 0.022, 12, 48), led(POP), 0, 0, 0.17);
    const button = add(new THREE.CylinderGeometry(0.15, 0.17, 0.08, 40).rotateX(PI / 2), rubber(), 0, 0, 0.15);
    const wave = add(new THREE.TorusGeometry(0.3, 0.02, 10, 72), holo(PALE, 0), 0, 0, 0.13);
    const hit = new THREE.Color(PALE);
    // A light runs around it until somebody hits it
    root.userData.tick = (t: number) => {
      const p = mod(t, 5.5);
      const flash = p < 1.2 ? Math.exp(-p * 3.2) : 0;
      lights.forEach((mat, i) => {
        const behind = mod(t * 0.35 - i / lights.length, 1);
        mat.color.copy(LIT).multiplyScalar(0.3 + 1.1 * (1 - behind) ** 2).lerp(hit, flash);
      });
      const press = p < 0.35 ? sin((p / 0.35) * PI) : 0;
      button.position.z = 0.15 - press * 0.06;
      rim.position.z = 0.17 - press * 0.06;
      const spread = min(1, p / 0.8);
      wave.scale.setScalar(0.6 + spread * 1.7);
      (wave.material as THREE.MeshBasicMaterial).opacity = p < 0.8 ? 0.9 * (1 - spread) : 0;
    };
    add(turned([[0.73, 0.06], [0.72, 0.15], [0.62, 0.22], [0.3, 0.25], [0.001, 0.25]]), clear());
    root.rotation.x = -0.75; // lies back, so the foot shows
  },
  // A phone in AR: it scans the floor, then a virtual cube pops out of the screen
  phone(add, root) {
    add(new RoundedBoxGeometry(1.06, 2, 0.12, 8, 0.06), shell());
    add(new RoundedBoxGeometry(0.98, 1.92, 0.03, 6, 0.015), dark(), 0, 0, 0.055);
    const line = (x1: number, y1: number, x2: number, y2: number, mat: THREE.Material, w = 0.014) => {
      const bar = add(new THREE.PlaneGeometry(Math.hypot(x2 - x1, y2 - y1), w), mat, (x1 + x2) / 2, (y1 + y2) / 2, 0.074);
      bar.rotation.z = Math.atan2(y2 - y1, x2 - x1);
    };
    // The floor the phone has found, in perspective
    const floor = new THREE.MeshBasicMaterial({ color: TEAL, transparent: true, opacity: 0.45, toneMapped: false });
    for (let i = -3; i <= 3; i++) line(i * 0.07, -0.12, i * 0.135, -0.78, floor);
    for (const [y, w] of [[-0.12, 0.21], [-0.24, 0.245], [-0.4, 0.292], [-0.59, 0.349], [-0.78, 0.405]]) line(-w, y, w, y, floor);
    // Viewfinder corners
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      line(x * 0.39, y * 0.84, x * 0.25, y * 0.84, led(), 0.026);
      line(x * 0.39, y * 0.84, x * 0.39, y * 0.7, led(), 0.026);
    }
    const scan = add(new THREE.PlaneGeometry(0.88, 0.02), holo(MINT, 1), 0, 0, 0.076);
    const trail = add(new THREE.PlaneGeometry(0.88, 0.22).translate(0, 0.11, 0), holo(TEAL, 0.16), 0, 0, 0.075);
    const cube = new THREE.Group();
    cube.position.set(0, 0.06, 0.42);
    root.add(cube);
    add(new THREE.BoxGeometry(0.48, 0.48, 0.48), holo(POP, 0.32), 0, 0, 0, cube);
    add(cubeWire(0.48, 0.014), led(PALE), 0, 0, 0, cube);
    root.userData.tick = (t: number) => {
      const p = mod(t, 7);
      const out = p < 1 ? THREE.MathUtils.clamp(p / 0.6, 0, 1) : 1 - step(p, 5, 5.4);
      const spring = p < 1 ? 1 + 2.7 * (out - 1) ** 3 + 1.7 * (out - 1) ** 2 : out; // goes a little too far, then settles
      cube.scale.setScalar(max(0.01, spring));
      cube.position.z = 0.1 + 0.32 * spring;
      cube.rotation.set(0.35, t * 0.5 + 0.6, 0);
      const sweep = THREE.MathUtils.clamp((p - 5.3) / 1.6, 0, 1);
      scan.visible = trail.visible = sweep > 0 && sweep < 1;
      scan.position.y = trail.position.y = 0.86 - sweep * 1.72;
      if (trail.visible) trail.scale.y = min(1, sweep * 6);
    };
  },
  // AR glasses in one piece. What they show the wearer floats in front of them
  glasses(add, root) {
    add(blob(0.95, 0.31, 0.07, 3.2, (p) => {
      if (p.y < 0) p.y *= 1 - 0.62 * Math.exp(-((p.x / 0.17) ** 2)); // room for the nose
      p.z -= 0.2 * p.x * p.x;
    }, 48), shell());
    for (const s of [-1, 1]) {
      add(strap(new THREE.CatmullRomCurve3([V(s * 0.86, 0.1, -0.14), V(s * 0.95, 0.1, -0.4), V(s * 0.94, 0.09, -0.95), V(s * 0.9, 0, -1.25), V(s * 0.87, -0.16, -1.4)]), V(0, 1, 0), 0.075, 0.032), shell());
    }

    // A window with text on the left, a dial on the right
    const list = new THREE.Group();
    list.position.set(-0.5, 0.12, 0.42);
    root.add(list);
    add(new RoundedBoxGeometry(0.5, 0.36, 0.012, 4, 0.006), holo(POP, 0.28), 0, 0, 0, list);
    const rows = [0.34, 0.24, 0.3].map((w, i) => add(new THREE.PlaneGeometry(w, 0.032).translate(w / 2, 0, 0), led(i ? MINT : PALE), -0.18, 0.09 - i * 0.085, 0.012, list));
    const dial = new THREE.Group();
    dial.position.set(0.5, 0.1, 0.42);
    root.add(dial);
    add(new THREE.TorusGeometry(0.19, 0.012, 8, 56), holo(TEAL, 0.5), 0, 0, 0, dial);
    const hand = add(new THREE.TorusGeometry(0.19, 0.024, 10, 40, 1.9), led(), 0, 0, 0, dial);
    const pin = add(new THREE.ConeGeometry(0.06, 0.13, 4), led(PALE), 0, 0, 0, dial);
    root.userData.tick = (t: number) => {
      const p = mod(t, 7);
      const a = during(p, 0.2, 5.6);
      const b = during(p, 0.6, 5.4);
      list.scale.set(max(0.01, a), max(0.01, a), 1);
      list.position.z = 0.1 + 0.32 * a;
      dial.scale.setScalar(max(0.01, b));
      dial.position.z = 0.1 + 0.32 * b;
      rows.forEach((r, i) => { r.scale.x = 0.55 + 0.45 * abs(sin(t * 0.9 + i * 1.3)); });
      hand.rotation.z = -t * 1.4;
      pin.rotation.y = t * 1.5;
    };
  },
  // An app window. A dialog pops out of it, the pointer presses its button, and the window gets to work
  window(add, root) {
    add(new RoundedBoxGeometry(1.9, 1.3, 0.09, 8, 0.045), shell());
    add(new RoundedBoxGeometry(1.8, 1.2, 0.03, 6, 0.015), dark(), 0, 0, 0.04);
    const pill = (w: number, h: number) => {
      const r = min(w, h) / 2;
      const s = new THREE.Shape();
      s.absarc(w - r, 0, r, -PI / 2, PI / 2, false);
      s.absarc(r, 0, r, PI / 2, PI * 1.5, false);
      return new THREE.ShapeGeometry(s, 10);
    };
    const flat = 0.062;
    // Title bar
    add(pill(0.42, 0.05), led(PALE), -0.8, 0.49, flat);
    [TEAL, TEAL, POP].forEach((c, i) => add(new THREE.CircleGeometry(0.034, 20), led(c), 0.56 + i * 0.12, 0.49, flat));
    add(new THREE.PlaneGeometry(1.74, 0.012), holo(TEAL, 0.5), 0, 0.39, flat);
    // Sidebar with one row lit
    const lit = add(pill(0.44, 0.13), holo(TEAL, 0.35), -0.84, 0.24, flat);
    for (let i = 0; i < 4; i++) add(pill([0.28, 0.22, 0.3, 0.2][i], 0.04), led(i ? 0x4d8f8b : MINT), -0.77, 0.24 - i * 0.2, flat + 0.004);
    // Rows with a switch
    const knobs = [0, 1, 2].map((i) => {
      const y = 0.22 - i * 0.2;
      add(pill([0.5, 0.38, 0.45][i], 0.045), led(0x6fb5b0), -0.24, y, flat);
      const track = holo(TEAL, 0.3);
      add(pill(0.24, 0.12), track, 0.56, y, flat);
      return { track, knob: add(new THREE.CircleGeometry(0.043, 24), led(MINT), 0.62, y, flat + 0.006) };
    });
    add(pill(1.04, 0.07), holo(TEAL, 0.25), -0.24, -0.45, flat);
    const done = add(pill(1.04, 0.07), led(), -0.24, -0.45, flat + 0.004);

    const dialog = new THREE.Group();
    root.add(dialog);
    add(new RoundedBoxGeometry(0.92, 0.62, 0.05, 6, 0.025), shell(), 0, 0, 0, dialog);
    add(new THREE.PlaneGeometry(0.84, 0.54), holo(0x7a14b0, 0.88), 0, 0, 0.027, dialog);
    add(pill(0.5, 0.055), led(PALE), -0.35, 0.16, 0.034, dialog);
    add(pill(0.62, 0.035), led(0xc79ae6), -0.35, 0.04, 0.034, dialog);
    const button = add(pill(0.34, 0.15), led(), 0.02, -0.15, 0.034, dialog);

    const arrow = new THREE.Shape([[0, 0], [0, -0.3], [0.07, -0.235], [0.12, -0.35], [0.17, -0.328], [0.122, -0.215], [0.215, -0.21]].map(([x, y]) => new THREE.Vector2(x, y)));
    const cursor = add(new THREE.ExtrudeGeometry(arrow, { depth: 0.02, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), led(0xffffff));

    root.userData.tick = (t: number) => {
      const p = mod(t, 8);
      const open = step(p, 0.3, 0.9) * (1 - step(p, 2.9, 3.3));
      dialog.visible = open > 0.01;
      dialog.scale.setScalar(max(0.01, open));
      dialog.position.set(0.42, -0.2, 0.08 + 0.36 * open);
      const press = during(p, 2.5, 2.65, 0.12);
      button.position.z = 0.034 - 0.015 * press;
      (button.material as THREE.MeshBasicMaterial).color.set(press > 0.5 ? PALE : TEAL);
      const go = step(p, 0.9, 2.2) * (1 - step(p, 4.2, 5.6));
      cursor.position.set(0.95 - 0.32 * go, -0.5 + 0.16 * go, 0.54 - 0.05 * press);
      knobs.forEach(({ track, knob }, i) => {
        const on = step(p, 3.2 + i * 0.35, 3.5 + i * 0.35) * (1 - step(p, 7.2, 7.6));
        knob.position.x = 0.62 + 0.12 * on;
        track.color.set(TEAL).lerp(new THREE.Color(POP), on);
        track.opacity = 0.3 + 0.7 * on;
      });
      done.scale.x = max(0.07, step(p, 3.6, 6.6) * (1 - step(p, 7.2, 7.6)));
      lit.position.y = 0.24 - 0.2 * step(p, 6.7, 7);
      if (p > 7.6) lit.position.y = 0.24 - 0.2 * (1 - step(p, 7.6, 7.9));
    };
  },
  // The move handle from the scene view
  move(add) {
    add(new RoundedBoxGeometry(0.34, 0.34, 0.34, 6, 0.06), shell());
    // Three arrows: up, right and towards you
    const turns = [new THREE.Matrix4(), new THREE.Matrix4().makeRotationZ(-PI / 2), new THREE.Matrix4().makeRotationX(PI / 2)];
    [TEAL, POP, MINT].forEach((color, i) => {
      const mat = tint(color);
      add(new THREE.CylinderGeometry(0.048, 0.048, 0.9, 20).translate(0, 0.62, 0).applyMatrix4(turns[i]), mat);
      add(new THREE.ConeGeometry(0.155, 0.36, 36).translate(0, 1.2, 0).applyMatrix4(turns[i]), mat);
    });
  },
  // The rotate handle: a ring around every axis
  rotate(add) {
    add(new RoundedBoxGeometry(0.72, 0.72, 0.72, 6, 0.1), shell());
    const ring = () => new THREE.TorusGeometry(0.95, 0.034, 14, 120);
    add(ring().rotateX(PI / 2), tint(TEAL));
    add(ring().rotateY(PI / 2), tint(POP));
    add(ring(), tint(MINT));
  },
};

/** The device, centred and scaled so that no part leaves a sphere of radius one however it turns. */
function build(kind: TrinketKind) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  builders[kind]((geo, mat, x = 0, y = 0, z = 0, parent = body) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }, body);
  body.userData.tick?.(2);
  body.updateMatrixWorld(true);
  const centre = new THREE.Box3().setFromObject(body, true).getCenter(new THREE.Vector3());
  let radius = 0;
  const p = new THREE.Vector3();
  body.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) radius = max(radius, p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).distanceTo(centre));
  });
  if (body.userData.head) radius *= 1.12; // the head swings out a little
  if (kind === 'move') radius *= 0.84; // it fills one corner of its sphere
  if (kind === 'glasses') radius *= 0.78; // long arms, so the front may use more of the space
  body.position.copy(centre).multiplyScalar(-1 / radius);
  body.scale.setScalar(1 / radius);
  root.add(body);
  Object.assign(root.userData, body.userData);
  return root;
}

/** Moves the parts of an element. For people who asked for less motion it holds one good moment. */
function animate(root: THREE.Group, time: number, still: boolean) {
  (root.userData.tick as ((t: number) => void) | undefined)?.(still ? 2 : time);
}

function setup(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setPixelRatio(min(window.devicePixelRatio, 1.5));
  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  return { renderer, scene };
}

const pointer = { x: 0, y: 0, moved: false };
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.moved = true;
}, { passive: true });

/**
 * One canvas behind the whole page draws every device. Empty elements in the page mark where each
 * one floats, so CSS decides the layout. They turn to face the mouse and drift with it.
 * The canvas is taller than the screen and scrolls with the page, so the devices stay in place even
 * when a frame comes late. It moves along once the scroll nears its edge.
 */
export async function mountTrinkets(anchors: HTMLElement[], still: boolean) {
  const canvas = document.createElement('canvas');
  canvas.className = 'trinkets';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const { renderer, scene } = setup(canvas);
  const camera = new THREE.PerspectiveCamera(24, 1, 10, 20000);
  const roots: THREE.Group[] = [];
  for (const el of anchors) {
    const root = build(el.dataset.trinket as TrinketKind);
    scene.add(root);
    roots.push(root);
    await new Promise((done) => setTimeout(done)); // lets the page respond in between
  }
  const items = anchors.map((el, i) => {
    const root = roots[i];
    // Resting pose, a little different for each
    return { el, root, seed: i * 1.7, restX: 0.16 + 0.1 * sin(i * 2.1), restY: (i % 2 ? -1 : 1) * (0.42 + 0.14 * sin(i * 3.3)), rx: 0, ry: 0, dx: 0, dy: 0 };
  });
  let vw = 0;
  let vh = 0;
  let ch = 0; // canvas height
  let top = -1; // canvas position on the page
  const resize = () => {
    vw = document.documentElement.clientWidth;
    vh = window.innerHeight;
    ch = Math.round(min(vh * 1.6, document.body.offsetHeight));
    top = -1;
    canvas.style.height = `${ch}px`;
    renderer.setSize(vw, ch, false);
    camera.aspect = vw / ch;
    // One unit is one pixel on the page plane
    camera.position.z = ch / 2 / Math.tan((camera.fov * PI) / 360);
    camera.updateProjectionMatrix();
  };
  let blank = false;
  const draw = (time: number, delta: number) => {
    const spare = (ch - vh) / 2;
    const ideal = Math.round(max(0, min(window.scrollY - spare, document.body.offsetHeight - ch)));
    if (top < 0 || abs(ideal - top) > spare * 0.4) {
      top = ideal;
      canvas.style.transform = `translateY(${top}px)`;
    }
    const offset = window.scrollY - top; // from the screen to the canvas
    let any = false;
    const ease = still ? 1 : 1 - Math.exp(-delta * 4);
    for (const it of items) {
      const r = it.el.getBoundingClientRect();
      it.root.visible = r.width > 0 && r.bottom + offset > -40 && r.top + offset < ch + 40;
      if (!it.root.visible) continue;
      any = true;
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const depth = r.width / 160; // bigger ones sit closer and move more
      const mx = pointer.moved ? max(-1, min(1, (pointer.x - x) / (vw * 0.5))) : 0;
      const my = pointer.moved ? max(-1, min(1, (pointer.y - y) / (vh * 0.6))) : 0;
      const follow = pointer.moved ? 0.25 : 1; // the resting pose gives way to the mouse
      it.ry += (it.restY * follow + mx * 0.95 - it.ry) * ease;
      it.rx += (it.restX * follow + my * 0.38 - it.rx) * ease;
      it.dx += (mx * -9 * depth - it.dx) * ease;
      it.dy += (my * -6 * depth - it.dy) * ease;
      const float = still ? 0 : sin(time * 0.8 + it.seed);
      const rx = it.rx + float * 0.05;
      const ry = it.ry + (still ? 0 : sin(time * 0.5 + it.seed) * 0.08);
      const head = it.root.userData.head as THREE.Object3D | undefined;
      if (head) {
        it.root.rotation.set(0.12, it.restY > 0 ? 0.5 : -0.5, 0);
        head.rotation.set(rx - 0.12, ry - it.root.rotation.y, 0);
      } else {
        it.root.rotation.set(rx, ry, -0.04);
      }
      animate(it.root, time + it.seed * 2.3, still); // no two act at the same moment
      it.root.position.set(x + it.dx - vw / 2, ch / 2 - (y + offset + it.dy + float * 5), 0);
      it.root.scale.setScalar(r.width / 2); // the device never leaves its spot by more than the drift
    }
    if (any || !blank) renderer.render(scene, camera);
    blank = !any;
  };
  resize();
  renderer.render(scene, camera); // everything once, so no device costs a frame when it first appears
  draw(0, 0);
  canvas.classList.add('is-ready');
  window.addEventListener('resize', () => { resize(); draw(0, 0); });
  if (still) {
    window.addEventListener('scroll', () => requestAnimationFrame(() => draw(0, 0)), { passive: true });
    return;
  }
  let last = performance.now();
  const loop = (now: number) => {
    draw(now / 1000, min(0.05, (now - last) / 1000));
    last = now;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/** One larger device on its own canvas, for sections with their own background. */
export function mountStage(canvas: HTMLCanvasElement, kind: TrinketKind, still: boolean) {
  const { renderer, scene } = setup(canvas);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 40);
  const root = build(kind);
  const pivot = new THREE.Group();
  pivot.add(root);
  scene.add(pivot);
  camera.position.set(0, 0.35, 5.1);
  camera.lookAt(0, 0, 0);
  let time = 0;
  let rx = 0.02;
  let ry = -0.5;
  const draw = (delta: number) => {
    time += delta;
    const r = canvas.getBoundingClientRect();
    const mx = pointer.moved ? max(-1, min(1, (pointer.x - r.left - r.width / 2) / (window.innerWidth * 0.6))) : 0;
    const my = pointer.moved ? max(-1, min(1, (pointer.y - r.top - r.height / 2) / window.innerHeight)) : 0;
    const ease = 1 - Math.exp(-delta * 4);
    ry += ((pointer.moved ? mx * 0.95 : -0.5) + sin(time * 0.5) * 0.1 - ry) * ease;
    rx += (my * 0.45 + 0.02 - rx) * ease;
    pivot.rotation.set(rx, ry, 0);
    animate(root, time + 1, still);
    pivot.position.y = sin(time * 0.8) * 0.03;
    renderer.render(scene, camera);
  };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.zoom = min(1, w / h);
    camera.updateProjectionMatrix();
    draw(0);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
  canvas.classList.add('is-ready');
  if (still) return;
  let frame = 0;
  let last = 0;
  const loop = (now: number) => {
    draw(min(0.05, (now - last) / 1000));
    last = now;
    frame = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (!entry.isIntersecting) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }).observe(canvas);
}
