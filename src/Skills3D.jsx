import { useRef, useMemo } from 'react';
import { Canvas, useFrame, useThree, extend } from '@react-three/fiber';
import { Float, Html, Sphere, Torus, Box, Cylinder, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three-stdlib';

extend({ RoundedBoxGeometry });


const LIME = '#ccf52b';

const TOOLS = [
  { name: 'Photoshop', icon: '🎨', color: '#31A8FF', geometry: 'box', args: [0.6, 0.8, 0.12] },
  { name: 'Illustrator', icon: '✒️', color: '#FF9A00', geometry: 'sphere', args: [0.4, 32, 32] },
  { name: 'After Effects', icon: '▶️', color: '#9999FF', geometry: 'roundedBox', args: [0.7, 0.7, 0.12, 0.1, 4] },
  { name: 'Premiere Pro', icon: '🎬', color: '#9999FF', geometry: 'box', args: [0.55, 0.85, 0.12] },
  { name: 'Figma', icon: '🔧', color: '#F24E1E', geometry: 'sphere', args: [0.4, 32, 32] },
  { name: 'Blender', icon: '🟠', color: '#F5792A', geometry: 'torus', args: [0.45, 0.12, 16, 32] },
  { name: 'AI Tools', icon: '🤖', color: '#10A37F', geometry: 'cylinder', args: [0.35, 0.35, 0.6, 8] },
  { name: 'Cinema 4D', icon: '🎞️', color: '#00D4AA', geometry: 'roundedBox', args: [0.7, 0.5, 0.12, 0.1, 4] },
  { name: 'DaVinci Resolve', icon: '🎥', color: '#00A6E4', geometry: 'box', args: [0.6, 0.6, 0.12] },
  { name: 'Unity', icon: '🎮', color: '#000000', geometry: 'sphere', args: [0.4, 32, 32] },
];

function ToolOrbit({ tool, index, total, radius, speed, tilt }) {
  const group = useRef();
  const meshRef = useRef();
  const { viewport } = useThree();
  const mobile = viewport.width < 768;

  const angle = (index / total) * Math.PI * 2;
  const orbitTilt = tilt || Math.sin(index * 1.3) * 0.4;

  const initialPos = {
    x: Math.cos(angle) * radius,
    y: Math.sin(index * 1.7) * (mobile ? 0.4 : 0.7) + Math.sin(angle) * radius * 0.15,
    z: Math.sin(angle) * radius,
  };

  const GeometryComponent = {
    box: 'box',
    sphere: 'sphere',
    torus: 'torus',
    cylinder: 'cylinder',
    roundedBox: 'roundedBox',
  }[tool.geometry];

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      const baseAngle = angle + t * speed;
      group.current.position.x = Math.cos(baseAngle) * radius;
      group.current.position.z = Math.sin(baseAngle) * radius;
      group.current.rotation.y = baseAngle + Math.PI / 2;
      group.current.rotation.x = orbitTilt;
      meshRef.current.rotation.y += dt * 0.3;
      meshRef.current.rotation.x += dt * 0.2;
    }
  });

  const isDark = tool.color === '#000000';

  return (
    <group ref={group} position={[initialPos.x, initialPos.y, initialPos.z]} rotation={[orbitTilt, angle + Math.PI / 2, 0]}>
      <Float speed={1.5 + index * 0.05} rotationIntensity={0.4} floatIntensity={0.3}>
        <mesh ref={meshRef} castShadow receiveShadow>
          {GeometryComponent === 'box' && <boxGeometry args={tool.args} />}
          {GeometryComponent === 'sphere' && <sphereGeometry args={tool.args} />}
          {GeometryComponent === 'torus' && <torusGeometry args={tool.args} />}
          {GeometryComponent === 'cylinder' && <cylinderGeometry args={tool.args} />}
          {GeometryComponent === 'roundedBox' && <roundedBoxGeometry args={tool.args} />}
          <meshStandardMaterial
            color={tool.color}
            metalness={isDark ? 0.8 : 0.4}
            roughness={isDark ? 0.2 : 0.35}
            emissive={tool.color}
            emissiveIntensity={0.15}
          />
        </mesh>
        <Html
          transform
          fullscreen
          distanceFactor={10}
          zIndexRange={[100, 200]}
          className="tool-label"
          style={{
            opacity: 0,
            transition: 'opacity 0.3s',
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          <div
            className="tool-label-inner"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 12px',
              background: 'rgba(7, 8, 10, 0.95)',
              border: '1px solid rgba(255,255,255,0.09)',
              borderRadius: '999px',
              backdropFilter: 'blur(14px)',
              color: '#f2f3ef',
              fontSize: '0.8rem',
              fontWeight: 500,
              fontFamily: "'Space Grotesk', 'IBM Plex Sans Arabic', system-ui, sans-serif",
            }}
          >
            <span style={{ fontSize: '1rem' }}>{tool.icon}</span>
            <span>{tool.name}</span>
          </div>
        </Html>
      </Float>
    </group>
  );
}

function ParticleField({ count = 800 }) {
  const ref = useRef();
  const positions = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 3 + Math.random() * 6;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      p[i * 3] = r * Math.sin(ph) * Math.cos(th);
      p[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) - 1;
      p[i * 3 + 2] = r * Math.cos(ph);
    }
    return p;
  }, [count]);

  useFrame((state) => {
    ref.current.rotation.y = state.clock.elapsedTime * 0.015;
    ref.current.rotation.x = state.pointer.y * 0.03;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.025}
        color={LIME}
        transparent
        opacity={0.5}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

function CoreGlow() {
  const ref = useRef();
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ref.current) {
      ref.current.rotation.y = t * 0.05;
      ref.current.scale.setScalar(1 + Math.sin(t * 0.7) * 0.08);
    }
  });

  return (
    <mesh ref={ref} position={[0, -0.5, 0]}>
      <sphereGeometry args={[1.2, 64, 64]} />
      <meshBasicMaterial
        color={LIME}
        transparent
        opacity={0.06}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}

export default function Skills3D() {
  const radius = 4.2;
  const speed = 0.08;

  return (
    <div className="skills-3d-scene" aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.5, 10], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
        style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x07080a, 0);
        }}
      >
        <fog attach="fog" args={['#07080a', 14, 35]} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 8, 4]} intensity={1.5} />
        <directionalLight position={[-5, -3, -2]} intensity={0.8} />
        <pointLight position={[0, 3, 3]} color={LIME} intensity={60} />
        <CoreGlow />
        <ParticleField count={600} />
        <group rotation={[-0.15, 0, 0]}>
          {TOOLS.map((tool, i) => (
            <ToolOrbit
              key={tool.name}
              tool={tool}
              index={i}
              total={TOOLS.length}
              radius={radius}
              speed={speed}
            />
          ))}
        </group>
      </Canvas>
      <style jsx global>{`
        .tool-label:hover .tool-label-inner,
        .tool-label:focus-within .tool-label-inner {
          opacity: 1 !important;
        }
        .skills-3d-scene:hover .tool-label .tool-label-inner {
          opacity: 0.3;
        }
        .skills-3d-scene .tool-label:hover .tool-label-inner {
          opacity: 1;
          transform: scale(1.05);
        }
      `}</style>
    </div>
  );
}