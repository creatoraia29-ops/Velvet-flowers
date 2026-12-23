import * as THREE from 'three';

/**
 * Helper to apply a smooth botanical base-to-tip vertex color gradient
 * so every petal transitions organically from deeper heart tone to airy light tip.
 */
function applyVerticalGradient(
  geo: THREE.BufferGeometry,
  baseHex: string,
  midHex: string,
  tipHex: string,
): void {
  const uv = geo.attributes.uv;
  const colors = new Float32Array(uv.count * 3);
  const cBase = new THREE.Color(baseHex);
  const cMid = new THREE.Color(midHex);
  const cTip = new THREE.Color(tipHex);
  const tmp = new THREE.Color();

  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i); // 0 = base, 1 = tip
    // Subtle central vein brightness & soft outer margin lightness
    const edgeLight = Math.abs(u - 0.5) * 0.14;
    const t = Math.min(1, Math.max(0, v + edgeLight));

    if (t < 0.48) {
      tmp.lerpColors(cBase, cMid, t / 0.48);
    } else {
      tmp.lerpColors(cMid, cTip, (t - 0.48) / 0.52);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/**
 * Sculpted rose petal with concave cup, narrow tapered base,
 * graceful reflexed upper lip, and smooth base-to-tip vertex color gradient.
 */
export function createRosePetalGeometry(options: {
  cup?: number;
  curl?: number;
  width?: number;
  height?: number;
  baseColor: string;
  midColor: string;
  tipColor: string;
}): THREE.BufferGeometry {
  const cup = options.cup ?? 0.25;
  const curl = options.curl ?? 0.24;
  const w = options.width ?? 0.44;
  const h = options.height ?? 0.92;

  const segU = 14;
  const segV = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const widthProfile =
      Math.sin(Math.pow(v, 0.72) * Math.PI) * (0.34 + 0.66 * Math.sin(v * Math.PI * 0.84));
    const halfW = w * (0.11 + widthProfile);

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const s = (u - 0.5) * 2;

      const x = s * halfW;
      const cleft = v > 0.78 ? -0.022 * (1 - s * s) * ((v - 0.78) / 0.22) : 0;
      const y = v * h + cleft;

      const transverseCup = cup * (1 - s * s) * Math.sin(v * Math.PI);
      const tipReflex = -curl * Math.pow(Math.max(0, v - 0.5) / 0.5, 2.15) * (0.62 + 0.38 * s * s);
      const edgeRipple = 0.015 * Math.sin(s * Math.PI * 2.5) * Math.pow(v, 2);

      positions.push(x, y, transverseCup + tipReflex + edgeRipple);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  applyVerticalGradient(geo, options.baseColor, options.midColor, options.tipColor);
  return geo;
}

/**
 * Lush ruffled peony petal with soft multi-wave fluted upper rim and vertex gradient.
 */
export function createPeonyPetalGeometry(options: {
  baseColor: string;
  midColor: string;
  tipColor: string;
}): THREE.BufferGeometry {
  const segU = 16;
  const segV = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const halfW = 0.44 * (0.14 + Math.pow(Math.sin(v * Math.PI * 0.92), 0.72));
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const s = (u - 0.5) * 2;
      const x = s * halfW;
      const y = v * 0.78 + 0.032 * Math.sin(s * 7.2) * Math.pow(v, 2.3);
      const cup = 0.27 * (1 - s * s) * Math.sin(v * Math.PI);
      const ruffle = 0.052 * Math.sin(s * 8.8 + v * 1.8) * Math.pow(v, 2.0);
      positions.push(x, y, cup + ruffle);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  applyVerticalGradient(geo, options.baseColor, options.midColor, options.tipColor);
  return geo;
}

/**
 * Elongated sculpted tulip chalice petal with tapered base, deep cup, and inward-curved tip.
 */
export function createTulipPetalGeometry(options: {
  baseColor: string;
  midColor: string;
  tipColor: string;
}): THREE.BufferGeometry {
  const segU = 12;
  const segV = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const halfW = 0.29 * Math.sin(Math.pow(v, 0.76) * Math.PI) + 0.035 * (1 - v);
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const s = (u - 0.5) * 2;
      const x = s * halfW;
      const y = v * 0.92;
      const cup = 0.22 * (1 - s * s) * Math.sin(v * Math.PI);
      const chalice = 0.17 * Math.sin(v * Math.PI * 0.9);
      const inwardTip = -0.06 * Math.pow(v, 3);
      positions.push(x, y, cup + chalice + inwardTip);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  applyVerticalGradient(geo, options.baseColor, options.midColor, options.tipColor);
  return geo;
}

/**
 * Sculpted teardrop lavender bud via LatheGeometry (no primitive spheres).
 */
export function createLavenderBudGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.026, 0.025),
    new THREE.Vector2(0.044, 0.065),
    new THREE.Vector2(0.04, 0.115),
    new THREE.Vector2(0.022, 0.155),
    new THREE.Vector2(0.001, 0.18),
  ];
  const geo = new THREE.LatheGeometry(pts, 10);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Organic arched botanical leaf (sage-olive eucalyptus / rose / tulip foliage).
 */
export function createLeafGeometry(length = 0.72, width = 0.22): THREE.BufferGeometry {
  const segU = 8;
  const segV = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const halfW = width * Math.sin(Math.pow(v, 0.68) * Math.PI);
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const s = (u - 0.5) * 2;
      const x = s * halfW;
      const y = v * length;
      const arch = -0.18 * Math.pow(v, 2);
      const vFold = 0.032 * Math.abs(s) * Math.sin(v * Math.PI);
      positions.push(x, y, arch + vFold);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Graceful curved botanical stem via CatmullRomCurve3 + TubeGeometry.
 */
export function createCurvedStemGeometry(
  height = 1.65,
  bendX = 0.07,
  bendZ = -0.04,
  radius = 0.032,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -height, 0),
    new THREE.Vector3(bendX * 0.55, -height * 0.66, bendZ * 0.55),
    new THREE.Vector3(bendX, -height * 0.3, bendZ),
    new THREE.Vector3(0, 0, 0),
  ]);
  return new THREE.TubeGeometry(curve, 20, radius, 10, false);
}

/**
 * Sculpted curved ribbon tail for silk wrap bow (no primitive boxes).
 */
export function createSilkTailGeometry(side: -1 | 1): THREE.BufferGeometry {
  const segU = 6;
  const segV = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 (knot) -> 1 (end)
    const halfW = 0.042 + v * 0.012;
    const centerX = side * (0.04 + v * 0.16 + Math.sin(v * Math.PI) * 0.04);
    const centerY = -v * 0.58;
    const centerZ = 0.19 + Math.sin(v * Math.PI * 1.2) * 0.05;

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const s = (u - 0.5) * 2;
      positions.push(centerX + s * halfW, centerY, centerZ + Math.abs(s) * 0.006);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Folded translucent matte tracing paper sheet for layered florist cone wrapping.
 */
export function createWrapSheetGeometry(): THREE.BufferGeometry {
  const segU = 14;
  const segV = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const width = 0.22 + 0.8 * Math.pow(v, 0.84);
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const s = (u - 0.5) * 2;
      const x = s * width;
      const y = (v - 0.35) * 1.42;
      const wrapArc = -0.3 * (s * s) * (0.4 + 0.6 * v);
      const flare = 0.17 * Math.pow(v, 2.1);
      const pleat = 0.028 * Math.sin(s * 6.5) * v;
      positions.push(x, y, wrapArc + flare + pleat);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
