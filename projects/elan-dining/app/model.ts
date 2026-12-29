import { software } from "./software";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { build } from "./design";
import settings from "../schedule.json";
const { restaurant } = settings;
export function start(
  canvas: HTMLCanvasElement,
  pins: HTMLElement,
  fail: () => void,
) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  const gl = context
    ? new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
    : software(canvas);
  gl.setPixelRatio(Math.min(devicePixelRatio, 1.7));
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFSoftShadowMap;
  gl.shadowMap.autoUpdate = false;
  gl.shadowMap.needsUpdate = true;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(35, 1, 0.1, 150);
  const sky = new T.HemisphereLight(
    restaurant ? 0xffdbbf : 0xfff9ee,
    0x978580,
    1.7,
  );
  const sun = new T.DirectionalLight(0xffebc8, 2.5);
  sun.position.set(-7, 13, 6);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -12,
    right: 12,
    top: 12,
    bottom: -12,
    near: 0.1,
    far: 40,
  });
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.0002;
  scene.add(sky, sun);
  const mats = new Map<string, T.MeshStandardMaterial>(),
    shapes = new Map<string, T.BufferGeometry>();
  function part(
    parent: T.Object3D,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    shape = "box",
  ) {
    const key = shape === "soft" ? [w, h, d].join() : shape;
    if (!shapes.has(key))
      shapes.set(
        key,
        shape === "soft"
          ? new RoundedBoxGeometry(w, h, d, context ? 2 : 1, 0.075)
          : shape === "round"
            ? new T.CylinderGeometry(0.5, 0.5, 1, context ? 32 : 16)
            : shape === "orb"
              ? new T.SphereGeometry(0.5, context ? 14 : 8, context ? 10 : 6)
              : new T.BoxGeometry(),
      );
    if (!mats.has(color))
      mats.set(
        color,
        new T.MeshStandardMaterial({
          color: color.slice(0, 7),
          roughness: color.endsWith("~") ? 0.12 : 0.72,
          transparent: color.endsWith("~"),
          opacity: 0.42,
          emissive: color.endsWith("*") ? color.slice(0, 7) : 0,
          emissiveIntensity: 0.65,
        }),
      );
    const m = new T.Mesh(shapes.get(key), mats.get(color));
    m.position.set(x, y, z);
    if (shape !== "soft") m.scale.set(w, h, d);
    m.castShadow = !color.endsWith("~");
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const { targets, upper, roof, lights } = build(scene, part);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let angle = restaurant ? 0.28 : 0.56,
    pitch = restaurant ? 0.79 : 0.48,
    radius = 1,
    focus = new T.Vector3(),
    raised = 0,
    level = 0;
  const home = new T.Vector3(0, restaurant ? 0.65 : 1.8, 0),
    aim = home.clone();
  focus.copy(home);
  let a = angle,
    p = pitch,
    r = reduced ? 1 : 1.24,
    frame = 0,
    active = true;
  const nodes = Array.from(pins.children) as HTMLElement[];
  function draw() {
    frame = 0;
    if (!active) return;
    const k = reduced ? 1 : context ? 0.13 : 0.32;
    a += (angle - a) * k;
    p += (pitch - p) * k;
    r += (radius - r) * k;
    level += (raised - level) * k;
    focus.lerp(aim, k);
    upper.position.y = level * 2.3;
    roof.position.y = level * 4.3;
    if (Math.abs(raised - level) > 0.00001) gl.shadowMap.needsUpdate = true;
    const dist = (restaurant ? 23 : 25) * Math.max(1, 1.22 / cam.aspect) * r;
    cam.position
      .set(Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p))
      .multiplyScalar(dist)
      .add(focus);
    cam.lookAt(focus);
    cam.updateMatrixWorld();
    targets.forEach((t, i) => {
      const v = t.getWorldPosition(new T.Vector3()).project(cam);
      nodes[i].style.transform =
        "translate(-50%,-50%) translate(" +
        ((1 + v.x) * canvas.clientWidth) / 2 +
        "px," +
        ((1 - v.y) * canvas.clientHeight) / 2 +
        "px)";
      nodes[i].style.visibility =
        Math.max(Math.abs(v.x), Math.abs(v.y)) > 0.94 || v.z > 1
          ? "hidden"
          : "visible";
    });
    gl.render(scene, cam);
    if (
      Math.abs(angle - a) +
        Math.abs(pitch - p) +
        Math.abs(radius - r) +
        Math.abs(raised - level) +
        focus.distanceTo(aim) >
      0.0001
    )
      update();
  }
  function update() {
    if (!frame && active) frame = requestAnimationFrame(draw);
  }
  const size = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    gl.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    update();
  });
  size.observe(canvas);
  let x = 0,
    y = 0;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    x = e.clientX;
    y = e.clientY;
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      angle -= (e.clientX - x) * 0.009;
      pitch = T.MathUtils.clamp(pitch + (e.clientY - y) * 0.007, 0.08, 1.53);
      x = e.clientX;
      y = e.clientY;
      update();
    }
  };
  function zoom(n: number) {
    radius = T.MathUtils.clamp(radius * n, 0.18, 1.65);
    update();
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom(e.deltaY > 0 ? 1.09 : 0.91);
  };
  function visit(i: number) {
    angle = restaurant ? 0.28 : 0.56;
    pitch = restaurant ? 0.79 : 0.48;
    radius = raised ? 1.14 : 1;
    aim.copy(home);
    aim.y += raised * 1.9;
    if (i >= 0) {
      targets[i].getWorldPosition(aim);
      aim.y -= restaurant ? 0.45 : 0.35;
      radius = restaurant ? 0.32 : 0.44;
      angle = restaurant ? -0.17 : [0.09, 0.55, -0.26][i];
      pitch = restaurant ? 0.56 : [0.15, 0.46, 0.19][i];
    }
    update();
  }
  function lost() {
    active = false;
    fail();
  }
  canvas.addEventListener("webglcontextlost", lost);
  return {
    visit,
    zoom,
    rotate(n: number) {
      angle += n;
      update();
    },
    split(v: boolean) {
      raised = Number(v);
      visit(-1);
    },
    light(v: boolean) {
      sky.intensity = v ? 0.42 : 1.7;
      sky.color.set(v ? 0x93afff : restaurant ? 0xffdbbf : 0xfff9ee);
      sun.intensity = v ? 0.24 : 2.5;
      lights.forEach((l) => (l.intensity = v ? 19 : 4));
      mats.forEach((m, c) => {
        if (c.endsWith("*")) m.emissiveIntensity = v ? 2 : 0.65;
      });
      update();
    },
    dispose() {
      active = false;
      cancelAnimationFrame(frame);
      size.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.onpointermove = canvas.onpointerdown = canvas.onwheel = null;
      shapes.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      sun.shadow.dispose();
      gl.dispose();
    },
  };
}
