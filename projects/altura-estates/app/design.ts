import * as T from "three";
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
  const stone = "#c9b298",
    teal = "#216460",
    leaf = "#455c31";
  b(scene, "#675a48", 0, -0.39, 0, 15, 0.7, 11, "soft");
  b(scene, stone, 0, -0.04, 0, 15, 0.16, 11, "soft");
  for (let i = 0; i < 29; i++)
    b(scene, "#ddc9ad", -7 + i * 0.5, 0.044, 0, 0.485, 0.013, 10.9);
  b(scene, "#408d90", -1.72, 0.09, 3.64, 9.8, 0.16, 3.06);
  b(scene, "#62bdbc", -1.72, 0.18, 3.64, 9.6, 0.035, 2.92);
  for (let i = 0; i < 85; i++)
    b(
      scene,
      i % 2 ? "#85cdca" : "#53afaf",
      -6 + ((i * 1.73) % 8.6),
      0.2,
      2.32 + ((i * 1.27) % 2.6),
      0.16 + (i % 6) * 0.08,
      0.005,
      0.026,
    ).rotation.y = Math.sin(i) * 0.21;
  for (const x of [-6.55, 3.1])
    b(scene, ivory, x, 0.13, 3.65, 0.15, 0.21, 3.12);
  for (const z of [2.13, 5.14])
    b(scene, ivory, -1.72, 0.13, z, 9.8, 0.21, 0.14);
  for (const x of [4.1, 5.38]) {
    b(scene, oak, x, 0.21, 3.5, 1, 0.26, 2.3, "soft");
    b(scene, ivory, x, 0.4, 3.7, 0.98, 0.18, 1.9, "soft");
    b(scene, ivory, x, 0.69, 2.55, 0.98, 0.17, 0.97, "soft").rotation.x = 0.69;
  }
  for (const x of [-6.8, 6.84]) {
    b(scene, leaf, x, 0.07, -1.9, 1.06, 0.2, 6.6);
    for (let i = 0; i < 5; i++) {
      const z = -4.5 + i * 1.33,
        h = 2.5 + Math.cos(i * 8 + x) * 0.83;
      b(scene, oak, x, 0.58, z, 0.14, 1, 0.14, "round");
      b(
        scene,
        i % 2 ? leaf : "#344824",
        x,
        0.67 + h / 2,
        z,
        0.84,
        h,
        0.84,
        "orb",
      );
      b(scene, "#708046", x, 0.37, z + 0.47, 0.7, 0.66, 0.74, "orb");
    }
  }
  for (const g of [scene, upper]) {
    const y = g === scene ? 0 : 2.64,
      x = g === scene ? 0 : -0.94,
      w = g === scene ? 11 : 8.8;
    b(g, ivory, x, y + 0.16, -1.44, w + 0.8, 0.28, 5.96);
    b(g, stone, x, y + 1.36, -4.09, w, 2.32, 0.22);
    for (let i = 0; i < 35; i++)
      b(g, oak, x - w / 2 + (w * i) / 35, y + 1.43, -3.95, 0.085, 2.22, 0.085);
    for (const side of [-1, 1]) {
      const end = x + (side * w) / 2;
      b(g, ivory, end, y + 1.44, -1.63, 0.22, 2.36, 5.1);
      b(g, ink, end - side * 0.22, y + 1.45, 0.87, 0.1, 2.32, 0.1);
    }
    for (let i = 0; i < 7; i++) {
      const u = x - w / 2 + (w * i) / 7;
      b(g, ink, u, y + 1.46, 0.9, 0.054, 2.34, 0.054);
      if (i < 2 || i > 4)
        b(g, "#86b1b3~", u + w / 14, y + 1.46, 0.9, w / 7, 2.3, 0.03);
    }
    b(g, stone, x - 1.48, y + 1.42, -2.03, 0.2, 2.32, 4.13);
    b(g, "#f2dbbb", x + 1, y + 0.31, -1.45, 4, 0.04, 3.4);
    b(g, glow, x, y + 2.54, -3.75, w - 0.5, 0.045, 0.06);
    lamp(g, x + 0.7, y + 1.95, -1.5);
  }
  b(roof, ivory, -0.94, 5.31, -1.45, 9.62, 0.32, 6.02);
  b(roof, stone, -0.94, 5.5, -1.45, 9.13, 0.08, 5.5);
  for (let i = 0; i < 20; i++)
    b(roof, oak, -5.2 + i * 0.18, 5.58, -1.45, 0.1, 0.11, 5.38);
  b(upper, ivory, 4.58, 2.79, -1.42, 2.59, 0.28, 5.92);
  for (let i = 0; i < 11; i++)
    b(upper, oak, 3.72 + i * 0.2, 2.98, -1.4, 0.12, 0.13, 5.55);
  b(upper, "#a0d0cb~", -0.94, 3.35, 1.48, 9.4, 0.82, 0.05);
  b(upper, ink, -0.94, 3.78, 1.48, 9.4, 0.038, 0.05);
  for (let i = 0; i < 10; i++)
    b(scene, oak, -5.39 + i * 0.18, 1.45, 1.07, 0.09, 2.37, 0.27);
  for (let i = 0; i < 3; i++)
    b(scene, ivory, 1, 0.095 + i * 0.07, 1.91 - i * 0.18, 3.45, 0.08, 0.25);
  b(scene, teal, 0.73, 0.58, -2, 3.52, 0.51, 1.2, "soft");
  b(scene, teal, 0.73, 1, -2.55, 3.52, 0.76, 0.28, "soft");
  for (const x of [-0.52, 0.68, 1.88])
    b(scene, ivory, x, 1, -2.24, 0.59, 0.53, 0.25, "soft").rotation.z = 0.16;
  b(scene, oak, 0.72, 0.61, -0.48, 1.39, 0.18, 1.39, "round");
  b(scene, ink, 0.72, 0.48, -0.48, 0.61, 0.35, 0.61, "round");
  b(upper, oak, 0.26, 3.19, -2.02, 2.8, 0.45, 3.2, "soft");
  b(upper, ivory, 0.26, 3.55, -2.02, 2.81, 0.34, 3.2, "soft");
  b(upper, teal, 0.26, 3.76, -1, 2.84, 0.09, 0.92);
  for (const x of [-0.41, 0.9])
    b(upper, ivory, x, 3.84, -3, 1.1, 0.26, 0.64, "soft");
  for (const x of [-1.6, 2.1]) {
    b(upper, oak, x, 3.36, -3, 0.67, 0.76, 0.7);
    b(upper, glow, x, 4, -3, 0.46, 0.52, 0.46, "round");
  }
  mark(scene, 0.44, 1.39, 1.32);
  mark(scene, -2, 0.71, 3.6);
  mark(upper, 0.26, 4.27, 1.52);
  return { upper, roof, targets, lights };
}
