'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import {
  createCurvedStemGeometry,
  createLavenderBudGeometry,
  createLeafGeometry,
  createRosePetalGeometry,
} from './floralGeometry';

const GOLDEN_ANGLE = 2.399963229728653; // 137.5077°

function SculptedLavenderSprig({
  position,
  rotation,
  scale = 1,
  budGeo,
  leafGeo,
  stemGeo,
  stemMat,
  budMats,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  scale?: number;
  budGeo: THREE.BufferGeometry;
  leafGeo: THREE.BufferGeometry;
  stemGeo: THREE.BufferGeometry;
  stemMat: THREE.Material;
  budMats: THREE.Material[];
}) {
  const buds = useMemo(() => {
    const items: Array<{
      pos: [number, number, number];
      rot: [number, number, number];
      s: number;
      matIdx: number;
    }> = [];
    for (let i = 0; i < 30; i++) {
      const t = i / 29;
      const angle = i * GOLDEN_ANGLE;
      const radius = 0.048 * (1 - t * 0.55);
      const y = -0.1 + t * 0.92;
      items.push({
        pos: [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
        rot: [0.42, -angle, 0.16],
        s: 0.95 * (1 - t * 0.42),
        matIdx: i % budMats.length,
      });
    }
    return items;
  }, [budMats.length]);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={stemGeo} material={stemMat} position={[0, 0.55, 0]} />
      <mesh
        geometry={leafGeo}
        material={stemMat}
        position={[0, -0.42, 0]}
        rotation={[0.42, 0.3, 0.48]}
        scale={[0.32, 0.52, 0.32]}
      />
      <mesh
        geometry={leafGeo}
        material={stemMat}
        position={[0, -0.48, 0]}
        rotation={[-0.42, -0.3, -0.48]}
        scale={[0.32, 0.52, 0.32]}
      />
      {buds.map((b, idx) => (
        <mesh
          key={idx}
          geometry={budGeo}
          material={budMats[b.matIdx]}
          position={b.pos}
          rotation={b.rot}
          scale={b.s}
        />
      ))}
    </group>
  );
}

function HeroBotanicalComposition({ scrollRef }: { scrollRef: React.MutableRefObject<number> }) {
  const rootRef = useRef<THREE.Group>(null);
  const petalsGroupRef = useRef<THREE.Group>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);

  const assets = useMemo(() => {
    const innerGeo = createRosePetalGeometry({
      cup: 0.29,
      curl: 0.1,
      width: 0.34,
      height: 0.74,
      baseColor: '#725E9C',
      midColor: '#9A82C2',
      tipColor: '#D6C8EF',
    });
    const midGeo = createRosePetalGeometry({
      cup: 0.25,
      curl: 0.22,
      width: 0.42,
      height: 0.86,
      baseColor: '#8E7AB5',
      midColor: '#BEB0DE',
      tipColor: '#EFE9FA',
    });
    const outerGeo = createRosePetalGeometry({
      cup: 0.18,
      curl: 0.34,
      width: 0.48,
      height: 0.94,
      baseColor: '#AC9AD0',
      midColor: '#DED4F2',
      tipColor: '#FFFFFF',
    });
    const leafGeo = createLeafGeometry(0.76, 0.23);
    const sepalGeo = createLeafGeometry(0.42, 0.1);
    const mainStemGeo = createCurvedStemGeometry(1.62, 0.08, -0.04, 0.036);
    const sprigStemGeo = createCurvedStemGeometry(1.48, 0.05, -0.03, 0.015);
    const budGeo = createLavenderBudGeometry();

    const petalMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.62,
      metalness: 0,
      sheen: 0.78,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color('#FAF8FD'),
      thickness: 0.4,
      attenuationColor: new THREE.Color('#E6E0F8'),
      attenuationDistance: 1.2,
      side: THREE.DoubleSide,
    });

    const outerPetalMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.58,
      metalness: 0,
      sheen: 0.82,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color('#FFFFFF'),
      transmission: 0.08,
      thickness: 0.35,
      attenuationColor: new THREE.Color('#E6E0F8'),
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

    const budMats = ['#7C66A6', '#9F86C0', '#B69FD6', '#8E7AB5'].map(
      (hex) =>
        new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(hex),
          roughness: 0.6,
          metalness: 0,
          sheen: 0.75,
          sheenRoughness: 0.6,
          sheenColor: new THREE.Color('#E6E0F8'),
        }),
    );

    return {
      innerGeo,
      midGeo,
      outerGeo,
      leafGeo,
      sepalGeo,
      mainStemGeo,
      sprigStemGeo,
      budGeo,
      petalMat,
      outerPetalMat,
      stemMat,
      budMats,
    };
  }, []);

  // Properly dispose all GPU geometries & materials on unmount
  useEffect(() => {
    return () => {
      assets.innerGeo.dispose();
      assets.midGeo.dispose();
      assets.outerGeo.dispose();
      assets.leafGeo.dispose();
      assets.sepalGeo.dispose();
      assets.mainStemGeo.dispose();
      assets.sprigStemGeo.dispose();
      assets.budGeo.dispose();
      assets.petalMat.dispose();
      assets.outerPetalMat.dispose();
      assets.stemMat.dispose();
      assets.budMats.forEach((m) => m.dispose());
    };
  }, [assets]);

  // 30 phyllotaxis petals spiraling naturally outward
  const petals = useMemo(() => {
    const list: Array<{
      tier: 'inner' | 'mid' | 'outer';
      angle: number;
      radius: number;
      y: number;
      baseTilt: number;
      scale: number;
    }> = [];
    const total = 30;
    for (let i = 0; i < total; i++) {
      const t = i / (total - 1);
      list.push({
        tier: t < 0.32 ? 'inner' : t < 0.68 ? 'mid' : 'outer',
        angle: i * GOLDEN_ANGLE,
        radius: 0.032 + Math.pow(t, 0.82) * 0.21,
        y: 0.08 - t * 0.13,
        baseTilt: 0.14 + Math.pow(t, 0.92) * 0.86,
        scale: 0.48 + t * 0.52,
      });
    }
    return list;
  }, []);

  const morningColor = useMemo(() => new THREE.Color('#FFFDF9'), []);
  const lavenderColor = useMemo(() => new THREE.Color('#E3D8F8'), []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const scroll = scrollRef.current;

    if (rootRef.current) {
      // Calm breathing + subtle breeze sway + gentle cursor lerp (never clips frame)
      const breatheY = Math.sin(t * 1.05) * 0.045;
      const swayZ = Math.sin(t * 0.72) * 0.025;

      const targetX = THREE.MathUtils.lerp(0, 0.26, scroll) + state.pointer.x * 0.14;
      const targetY = THREE.MathUtils.lerp(0.18, 0.02, scroll) + breatheY + state.pointer.y * 0.09;
      const targetScale = THREE.MathUtils.lerp(0.92, 1.06, scroll);

      rootRef.current.position.x = THREE.MathUtils.lerp(rootRef.current.position.x, targetX, delta * 3);
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetY, delta * 3);
      rootRef.current.scale.setScalar(
        THREE.MathUtils.lerp(rootRef.current.scale.x, targetScale, delta * 3),
      );
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        t * 0.12 + scroll * 0.85 + state.pointer.x * 0.24,
        delta * 2.6,
      );
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        0.24 + scroll * 0.24 - state.pointer.y * 0.14,
        delta * 2.6,
      );
      rootRef.current.rotation.z = THREE.MathUtils.lerp(rootRef.current.rotation.z, swayZ, delta * 2.5);
    }

    if (petalsGroupRef.current) {
      const breathBloom = Math.sin(t * 0.9) * 0.015;
      petalsGroupRef.current.children.forEach((child, idx) => {
        const p = petals[idx];
        if (!p) return;
        const bloomDelta =
          scroll * (p.tier === 'inner' ? 0.07 : p.tier === 'mid' ? 0.14 : 0.22) + breathBloom;
        const mesh = child.children[0];
        if (mesh) {
          mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, p.baseTilt + bloomDelta, delta * 3.5);
        }
      });
    }

    if (keyLightRef.current) {
      keyLightRef.current.color.lerpColors(morningColor, lavenderColor, scroll);
    }
  });

  return (
    <>
      {/* 3-Point Luxury Studio Lighting */}
      <ambientLight intensity={0.6} color="#FAF8FD" />
      <directionalLight
        ref={keyLightRef}
        position={[4.5, 6.5, 5]}
        intensity={1.75}
        color="#FFFDF9"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={4}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-4.5, 2.5, 3.5]} intensity={0.8} color="#F3EFFB" />
      {/* Soft Lavender Rim Light from behind to separate petal edges from white backdrop */}
      <spotLight position={[0, 3.8, -5.5]} intensity={2.2} angle={0.62} penumbra={1} color="#B89EE0" />

      <group ref={rootRef} position={[0, 0.18, 0]} scale={0.92}>
        {/* Curved Botanical Stem */}
        <mesh geometry={assets.mainStemGeo} material={assets.stemMat} position={[0, -0.08, 0]} castShadow />

        {/* Eucalyptus / Rose Foliage */}
        <mesh
          geometry={assets.leafGeo}
          material={assets.stemMat}
          position={[0.05, -0.74, -0.02]}
          rotation={[0.52, 0.35, -0.92]}
          castShadow
        />
        <mesh
          geometry={assets.leafGeo}
          material={assets.stemMat}
          position={[-0.04, -1.0, 0.04]}
          rotation={[0.45, -0.45, 0.96]}
          scale={0.85}
          castShadow
        />

        {/* Calyx & 5 Sepals */}
        <mesh material={assets.stemMat} position={[0, -0.1, 0]}>
          <cylinderGeometry args={[0.12, 0.042, 0.18, 16]} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return (
            <group key={i} rotation={[0, a, 0]}>
              <mesh
                geometry={assets.sepalGeo}
                material={assets.stemMat}
                position={[0, -0.12, 0.1]}
                rotation={[1.38, 0, 0]}
              />
            </group>
          );
        })}

        {/* 30 Phyllotaxis Velvet Rose Petals */}
        <group ref={petalsGroupRef} position={[0, -0.04, 0]}>
          {petals.map((p, idx) => (
            <group key={idx} rotation={[0, p.angle, 0]}>
              <mesh
                geometry={
                  p.tier === 'inner'
                    ? assets.innerGeo
                    : p.tier === 'mid'
                      ? assets.midGeo
                      : assets.outerGeo
                }
                material={p.tier === 'outer' ? assets.outerPetalMat : assets.petalMat}
                position={[0, p.y, p.radius]}
                rotation={[p.baseTilt, 0, 0]}
                scale={p.scale}
                castShadow
                receiveShadow
              />
            </group>
          ))}
        </group>

        {/* 4 Graceful French Lavender Sprigs */}
        <SculptedLavenderSprig
          position={[-0.68, -0.42, -0.28]}
          rotation={[0.1, 0.24, 0.32]}
          scale={0.92}
          budGeo={assets.budGeo}
          leafGeo={assets.leafGeo}
          stemGeo={assets.sprigStemGeo}
          stemMat={assets.stemMat}
          budMats={assets.budMats}
        />
        <SculptedLavenderSprig
          position={[0.7, -0.4, -0.24]}
          rotation={[-0.1, -0.26, -0.34]}
          scale={0.88}
          budGeo={assets.budGeo}
          leafGeo={assets.leafGeo}
          stemGeo={assets.sprigStemGeo}
          stemMat={assets.stemMat}
          budMats={assets.budMats}
        />
        <SculptedLavenderSprig
          position={[-0.4, -0.52, 0.44]}
          rotation={[-0.2, 0.42, 0.2]}
          scale={0.76}
          budGeo={assets.budGeo}
          leafGeo={assets.leafGeo}
          stemGeo={assets.sprigStemGeo}
          stemMat={assets.stemMat}
          budMats={assets.budMats}
        />
        <SculptedLavenderSprig
          position={[0.44, -0.5, 0.4]}
          rotation={[0.18, -0.36, -0.22]}
          scale={0.78}
          budGeo={assets.budGeo}
          leafGeo={assets.leafGeo}
          stemGeo={assets.sprigStemGeo}
          stemMat={assets.stemMat}
          budMats={assets.budMats}
        />
      </group>

      <ContactShadows position={[0, -1.62, 0]} opacity={0.2} scale={7} blur={2.6} far={3.8} color="#5E548E" />

      <Environment resolution={256}>
        <Lightformer form="ring" intensity={2.0} position={[0, 6, 2]} scale={8} color="#FFFFFF" />
        <Lightformer form="circle" intensity={1.7} position={[-5, 2, 4]} scale={5} color="#ECE6F9" />
        <Lightformer form="rect" intensity={1.3} position={[5, -1, 3]} scale={[6, 3, 1]} color="#FAF8FD" />
      </Environment>
    </>
  );
}

export function HeroFlowerScene() {
  const scrollRef = useRef(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const onScroll = () => {
      const progress = Math.min(1, Math.max(0, window.scrollY / 680));
      scrollRef.current = progress;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!mounted) {
    return <div className="w-full h-full rounded-3xl bg-velvet-milk animate-pulse" />;
  }

  return (
    <WebGLErrorBoundary>
      <Suspense fallback={<div className="w-full h-full rounded-3xl bg-velvet-milk animate-pulse" />}>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, 0.32, 5.2], fov: 34 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          className="w-full h-full"
        >
          <HeroBotanicalComposition scrollRef={scrollRef} />
        </Canvas>
      </Suspense>
    </WebGLErrorBoundary>
  );
}
