import * as T from "three";
import config from "../schedule.json";
type Part = (
  parent: T.Object3D,
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  shape?: string,
) => T.Mesh;
export function build(scene: T.Scene, b: Part) {
  const upper = new T.Group(),
    roof = new T.Group(),
    targets: T.Object3D[] = [],
    lights: T.PointLight[] = [];
  scene.add(upper, roof);
  function mark(parent: T.Object3D, x: number, y: number, z: number) {
    let t = new T.Object3D();
    parent.add(t);
    t.position.set(x, y, z);
    targets.push(t);
  }
  function lamp(parent: T.Object3D, x: number, y: number, z: number) {
    const l = new T.PointLight(0xffa14c, 4, 8);
    l.position.set(x, y, z);
    parent.add(l);
    lights.push(l);
  }
  const ivory = "#fff2d9",
    oak = "#a16a41",
    brass = "#cc944d",
    ink = "#282427",
    glow = "#ffbf65*";
  const wine = "#703128",
    walnut = "#502918",
    green = "#22483e";
  b(scene, walnut, 0, -0.34, 0, 13, 0.66, 10, "soft");
  b(scene, brass, 0, -0.18, 0, 13.02, 0.065, 10.02);
  for (let j = 0; j < 18; j++)
    for (let i = 0; i < 8; i++) {
      b(
        scene,
        ["#855139", "#925d3d", "#7f492f", "#965935"][(i * 3 + j * 7) % 4],
        -5.6 + i * 1.6,
        0.013,
        -4.5 + j * 0.53,
        1.58,
        0.044,
        0.52,
      );
    }
  b(scene, green, 0, 2.03, -4.81, 13, 4.1, 0.31);
  b(scene, walnut, 0, 0.69, -4.57, 13, 1.33, 0.23);
  for (const y of [1.35, 3.96, 4.13])
    b(scene, brass, 0, y, -4.53, 13, 0.07, 0.18);
  for (let i = 0; i < 5; i++) {
    const x = -5 + i * 2.5;
    for (const [c, r, z] of [
      [brass, 0.96, -4.35],
      ["#162c30", 0.88, -4.31],
    ] as const) {
      b(scene, c, x, 2.7, z, r * 2, r * 2, 0.09, "orb");
      b(scene, c, x, 2.04, z, r * 2, 1.42, 0.09);
    }
    for (let j = -1; j <= 1; j++)
      b(scene, brass, x + j * 0.45, 2.28, -4.24, 0.028, j ? 2.22 : 2.53, 0.034);
    b(scene, brass, x, 2.66, -4.22, 1.82, 0.03, 0.04);
    b(scene, glow, x, 3.02, -4.14, 0.21, 0.37, 0.21, "orb");
  }
  for (let i = 0; i < 7; i++) {
    const z = -4.6 + 1.55 * i;
    b(scene, walnut, -6.36, 1.9, z, 0.17, 3.8, 0.13);
    if (i < 6) b(scene, "#a1bec7~", -6.36, 2, z + 0.77, 0.06, 3.65, 1.49);
  }
  for (const y of [0.24, 2.87, 3.85])
    b(scene, brass, -6.36, y, 0, 0.2, 0.09, 9.95);
  for (let j = 0; j < 2; j++) {
    const z = j ? 2.27 : -2;
    b(scene, wine, 5.93, 0.94, z, 0.72, 1.9, 3.94, "soft");
    for (let i = 0; i < 10; i++)
      b(
        scene,
        "#903f32",
        5.56,
        1.14,
        z - 1.68 + i * 0.37,
        0.12,
        1.45,
        0.35,
        "soft",
      );
    b(scene, brass, 5.93, 1.91, z, 0.7, 0.05, 3.85);
    lamp(scene, 3.97, 2.32, z);
  }
  lamp(scene, -3.2, 2.75, -0.9);
  config.capacity.forEach((seats, i) => {
    const x = i < 3 ? -4.14 : i < 6 ? -0.37 : 3.61,
      z = i < 6 ? ((i % 3) - 1) * 3.06 + 0.3 : i === 6 ? -1.94 : 2.37;
    const rad = seats === 6 ? 1.18 : seats === 4 ? 0.89 : 0.7;
    const g = new T.Group();
    g.position.set(x, 0, z);
    scene.add(g);
    b(g, brass, 0, 0.1, 0, 0.82, 0.12, 0.82, "round");
    b(g, walnut, 0, 0.54, 0, 0.27, 0.9, 0.27, "round");
    b(g, brass, 0, 0.89, 0, 2 * rad, 0.12, 2 * rad, "round");
    b(g, ivory, 0, 0.99, 0, 2 * rad + 0.025, 0.1, 2 * rad + 0.025, "round");
    for (let j = 0; j < seats; j++) {
      const place = new T.Group();
      g.add(place);
      place.rotation.y =
        (j * Math.PI * 2) / seats + (seats === 2 ? Math.PI / 2 : Math.PI / 4);
      const d = rad + 0.29;
      for (const k of [-0.23, 0.23])
        for (const l of [-0.2, 0.2])
          b(place, brass, k, 0.29, d + l, 0.05, 0.48, 0.05);
      b(place, i < 3 ? green : wine, 0, 0.53, d, 0.65, 0.19, 0.65, "soft");
      b(
        place,
        i < 3 ? green : wine,
        0,
        0.94,
        d + 0.28,
        0.68,
        0.87,
        0.15,
        "soft",
      );
      b(place, brass, 0, 1.37, d + 0.28, 0.54, 0.018, 0.08);
      b(place, brass, 0, 1.05, rad - 0.29, 0.46, 0.026, 0.46, "round");
      b(place, "#ffffff", 0, 1.074, rad - 0.29, 0.41, 0.035, 0.41, "round");
      b(place, green, 0, 1.108, rad - 0.29, 0.15, 0.037, 0.32);
      b(place, "#efe9ce~", 0.23, 1.22, rad - 0.48, 0.132, 0.17, 0.132, "orb");
      for (const k of [-0.26, 0.26])
        b(place, brass, k, 1.058, rad - 0.25, 0.028, 0.02, 0.32);
    }
    b(g, brass, 0, 1.23, 0, 0.14, 0.39, 0.14, "round");
    b(g, ivory, 0, 1.55, 0, 0.074, 0.29, 0.074, "round");
    b(g, glow, 0, 1.76, 0, 0.08, 0.18, 0.08, "orb");
    mark(g, 0, 1.99, 0);
  });
  return { upper, roof, targets, lights };
}
