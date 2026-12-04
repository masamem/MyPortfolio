import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, MeshDistortMaterial, Environment, Lightformer, Edges } from '@react-three/drei';
import * as THREE from 'three';
import { loadPortfolio, pickShowcase, thumbUrl } from './portfolioData.js';

const LIME = '#ccf52b';

function scrollProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? window.scrollY / max : 0;
}

function Core() {
  const group = useRef();
  const shell = useRef();
  const ring = useRef();
  const { viewport } = useThree();
  const mobile = viewport.width < 7;

  useFrame((state, dt) => {
    const p = scrollProgress();
    const t = state.clock.elapsedTime;
    const g = group.current;
    // Hero: object sits right of the copy. Then drifts across the page as you scroll.
    const side = document.documentElement.dir === 'rtl' ? -1 : 1;
    const baseX = mobile ? 0 : side * viewport.width * 0.22;
    const targetX = baseX + Math.sin(p * Math.PI * 2) * (mobile ? 0.4 : viewport.width * 0.08) - side * p * (mobile ? 0 : viewport.width * 0.44);
    const targetY = (mobile ? 0.9 : 0) - Math.sin(p * Math.PI) * 0.4;
    g.position.x = THREE.MathUtils.damp(g.position.x, targetX, 3, dt);
    g.position.y = THREE.MathUtils.damp(g.position.y, targetY, 3, dt);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, p * Math.PI * 3 + state.pointer.x * 0.5, 3, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -state.pointer.y * 0.35 + p * 1.2, 3, dt);
    const s = (mobile ? 0.72 : 1) * (1 - p * 0.25);
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, s, 3, dt));
    shell.current.rotation.y = t * 0.15;
    shell.current.rotation.z = t * 0.08;
    ring.current.rotation.x = Math.PI / 2.4 + Math.sin(t * 0.5) * 0.15;
    ring.current.rotation.z = t * 0.4;
  });

  return (
    <group ref={group}>
      <Float speed={1.6} rotationIntensity={0.5} floatIntensity={0.9}>
        <mesh>
          <icosahedronGeometry args={[1.25, 64]} />
          <MeshDistortMaterial color="#121418" metalness={0.95} roughness={0.12} distort={0.38} speed={1.8} envMapIntensity={1.6} />
        </mesh>
        <mesh ref={shell}>
          <icosahedronGeometry args={[1.85, 1]} />
          <meshBasicMaterial color={LIME} wireframe transparent opacity={0.22} />
        </mesh>
        <mesh ref={ring}>
          <torusGeometry args={[2.35, 0.012, 16, 200]} />
          <meshBasicMaterial color={LIME} toneMapped={false} />
        </mesh>
      </Float>
      <Frames />
    </group>
  );
}

// Glass panels orbiting the core, each carrying a selected design from Drive.
const PANEL_W = 1.5;
const PANEL_H = 0.94;

function useShowcaseTextures() {
  const [textures, setTextures] = useState([]);
  useEffect(() => {
    let alive = true;
    const loader = new THREE.TextureLoader();
    loadPortfolio()
      .then((d) => pickShowcase(d, 7))
      .then((picks) =>
        Promise.all(
          picks.map(
            (p) =>
              new Promise((resolve) =>
                loader.load(thumbUrl(p.url, 720), (tex) => {
                  tex.colorSpace = THREE.SRGBColorSpace;
                  tex.anisotropy = 4;
                  // Cover-fit the design inside the panel.
                  const img = tex.image;
                  const imgAspect = img.width / img.height;
                  const panelAspect = PANEL_W / PANEL_H;
                  if (imgAspect > panelAspect) {
                    tex.repeat.set(panelAspect / imgAspect, 1);
                    tex.offset.set((1 - tex.repeat.x) / 2, 0);
                  } else {
                    tex.repeat.set(1, imgAspect / panelAspect);
                    tex.offset.set(0, (1 - tex.repeat.y) / 2);
                  }
                  resolve(tex);
                }, undefined, () => resolve(null))
              )
          )
        )
      )
      .then((list) => alive && setTextures(list.filter(Boolean)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return textures;
}

function GlassPanel({ texture, accent }) {
  const img = useRef();
  return (
    <group>
      {/* the design, floating inside the glass */}
      {texture && (
        <mesh ref={img} renderOrder={1}>
          <planeGeometry args={[PANEL_W * 0.94, PANEL_H * 0.92]} />
          <meshBasicMaterial map={texture} transparent opacity={0.9} side={THREE.FrontSide} toneMapped={false} depthWrite={false} />
        </mesh>
      )}
      {/* glass slab: glossy, see-through, catches the studio lights */}
      <mesh renderOrder={2}>
        <boxGeometry args={[PANEL_W, PANEL_H, 0.08]} />
        <meshPhysicalMaterial
          color="#dfe6ee"
          roughness={0.04}
          metalness={0.1}
          clearcoat={1}
          clearcoatRoughness={0.02}
          reflectivity={0.9}
          transparent
          opacity={texture ? 0.16 : 0.32}
          depthWrite={false}
          envMapIntensity={2.2}
        />
        <Edges color={accent ? LIME : '#8a8f96'} />
      </mesh>
    </group>
  );
}

function Frames() {
  const ref = useRef();
  const textures = useShowcaseTextures();
  const frames = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2;
        return { a, y: Math.sin(i * 1.7) * 0.9, r: 3.0 + (i % 2) * 0.3, s: 0.68 + (i % 3) * 0.1 };
      }),
    []
  );
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    ref.current.rotation.y = t * 0.1 + scrollProgress() * Math.PI;
    ref.current.children.forEach((m, i) => {
      m.position.y = frames[i].y + Math.sin(t * 0.8 + i) * 0.15;
      // keep each panel facing outward with a gentle sway
      m.rotation.z = Math.sin(t * 0.6 + i) * 0.05;
    });
  });
  return (
    <group ref={ref} rotation={[0.25, 0, -0.12]}>
      {frames.map((f, i) => (
        <group key={i} position={[Math.cos(f.a) * f.r, f.y, Math.sin(f.a) * f.r]} rotation={[0, -f.a + Math.PI / 2, 0]} scale={f.s}>
          <GlassPanel texture={textures[i % Math.max(textures.length, 1)] || null} accent={i % 3 === 0} />
        </group>
      ))}
    </group>
  );
}

function Particles({ count = 1400 }) {
  const ref = useRef();
  const positions = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 6 + Math.random() * 14;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      p[i * 3] = r * Math.sin(ph) * Math.cos(th);
      p[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
      p[i * 3 + 2] = r * Math.cos(ph) - 4;
    }
    return p;
  }, [count]);
  useFrame((state) => {
    ref.current.rotation.y = state.clock.elapsedTime * 0.02 + scrollProgress() * 0.8;
    ref.current.rotation.x = state.pointer.y * 0.05;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.035} color={LIME} transparent opacity={0.55} sizeAttenuation depthWrite={false} />
    </points>
  );
}

function CameraRig() {
  useFrame((state, dt) => {
    const cam = state.camera;
    cam.position.x = THREE.MathUtils.damp(cam.position.x, state.pointer.x * 0.4, 2, dt);
    cam.position.y = THREE.MathUtils.damp(cam.position.y, state.pointer.y * 0.3, 2, dt);
    cam.lookAt(0, 0, 0);
  });
  return null;
}

export default function Scene() {
  return (
    <div className="scene" aria-hidden="true">
      <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0, 8], fov: 42 }} gl={{ antialias: true, alpha: true }}>
        <fog attach="fog" args={['#07080a', 9, 22]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[4, 5, 3]} intensity={1.4} />
        <pointLight position={[-4, -2, 2]} color={LIME} intensity={30} />
        <Core />
        <Particles />
        <CameraRig />
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={3} position={[0, 4, -6]} scale={[10, 2, 1]} />
          <Lightformer form="rect" intensity={2} color={LIME} position={[-6, 0, 2]} rotation-y={Math.PI / 2} scale={[6, 1.2, 1]} />
          <Lightformer form="rect" intensity={1.5} position={[6, -1, 2]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} />
          <Lightformer form="ring" intensity={2} position={[0, 0, 6]} scale={3} />
        </Environment>
      </Canvas>
    </div>
  );
}
