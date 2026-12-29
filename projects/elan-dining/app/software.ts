import * as T from "three";
// CPU depth buffer for browsers with WebGL2 disabled. Reuse the same camera and meshes.
export function software(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  let image: ImageData,
    depth: Float32Array,
    w = 0,
    h = 0;
  const vp = new T.Matrix4(),
    transform = new T.Matrix4(),
    normal = new T.Matrix3(),
    pt = new T.Vector3(),
    n = new T.Vector3(),
    base = new T.Color();
  const points = new Float32Array(30000),
    normals = new Float32Array(30000);
  let metal = false,
    finish = 1;
  const cap = new Float32Array(256 * 256);
  for (let i = 0; i < cap.length; i++) {
    const nx = ((i % 256) - 127.5) / 127.5,
      ny = ((i >> 8) - 127.5) / 127.5,
      nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    const u = Math.atan2(2 * nx * nz, 2 * nz * nz - 1),
      v = ny * 2 * nz;
    const beam = (t: number, w: number) => Math.exp((-t * t) / (w * w));
    cap[i] =
      0.14 +
      0.24 * Math.max(0, v) +
      0.26 * (1 - nz) +
      0.69 * beam(v + 0.28, 0.12) +
      0.54 * beam(v - 0.8, 0.17) +
      1.38 * beam(u + 0.92, 0.24) +
      0.96 * beam(u - 1.34, 0.105) +
      0.78 * beam(u - 0.34, 0.04) +
      0.43 * beam(u + 1.87, 0.037) +
      0.34 * beam(v + 0.62, 0.035) +
      0.18 * beam(v - 0.045, 0.016) +
      0.17 * Math.sin(u * 9 + v) * Math.cos(v * 4);
  }

  function triangle(
    a: number,
    b: number,
    c: number,
    color: number,
    glass: boolean,
  ) {
    const x = points[a],
      y = points[a + 1],
      z = points[a + 2],
      u = points[b] - x,
      v = points[b + 1] - y,
      s = points[c] - x,
      t = points[c + 1] - y;
    const det = u * t - s * v;
    if (det >= -0.001 || z > 1 || points[b + 2] > 1 || points[c + 2] > 1)
      return;
    const x0 = Math.max(0, Math.ceil(x + Math.min(0, u, s))),
      x1 = Math.min(w - 1, Math.floor(x + Math.max(0, u, s)));
    const y0 = Math.max(0, Math.ceil(y + Math.min(0, v, t))),
      y1 = Math.min(h - 1, Math.floor(y + Math.max(0, v, t)));
    if (x1 < x0 || y1 < y0) return;
    const dz1 = points[b + 2] - z,
      dz2 = points[c + 2] - z,
      data = image.data;
    for (let j = y0; j <= y1; j++) {
      let f = ((x0 - x) * t - (j - y) * s) / det,
        g = ((j - y) * u - (x0 - x) * v) / det;
      for (let i = x0; i <= x1; i++, f += t / det, g -= v / det) {
        if (f < -0.00001 || g < -0.00001 || f + g > 1.00001) continue;
        const idx = j * w + i,
          q = z + f * dz1 + g * dz2;
        if (q >= depth[idx]) continue;
        depth[idx] = q;
        const o = idx * 4,
          k = glass && data[o + 3] ? 0.32 : 1;
        if (metal) {
          const l = 1 - f - g;
          const ix = Math.max(
            0,
            Math.min(
              255,
              (127.5 +
                127.5 * (normals[a] * l + normals[b] * f + normals[c] * g)) |
                0,
            ),
          );
          const iy = Math.max(
            0,
            Math.min(
              255,
              (127.5 +
                127.5 *
                  (normals[a + 1] * l +
                    normals[b + 1] * f +
                    normals[c + 1] * g)) |
                0,
            ),
          );
          const reflection = cap[iy * 256 + ix],
            lum =
              finish === 1
                ? reflection
                : 0.58 + iy * 0.002 + finish * reflection,
            white =
              finish === 1
                ? Math.max(0, lum - 1) * 145
                : finish * 38 * reflection * reflection;
          data[o] = (color >> 16) * lum + white;
          data[o + 1] = ((color >> 8) & 255) * lum + white;
          data[o + 2] = (color & 255) * lum + white;
          data[o + 3] = 255;
          continue;
        }
        data[o] = (color >> 16) * k + data[o] * (1 - k);
        data[o + 1] = ((color >> 8) & 255) * k + data[o + 1] * (1 - k);
        data[o + 2] = (color & 255) * k + data[o + 2] * (1 - k);
        data[o + 3] = 255;
      }
    }
  }
  return {
    shadowMap: {
      enabled: false,
      type: 0,
      autoUpdate: false,
      needsUpdate: false,
    },
    setPixelRatio(_: number) {},
    dispose() {},
    setSize(width: number, height: number, _: boolean) {
      const scale = Math.min(1.25, Math.sqrt(1150000 / (width * height)));
      w = canvas.width = Math.round(width * scale);
      h = canvas.height = Math.round(height * scale);
      image = ctx.createImageData(w, h);
      depth = new Float32Array(w * h);
    },
    render(scene: T.Scene, camera: T.Camera) {
      if (!image) return;
      image.data.fill(0);
      depth.fill(2);
      scene.updateMatrixWorld();
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const dark = (scene.children[0] as T.Light).intensity < 1;
      const lamps = scene
        .getObjectsByProperty("type", "PointLight")
        .map((l) => l.getWorldPosition(new T.Vector3()));
      for (const glass of [false, true])
        scene.traverse((obj) => {
          if (!(obj instanceof T.Mesh) || obj.material.transparent !== glass)
            return;
          const geo = obj.geometry,
            pos = geo.attributes.position,
            idx = geo.index?.array;
          transform.multiplyMatrices(vp, obj.matrixWorld);
          normal.getNormalMatrix(obj.matrixWorld);
          const center = pt.setFromMatrixPosition(obj.matrixWorld);
          const warmth = dark
            ? Math.max(
                ...lamps.map(
                  (l) => 1 / (1 + 0.22 * l.distanceToSquared(center)),
                ),
              )
            : 0;
          finish = obj.material.metalness;
          metal = finish > 0;
          base.copy(obj.material.color);
          if (dark)
            base.multiply(
              new T.Color(
                0.13 + warmth * 1.5,
                0.18 + warmth * 0.57,
                0.34 + warmth * 0.09,
              ),
            );
          for (let i = 0; i < pos.count; i++) {
            pt.fromBufferAttribute(pos, i).applyMatrix4(transform);
            points[3 * i] = (pt.x + 1) * w * 0.5;
            points[3 * i + 1] = (1 - pt.y) * h * 0.5;
            points[3 * i + 2] = pt.z;
            if (metal) {
              n.fromBufferAttribute(geo.attributes.normal, i).applyNormalMatrix(
                normal,
              );
              normals[3 * i] = n.x;
              normals[3 * i + 1] = n.y;
            }
          }
          for (let i = 0; i < (idx?.length ?? pos.count); i += 3) {
            const a = idx ? idx[i] : i,
              b = idx ? idx[i + 1] : i + 1,
              c = idx ? idx[i + 2] : i + 2;
            n.fromBufferAttribute(geo.attributes.normal, a).applyNormalMatrix(
              normal,
            );
            const shade =
              0.48 +
              0.16 * n.y +
              0.51 * Math.max(0, -0.48 * n.x + 0.78 * n.y + 0.4 * n.z);
            const color = metal
              ? base.getHex()
              : base
                  .clone()
                  .multiplyScalar(shade)
                  .add(obj.material.emissive)
                  .getHex();
            triangle(3 * a, 3 * b, 3 * c, color, glass);
          }
        });
      ctx.putImageData(image, 0, 0);
    },
  };
}
