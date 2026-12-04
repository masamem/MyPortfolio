import { Canvas } from '@react-three/fiber';
import { Bounds, Center, Environment, Lightformer, OrbitControls, useGLTF } from '@react-three/drei';

function Model({ url }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

// Interactive GLB/GLTF preview for 3D files from Drive.
export default function ModelViewer({ url }) {
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0.6, 3], fov: 40 }}>
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 4, 2]} intensity={1.5} />
      <Bounds fit clip observe margin={1.15}>
        <Center>
          <Model url={url} />
        </Center>
      </Bounds>
      <OrbitControls makeDefault autoRotate autoRotateSpeed={1.2} enablePan={false} />
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={3} position={[0, 3, -4]} scale={[8, 2, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#ccf52b" position={[-4, 0, 2]} rotation-y={Math.PI / 2} scale={[4, 1, 1]} />
        <Lightformer form="ring" intensity={2} position={[0, 0, 5]} scale={2} />
      </Environment>
    </Canvas>
  );
}
