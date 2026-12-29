// Projective stage. The camera, screen and plate use the same geometry on
// hardware WebGL and the portable Canvas renderer.
import * as T from "three";
import config from "../schedule.json";
const dine = config.restaurant;
const { min, max, sin, cos, abs, PI, exp } = Math;
export const clamp = (v: number) => min(1, max(0, v));
export function ease(t: number) {
  t = clamp(t);
  return t * t * (3 - 2 * t);
}
export const frames = dine
  ? ["arrival", "chef", "course", "p0"]
  : ["arrival", "room0", "room1", "4"];
function mapDepth(i: number, u: number, v: number) {
  // Distances along the optical axis in scene units. Floor, ceiling, walls,
  // furniture and distant scenery have independent depths.
  if (!dine && i === 0) {
    const deck = 1 + max(0, v - 0.735) * 5,
      house = 1 + max(0, u - 0.34) * 0.34;
    return 9 / max(deck, house, 1 + max(0, 0.28 - u - v) * 2.4);
  }
  if (!dine && i === 3)
    return 10 / max(1, 1 + max(0, v - 0.74) * 4, 1 + max(0, u - 0.4) * 0.49);
  if (!dine) {
    const floor = 1 + max(0, v - 0.51) * 3.5,
      ceiling = 1 + max(0, 0.31 - v) * 3;
    const wall = 1 + max(0, i === 1 ? 0.29 - u : u - 0.6) * 2.6;
    const sofa =
      i === 1 ? 1 + max(0, v - 0.53) * 4.2 : 1 + max(0, v - 0.5) * 2.5;
    return 8 / max(floor, wall, ceiling, sofa);
  }
  if (i === 0)
    return (
      8 /
      max(
        1,
        1 + max(0, v - 0.59) * 4.5,
        1 + max(0, u - 0.48) * 2.3,
        1 + max(0, 0.31 - u) * 3.5,
      )
    );
  if (i === 1)
    return 7 / max(1, 1 + max(0, u - 0.6) * 1.45, 1 + max(0, v - 0.67) * 2.7);
  return (
    8 / max(1, 1 + max(0, v - 0.6) * 3, 1 + max(0, abs(u - 0.5) - 0.25) * 2)
  );
}
type Shot = {
  mesh: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
  image: HTMLImageElement;
  points: Float32Array;
};
function buildShot(i: number, img: HTMLImageElement): Shot {
  const dish = dine && i === 2;
  const tex = new T.Texture(img);
  tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  tex.anisotropy = 4;
  const geo = new T.BufferGeometry(),
    p: number[] = [],
    uv: number[] = [],
    tris: number[] = [];
  const rows = dish ? 40 : 46,
    cols = dish ? 100 : 72;
  for (let j = 0; j <= rows; j++)
    for (let k = 0; k <= cols; k++) {
      let u = k / cols,
        v = j / rows;
      if (dish) {
        const a = u * 2 * PI,
          r = v * 0.491;
        u = 0.5 + r * cos(a);
        v = 0.5 + r * sin(a);
        const hill = (x: number, y: number, w: number, h: number) =>
          exp(-((u - x) ** 2 / (w * w) + (v - y) ** 2 / (h * h)));
        const height =
          0.13 * hill(0.55, 0.49, 0.25, 0.19) +
          0.045 * hill(0.34, 0.59, 0.17, 0.15) +
          0.074 * ease((r - 0.29) * 5) +
          0.017 * hill(0.53, 0.56, 0.14, 0.042);
        p.push((u - 0.5) * 2, (0.5 - v) * 2, height * 2);
      } else {
        const d = mapDepth(i, u, v);
        p.push(
          ((u - 0.5) * d * img.naturalWidth) / img.naturalHeight,
          (0.5 - v) * d,
          -d,
        );
      }
      uv.push(u, 1 - v);
      if (k && j) {
        const a = j * (cols + 1) + k,
          b = a - cols - 1;
        tris.push(b - 1, a - 1, b, b, a - 1, a);
      }
    }
  geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(tris);
  const mesh = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }),
  );
  mesh.frustumCulled = false;
  return { mesh, image: img, points: new Float32Array(p.length) };
}
// CPU fallback uses the camera matrix and UV coordinates directly.
function portable(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d")!,
    pv = new T.Matrix4(),
    vec = new T.Vector3();
  let buffer: ImageData, depth: Float32Array;
  const sources = new WeakMap<HTMLImageElement, Uint32Array>();
  return (s: Shot, cam: T.Camera) => {
    const { mesh, image, points: p } = s,
      w = canvas.width,
      h = canvas.height,
      g = mesh.geometry;
    if (!buffer || buffer.width !== w || buffer.height !== h) {
      buffer = c.createImageData(w, h);
      depth = new Float32Array(w * h);
    }
    const out = new Uint32Array(buffer.data.buffer);
    out.fill(0);
    depth.fill(2);
    const iw = image.naturalWidth,
      ih = image.naturalHeight;
    if (!sources.has(image)) {
      const tmp = document.createElement("canvas");
      tmp.width = iw;
      tmp.height = ih;
      const src = tmp.getContext("2d")!;
      src.drawImage(image, 0, 0);
      sources.set(
        image,
        new Uint32Array(src.getImageData(0, 0, iw, ih).data.buffer),
      );
    }
    const source = sources.get(image)!;
    mesh.updateMatrixWorld();
    cam.updateMatrixWorld();
    pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(
      mesh.matrixWorld,
    );
    const { position, uv } = g.attributes,
      idx = g.index!.array;
    for (let i = 0; i < position.count; i++) {
      vec.fromBufferAttribute(position, i).applyMatrix4(pv);
      p[3 * i] = (1 + vec.x) * 0.5 * w;
      p[3 * i + 1] = (1 - vec.y) * 0.5 * h;
      p[3 * i + 2] = vec.z;
    }
    for (let f = 0; f < idx.length; f += 3) {
      const a = idx[f],
        b = idx[f + 1],
        d = idx[f + 2],
        x = p[3 * a],
        y = p[3 * a + 1],
        z = p[3 * a + 2];
      const u = p[3 * b] - x,
        v = p[3 * b + 1] - y,
        l = p[3 * d] - x,
        t = p[3 * d + 1] - y,
        det = u * t - v * l;
      if (abs(det) < 0.001) continue;
      const x0 = max(0, Math.ceil(x + min(0, u, l))),
        x1 = min(w - 1, Math.floor(x + max(0, u, l))),
        y0 = max(0, Math.ceil(y + min(0, v, t))),
        y1 = min(h - 1, Math.floor(y + max(0, v, t)));
      if (x1 < x0 || y1 < y0) continue;
      const ax = uv.getX(a) * iw,
        ay = (1 - uv.getY(a)) * ih,
        bx = uv.getX(b) * iw - ax,
        by = (1 - uv.getY(b)) * ih - ay,
        dx = uv.getX(d) * iw - ax,
        dy = (1 - uv.getY(d)) * ih - ay;
      const dz = p[3 * d + 2] - z,
        bz = p[3 * b + 2] - z;
      for (let j = y0; j <= y1; j++) {
        let m = ((x0 - x) * t - (j - y) * l) / det,
          n = ((j - y) * u - (x0 - x) * v) / det;
        for (let i = x0; i <= x1; i++, m += t / det, n -= v / det) {
          if (m < -0.0001 || n < -0.0001 || m + n > 1.0001) continue;
          const key = j * w + i,
            q = z + bz * m + dz * n;
          if (q > depth[key]) continue;
          depth[key] = q;
          out[key] =
            source[
              min(iw - 1, (ax + m * bx + n * dx) | 0) +
                iw * min(ih - 1, (ay + m * by + n * dy) | 0)
            ];
        }
      }
    }
    c.putImageData(buffer, 0, 0);
  };
}
export function createStage(canvas: HTMLCanvasElement, invalidate: () => void) {
  const cam = new T.PerspectiveCamera(53, 1, 0.05, 90),
    scene = new T.Scene();
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  const renderer = gl
    ? new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
    : null;
  const draw = gl ? null : portable(canvas);
  let alive = true;
  const shots: Shot[] = [];
  frames.forEach((name, i) => {
    const img = new Image();
    img.onload = () => {
      if (alive) {
        shots[i] = buildShot(i, img);
        invalidate();
      }
    };
    img.src = "/" + name + ".webp";
  });
  let old: Shot | undefined;
  function render(
    i: number,
    p: number,
    mx: number,
    my: number,
    moving: boolean,
  ) {
    const shot = shots[i];
    if (!shot) {
      canvas.style.opacity = "0";
      return;
    }
    canvas.style.opacity = "1";
    const dish = dine && i === 2;
    const screen = canvas.clientWidth,
      high = canvas.clientHeight;
    if (!screen || !high) return;
    const ratio = min(
      devicePixelRatio,
      Math.sqrt((gl ? 3300000 : moving ? 740000 : 2260000) / (screen * high)),
    );
    const w = Math.round(screen * ratio),
      h = Math.round(high * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      if (renderer) renderer.setSize(w, h, false);
      else {
        canvas.width = w;
        canvas.height = h;
      }
    }
    const aspect = w / h;
    cam.aspect = aspect;
    if (old !== shot) {
      scene.clear();
      scene.add(shot.mesh);
      old = shot;
    }
    const scroll = clamp(p - i + 0.5),
      phase = i === 0 ? clamp(p * 2) : scroll;
    if (dish) {
      cam.position.set(0, 0, 2.5);
      cam.zoom = 1;
      shot.mesh.rotation.set(
        -0.52 + 0.39 * phase + my * 0.22,
        0.13 * sin(phase * PI) + mx * 0.32,
        1.65 * (phase - 0.5) + mx * 0.17,
        "YXZ",
      );
    } else {
      const a = shot.image.naturalWidth / shot.image.naturalHeight;
      const target = !i ? (dine ? 0.54 : 0.588) : i === 1 && dine ? 0.79 : 0.5;
      const shift = (target - 0.5) * max(0, a - aspect);
      cam.zoom = max(1, aspect / a) * (1.085 + 0.066 * phase);
      const dx = i === 0 ? 0.48 * phase : (phase - 0.5) * 0.86;
      cam.position.set(
        dx + mx * 0.25,
        0.09 * my - 0.09 * phase,
        0.0 - (i === 0 ? 1.68 : 0.84) * phase,
      );
      cam.setViewOffset(w, h, (shift * w) / aspect, 0, w, h);
    }
    cam.updateProjectionMatrix();
    if (renderer) renderer.render(scene, cam);
    else draw!(shot, cam);
    cam.clearViewOffset();
  }
  return {
    render,
    dispose() {
      alive = false;
      shots.forEach(({ mesh }) => {
        mesh.geometry.dispose();
        mesh.material.map?.dispose();
        mesh.material.dispose();
      });
      renderer?.dispose();
    },
  };
}
