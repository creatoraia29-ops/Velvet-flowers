'use client';

import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { CustomBouquetConfig } from '@/lib/types';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import {
  createCurvedStemGeometry,
  createLavenderBudGeometry,
  createLeafGeometry,
  createPeonyPetalGeometry,
  createRosePetalGeometry,
  createSilkTailGeometry,
  createTulipPetalGeometry,
  createWrapSheetGeometry,
} from './floralGeometry';

const GOLDEN_ANGLE = 2.399963229728653;

type FlowerType = 'rose' | 'tulip' | 'peony' | 'lavender';

const PALETTES: Record<
  CustomBouquetConfig['palette'],
  { base: string; mid: string; tip: string; sheen: string; attenuation: string }
> = {
  lavender: {
    base: '#7560A3',
    mid: '#A48EC9',
    tip: '#EFE9FA',
    sheen: '#FAF8FD',
    attenuation: '#E6E0F8',
  },
  milk: {
    base: '#DCD3EA',
    mid: '#F2EEF9',
    tip: '#FFFFFF',
    sheen: '#FFFFFF',
    attenuation: '#FAF8FD',
  },
  powder: {
    base: '#C485A2',
    mid: '#E7BED0',
    tip: '#FDF2F7',
    sheen: '#FFF7FA',
    attenuation: '#F7E3EC',
  },
};

function BouquetAssembly({ config }: { config: CustomBouquetConfig }) {
  const groupRef = useRef<THREE.Group>(null);
  const pal = PALETTES[config.palette];

  const assets = useMemo(() => {
    const roseInner = createRosePetalGeometry({
      cup: 0.28,
      curl: 0.1,
      width: 0.34,
      height: 0.74,
      baseColor: pal.base,
      midColor: pal.mid,
      tipColor: pal.tip,
    });
    const roseOuter = createRosePetalGeometry({
      cup: 0.2,
      curl: 0.3,
      width: 0.44,
      height: 0.88,
      baseColor: pal.mid,
      midColor: pal.tip,
      tipColor: '#FFFFFF',
    });
    const peonyPetal = createPeonyPetalGeometry({
      baseColor: pal.base,
      midColor: pal.mid,
      tipColor: pal.tip,
    });
    const tulipPetal = createTulipPetalGeometry({
      baseColor: pal.base,
      midColor: pal.mid,
      tipColor: pal.tip,
    });
    const lavenderBud = createLavenderBudGeometry();
    const leaf = createLeafGeometry(0.68, 0.21);
    const sepal = createLeafGeometry(0.32, 0.08);
    const stem = createCurvedStemGeometry(1.18, 0.04, -0.02, 0.022);
    const wrapSheet = createWrapSheetGeometry();
    const silkTailL = createSilkTailGeometry(-1);
    const silkTailR = createSilkTailGeometry(1);

    const petalMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.62,
      metalness: 0,
      sheen: 0.78,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(pal.sheen),
      thickness: 0.38,
      attenuationColor: new THREE.Color(pal.attenuation),
      side: THREE.DoubleSide,
    });

    const stemMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#7A8B7B'),
      roughness: 0.68,
      metalness: 0,
      sheen: 0.3,
      sheenColor: new THREE.Color('#C4D1C5'),
      side: THREE.DoubleSide,
    });

    const gypsoMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FFFFFF'),
      roughness: 0.5,
      metalness: 0,
      sheen: 0.85,
      sheenColor: new THREE.Color('#FAF8FD'),
    });

    const lavMats = [pal.base, pal.mid, pal.tip].map(
      (hex) =>
        new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(hex),
          roughness: 0.6,
          metalness: 0,
          sheen: 0.75,
          sheenRoughness: 0.6,
          sheenColor: new THREE.Color(pal.sheen),
        }),
    );

    const paperMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FAF8FD'),
      roughness: 0.68,
      metalness: 0,
      transmission: 0.16,
      transparent: true,
      opacity: 0.9,
      sheen: 0.4,
      side: THREE.DoubleSide,
    });

    const silkMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#5E548E'),
      roughness: 0.28,
      metalness: 0,
      sheen: 0.95,
      sheenRoughness: 0.35,
      sheenColor: new THREE.Color('#E6E0F8'),
      side: THREE.DoubleSide,
    });

    const silkLightMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#8E7AB5'),
      roughness: 0.3,
      metalness: 0,
      sheen: 0.95,
      sheenRoughness: 0.35,
      sheenColor: new THREE.Color('#FAF8FD'),
      side: THREE.DoubleSide,
    });

    return {
      roseInner,
      roseOuter,
      peonyPetal,
      tulipPetal,
      lavenderBud,
      leaf,
      sepal,
      stem,
      wrapSheet,
      silkTailL,
      silkTailR,
      petalMat,
      stemMat,
      gypsoMat,
      lavMats,
      paperMat,
      silkMat,
      silkLightMat,
    };
  }, [pal.attenuation, pal.base, pal.mid, pal.sheen, pal.tip]);

  useEffect(() => {
    return () => {
      assets.roseInner.dispose();
      assets.roseOuter.dispose();
      assets.peonyPetal.dispose();
      assets.tulipPetal.dispose();
      assets.lavenderBud.dispose();
      assets.leaf.dispose();
      assets.sepal.dispose();
      assets.stem.dispose();
      assets.wrapSheet.dispose();
      assets.silkTailL.dispose();
      assets.silkTailR.dispose();
      assets.petalMat.dispose();
      assets.stemMat.dispose();
      assets.gypsoMat.dispose();
      assets.lavMats.forEach((m) => m.dispose());
      assets.paperMat.dispose();
      assets.silkMat.dispose();
      assets.silkLightMat.dispose();
    };
  }, [assets]);

  // Build mixed list of stems arranged harmoniously in a phyllotaxis dome
  // (focal blooms like peony/rose near center, tulips mid, airy lavender framing outer ring)
  const placedStems = useMemo(() => {
    const queue: FlowerType[] = [];
    const { peony, rose, tulip, lavender } = config.stems;
    // Cap visual 3D render count to 24 stems for locked 60 FPS while preserving exact proportions
    const pushCapped = (type: FlowerType, count: number, maxVisual: number) => {
      const n = Math.min(count, maxVisual);
      for (let i = 0; i < n; i++) queue.push(type);
    };
    pushCapped('peony', peony, 7);
    pushCapped('rose', rose, 8);
    pushCapped('tulip', tulip, 7);
    pushCapped('lavender', lavender, 10);

    const total = queue.length;
    return queue.map((type, idx) => {
      if (total === 1) {
        return {
          type,
          pos: [0, 0.56, 0] as [number, number, number],
          rot: [0, 0, 0] as [number, number, number],
          scale: 1.08,
        };
      }
      const t = idx / Math.max(1, total - 1);
      const angle = idx * GOLDEN_ANGLE;
      const radius = idx === 0 ? 0.02 : 0.16 + Math.sqrt(t) * 0.42;
      const domeY = 0.58 - radius * 0.34 + (type === 'lavender' ? 0.08 : 0);
      const tilt = radius * 0.72;
      return {
        type,
        pos: [Math.cos(angle) * radius, domeY, Math.sin(angle) * radius] as [number, number, number],
        rot: [Math.sin(angle) * tilt, angle * 0.5, -Math.cos(angle) * tilt] as [number, number, number],
        scale: type === 'lavender' ? 0.9 : 0.88 + (1 - t) * 0.16,
      };
    });
  }, [config.stems]);

  const hasEucalyptus = config.extras.includes('eucalyptus');
  const hasGypsophila = config.extras.includes('gypsophila');

  const rosePetals = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => {
        const t = i / 23;
        return {
          angle: i * GOLDEN_ANGLE,
          r: 0.02 + t * 0.105,
          y: 0.03 - t * 0.06,
          tilt: 0.14 + Math.pow(t, 0.9) * 0.86,
          scale: 0.22 + t * 0.24,
          inner: t < 0.42,
        };
      }),
    [],
  );

  const peonyPetals = useMemo(
    () =>
      Array.from({ length: 32 }, (_, i) => {
        const t = i / 31;
        return {
          angle: i * GOLDEN_ANGLE,
          r: 0.022 + t * 0.12,
          y: 0.03 - t * 0.07,
          tilt: 0.16 + Math.pow(t, 0.85) * 0.85,
          scale: 0.22 + t * 0.25,
        };
      }),
    [],
  );

  const lavenderBuds = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const t = i / 21;
        const a = i * GOLDEN_ANGLE;
        const r = 0.044 * (1 - t * 0.52);
        return {
          pos: [Math.cos(a) * r, -0.14 + t * 0.72, Math.sin(a) * r] as [number, number, number],
          rot: [0.42, -a, 0.18] as [number, number, number],
          s: 0.86 * (1 - t * 0.4),
          matIdx: i % 3,
        };
      }),
    [],
  );

  const gypsoClusters = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        const a = i * GOLDEN_ANGLE + 0.5;
        const r = 0.25 + (i % 4) * 0.11;
        const y = 0.42 + (i % 3) * 0.12;
        return [Math.cos(a) * r, y, Math.sin(a) * r] as [number, number, number];
      }),
    [],
  );

  useFrame((state) => {
    if (groupRef.current) {
      const t = state.clock.elapsedTime;
      groupRef.current.position.y = -0.14 + Math.sin(t * 1.05) * 0.032;
      groupRef.current.rotation.z = Math.sin(t * 0.7) * 0.02;
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.14, 0]}>
      {/* Mixed Stems */}
      {placedStems.map((s, sIdx) => (
        <group key={`${s.type}-${sIdx}`} position={s.pos} rotation={s.rot} scale={s.scale}>
          <mesh
            geometry={assets.stem}
            material={assets.stemMat}
            scale={s.type === 'lavender' ? [0.55, 1, 0.55] : 1}
          />

          {s.type === 'rose' && (
            <>
              {[0, 1, 2, 3, 4].map((i) => (
                <group key={i} rotation={[0, (i / 5) * Math.PI * 2, 0]}>
                  <mesh geometry={assets.sepal} material={assets.stemMat} position={[0, -0.05, 0.05]} rotation={[1.3, 0, 0]} />
                </group>
              ))}
              {rosePetals.map((p, idx) => (
                <group key={idx} rotation={[0, p.angle, 0]}>
                  <mesh
                    geometry={p.inner ? assets.roseInner : assets.roseOuter}
                    material={assets.petalMat}
                    position={[0, p.y, p.r]}
                    rotation={[p.tilt, 0, 0]}
                    scale={p.scale}
                    castShadow
                  />
                </group>
              ))}
            </>
          )}

          {s.type === 'peony' &&
            peonyPetals.map((p, idx) => (
              <group key={idx} rotation={[0, p.angle, 0]}>
                <mesh
                  geometry={assets.peonyPetal}
                  material={assets.petalMat}
                  position={[0, p.y, p.r]}
                  rotation={[p.tilt, 0, 0]}
                  scale={p.scale}
                  castShadow
                />
              </group>
            ))}

          {s.type === 'tulip' && (
            <>
              <mesh
                geometry={assets.leaf}
                material={assets.stemMat}
                position={[0.04, -0.62, 0]}
                rotation={[0.24, 0.3, -0.34]}
                scale={[0.5, 1.15, 0.5]}
              />
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const isOuter = i >= 3;
                const a = ((i % 3) / 3) * Math.PI * 2 + (isOuter ? Math.PI / 3 : 0);
                return (
                  <group key={i} rotation={[0, a, 0]}>
                    <mesh
                      geometry={assets.tulipPetal}
                      material={assets.petalMat}
                      position={[0, -0.02, isOuter ? 0.075 : 0.045]}
                      rotation={[isOuter ? 0.18 : 0.07, 0, 0]}
                      scale={0.44}
                      castShadow
                    />
                  </group>
                );
              })}
            </>
          )}

          {s.type === 'lavender' &&
            lavenderBuds.map((b, idx) => (
              <mesh
                key={idx}
                geometry={assets.lavenderBud}
                material={assets.lavMats[b.matIdx]}
                position={b.pos}
                rotation={b.rot}
                scale={b.s}
              />
            ))}
        </group>
      ))}

      {/* Optional Add-on 1: Lush Eucalyptus Foliage */}
      {(hasEucalyptus || placedStems.length > 0) &&
        Array.from({ length: hasEucalyptus ? 9 : 4 }).map((_, i, arr) => {
          const a = (i / arr.length) * Math.PI * 2 + 0.35;
          return (
            <group key={i} rotation={[0, a, 0]}>
              <mesh
                geometry={assets.leaf}
                material={assets.stemMat}
                position={[0, hasEucalyptus ? 0.28 : 0.16, hasEucalyptus ? 0.48 : 0.42]}
                rotation={[hasEucalyptus ? 0.65 : 0.78, 0, 0]}
                scale={hasEucalyptus ? 1.02 : 0.72}
              />
            </group>
          );
        })}

      {/* Optional Add-on 2: Airy White Gypsophila Sprigs */}
      {hasGypsophila &&
        gypsoClusters.map((pos, idx) => (
          <group key={idx} position={pos}>
            <mesh material={assets.gypsoMat} scale={0.036}>
              <dodecahedronGeometry args={[1, 0]} />
            </mesh>
            <mesh material={assets.gypsoMat} position={[0.045, 0.035, 0.02]} scale={0.026}>
              <dodecahedronGeometry args={[1, 0]} />
            </mesh>
            <mesh material={assets.gypsoMat} position={[-0.04, 0.025, -0.03]} scale={0.024}>
              <dodecahedronGeometry args={[1, 0]} />
            </mesh>
          </group>
        ))}

      {/* Florist Wrapping */}
      {config.wrap === 'tracing' ? (
        <group position={[0, -0.16, 0]}>
          {[0, 1, 2, 3, 4].map((i) => (
            <group key={i} rotation={[0, (i / 5) * Math.PI * 2, 0]}>
              <mesh geometry={assets.wrapSheet} material={assets.paperMat} position={[0, 0.04, 0.27]} rotation={[-0.22, 0, 0]} />
            </group>
          ))}
          <mesh material={assets.silkMat} position={[0, -0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.3, 0.04, 12, 32]} />
          </mesh>
        </group>
      ) : (
        <group position={[0, -0.42, 0]}>
          <mesh material={assets.silkMat}>
            <cylinderGeometry args={[0.23, 0.22, 0.24, 28]} />
          </mesh>
          <mesh material={assets.silkLightMat} position={[-0.21, 0.03, 0.18]} rotation={[0.2, 0.55, 0.35]} scale={[0.24, 0.14, 0.08]}>
            <torusGeometry args={[0.7, 0.28, 12, 24]} />
          </mesh>
          <mesh material={assets.silkLightMat} position={[0.21, 0.03, 0.18]} rotation={[0.2, -0.55, -0.35]} scale={[0.24, 0.14, 0.08]}>
            <torusGeometry args={[0.7, 0.28, 12, 24]} />
          </mesh>
          <mesh geometry={assets.silkTailL} material={assets.silkMat} />
          <mesh geometry={assets.silkTailR} material={assets.silkLightMat} />
        </group>
      )}
    </group>
  );
}

export function BouquetBuilder3D({ config }: { config: CustomBouquetConfig }) {
  return (
    <WebGLErrorBoundary>
      <Suspense fallback={<div className="w-full h-full rounded-3xl bg-velvet-milk animate-pulse" />}>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, 0.92, 4.2], fov: 34 }}
          gl={{ antialias: true, alpha: true }}
          className="w-full h-full"
        >
          <ambientLight intensity={0.62} color="#FAF8FD" />
          <directionalLight position={[4.5, 6.5, 5]} intensity={1.75} color="#FFFDF9" castShadow shadow-radius={4} />
          <directionalLight position={[-4.5, 2.5, 3]} intensity={0.8} color="#F3EFFB" />
          <spotLight position={[0, 3.6, -5]} intensity={2.0} angle={0.6} penumbra={1} color="#B89EE0" />

          <BouquetAssembly config={config} />
          <ContactShadows position={[0, -1.25, 0]} opacity={0.2} scale={6} blur={2.5} far={3.5} color="#5E548E" />
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            autoRotate
            autoRotateSpeed={0.85}
            minPolarAngle={Math.PI / 3.2}
            maxPolarAngle={Math.PI / 1.9}
          />
          <Environment resolution={256}>
            <Lightformer form="ring" intensity={2.0} position={[0, 6, 2]} scale={8} color="#FFFFFF" />
            <Lightformer form="circle" intensity={1.7} position={[-4, 2, 4]} scale={5} color="#ECE6F9" />
            <Lightformer form="rect" intensity={1.2} position={[5, -1, 3]} scale={[6, 3, 1]} color="#FAF8FD" />
          </Environment>
        </Canvas>
      </Suspense>
    </WebGLErrorBoundary>
  );
}
