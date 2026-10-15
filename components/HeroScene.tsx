import React, { useRef, useState, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, MeshDistortMaterial, Html } from '@react-three/drei';
import * as THREE from 'three';

// Sub-component: Floating particles surrounding the AI
function ParticleEmitter() {
  const pointsRef = useRef<THREE.Points | null>(null);
  const count = 120;

  const [positions, colors] = React.useMemo(() => {
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const colorPurple = new THREE.Color('#8b5cf6');
    const colorCyan = new THREE.Color('#06b6d4');

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 12;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 12;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 12;

      const mixed = new THREE.Color().lerpColors(colorPurple, colorCyan, Math.random());
      cols[i * 3] = mixed.r;
      cols[i * 3 + 1] = mixed.g;
      cols[i * 3 + 2] = mixed.b;
    }
    return [pos, cols];
  }, []);

  useFrame((state) => {
    if (!pointsRef.current) return;
    const time = state.clock.getElapsedTime();
    const array = pointsRef.current.geometry.attributes.position.array as Float32Array;

    for (let i = 0; i < count; i++) {
      // Gentle floating upwards
      array[i * 3 + 1] += 0.012;
      // Gentle horizontal drift
      array[i * 3] += Math.sin(time + i) * 0.005;

      // Reset when particle goes too high
      if (array[i * 3 + 1] > 6) {
        array[i * 3 + 1] = -6;
        array[i * 3] = (Math.random() - 0.5) * 12;
      }
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
          count={count}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          args={[colors, 3]}
          count={count}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.16}
        vertexColors
        transparent
        opacity={0.65}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// Sub-component: AI Interviewer Orb
function AIInterviewerOrb() {
  const orbRef = useRef<THREE.Group | null>(null);
  const coreRef = useRef<THREE.Mesh | null>(null);
  const leftEyeRef = useRef<THREE.Mesh | null>(null);
  const rightEyeRef = useRef<THREE.Mesh | null>(null);
  const [isBlinking, setIsBlinking] = useState(false);

  // Random eye blinking sequence
  useEffect(() => {
    const triggerBlink = () => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 120);
      
      const nextBlinkTime = 3000 + Math.random() * 5000;
      const timer = setTimeout(triggerBlink, nextBlinkTime);
      return timer;
    };
    
    const timer = triggerBlink();
    return () => clearTimeout(timer);
  }, []);

  useFrame((state) => {
    if (!orbRef.current || !coreRef.current) return;
    const time = state.clock.getElapsedTime();

    // Natural breathing scale animation
    const scale = 1.0 + Math.sin(time * 1.5) * 0.05;
    orbRef.current.scale.set(scale, scale, scale);

    // Natural breathing translation (floating vertically)
    orbRef.current.position.y = Math.sin(time * 0.8) * 0.3;

    // Slow continuous rotation
    orbRef.current.rotation.y = time * 0.15;
    
    // Head tilt subtle adjustments
    orbRef.current.rotation.x = Math.sin(time * 0.5) * 0.08;

    // Distort speed modifier
    if (coreRef.current.material) {
      // Handle material animation if needed
    }

    // Eye blinking animation (scale eye height down)
    if (leftEyeRef.current && rightEyeRef.current) {
      const targetScaleY = isBlinking ? 0.1 : 1.0;
      leftEyeRef.current.scale.y += (targetScaleY - leftEyeRef.current.scale.y) * 0.35;
      rightEyeRef.current.scale.y += (targetScaleY - rightEyeRef.current.scale.y) * 0.35;
    }
  });

  return (
    <group ref={orbRef}>
      {/* Inner Distorted Glowing Brain-like Core */}
      <mesh ref={coreRef}>
        <sphereGeometry args={[1.8, 64, 64]} />
        <MeshDistortMaterial
          color="#8b5cf6"
          roughness={0.1}
          metalness={0.9}
          distort={0.4}
          speed={2.2}
          bumpScale={0.05}
          clearcoat={1}
          clearcoatRoughness={0.1}
        />
      </mesh>

      {/* Outer Holographic Glass Shield */}
      <mesh>
        <sphereGeometry args={[2.1, 32, 32]} />
        <meshPhysicalMaterial
          color="#06b6d4"
          transparent
          opacity={0.15}
          roughness={0.0}
          transmission={0.95}
          thickness={1.5}
          wireframe
        />
      </mesh>

      {/* Digital Holographic Faces / Glowing Eyes */}
      <group position={[0, 0, 1.95]}>
        {/* Left Eye */}
        <mesh ref={leftEyeRef} position={[-0.5, 0.2, 0]}>
          <ringGeometry args={[0.08, 0.18, 32]} />
          <meshBasicMaterial color="#06b6d4" side={THREE.DoubleSide} />
        </mesh>
        {/* Right Eye */}
        <mesh ref={rightEyeRef} position={[0.5, 0.2, 0]}>
          <ringGeometry args={[0.08, 0.18, 32]} />
          <meshBasicMaterial color="#06b6d4" side={THREE.DoubleSide} />
        </mesh>
        {/* Smile / Waveform Mouth */}
        <mesh position={[0, -0.3, 0]}>
          <torusGeometry args={[0.3, 0.03, 8, 32, Math.PI]} />
          <meshBasicMaterial color="#8b5cf6" rotation={[0, 0, Math.PI]} />
        </mesh>
      </group>
    </group>
  );
}

// Sub-component: Floating Cubes, Code Snippets and Geometry
interface GeometryItemProps {
  type: 'cube' | 'torus' | 'octahedron';
  position: [number, number, number];
  color: string;
}

function FloatingGeometry({ type, position, color }: GeometryItemProps) {
  const meshRef = useRef<THREE.Mesh | null>(null);
  
  useFrame((state) => {
    if (!meshRef.current) return;
    const time = state.clock.getElapsedTime();
    meshRef.current.rotation.x = time * 0.2 + position[0];
    meshRef.current.rotation.y = time * 0.3 + position[1];
  });

  return (
    <Float speed={1.5} rotationIntensity={1} floatIntensity={1.5} position={position}>
      <mesh ref={meshRef}>
        {type === 'cube' && <boxGeometry args={[0.6, 0.6, 0.6]} />}
        {type === 'torus' && <torusGeometry args={[0.4, 0.12, 16, 32]} />}
        {type === 'octahedron' && <octahedronGeometry args={[0.5]} />}
        <meshPhysicalMaterial
          color={color}
          roughness={0.1}
          metalness={0.8}
          transmission={0.6}
          thickness={0.5}
          transparent
          opacity={0.6}
        />
      </mesh>
    </Float>
  );
}

// Sub-component: Holographic rotating rings
function HolographicRings() {
  const groupRef = useRef<THREE.Group | null>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    const time = state.clock.getElapsedTime();
    groupRef.current.children[0].rotation.z = time * 0.1;
    groupRef.current.children[1].rotation.z = -time * 0.15;
    groupRef.current.children[2].rotation.x = time * 0.08;
  });

  return (
    <group ref={groupRef}>
      {/* Outer Ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.2, 3.25, 64]} />
        <meshBasicMaterial color="#06b6d4" transparent opacity={0.2} side={THREE.DoubleSide} />
      </mesh>
      {/* Middle Dotted Ring */}
      <mesh rotation={[Math.PI / 2.2, 0.2, 0]}>
        <ringGeometry args={[3.8, 3.86, 6]} />
        <meshBasicMaterial color="#8b5cf6" transparent opacity={0.35} wireframe side={THREE.DoubleSide} />
      </mesh>
      {/* Large Diagonal Ring */}
      <mesh rotation={[-Math.PI / 4, Math.PI / 6, 0]}>
        <ringGeometry args={[4.8, 4.84, 64]} />
        <meshBasicMaterial color="#3b82f6" transparent opacity={0.15} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// Sub-component: Floating HTML Code Snippets
function FloatingCodeSnippets() {
  return (
    <>
      <Float speed={2} floatIntensity={1} position={[-4.5, 3.5, 0]}>
        <Html transform occlude distanceFactor={11} style={{ pointerEvents: 'none' }}>
          <div style={styles.codeBubble}>
            <span style={{ color: '#06b6d4' }}>const</span> interview = <span style={{ color: '#8b5cf6' }}>new</span> AI();
          </div>
        </Html>
      </Float>

      <Float speed={1.8} floatIntensity={1.2} position={[5.0, 2.0, -1]}>
        <Html transform occlude distanceFactor={10} style={{ pointerEvents: 'none' }}>
          <div style={styles.codeBubble}>
            <span style={{ color: '#f43f5e' }}>await</span> interview.grill();
          </div>
        </Html>
      </Float>

      <Float speed={1.5} floatIntensity={0.8} position={[-4.0, -2.5, 1]}>
        <Html transform occlude distanceFactor={10} style={{ pointerEvents: 'none' }}>
          <div style={styles.codeBubble}>
            <span style={{ color: '#10b981' }}>score</span> &gt;= <span style={{ color: '#06b6d4' }}>95</span>
          </div>
        </Html>
      </Float>
    </>
  );
}

// Parent controller to react to mouse movement
function MouseController() {
  const { camera } = useThree();
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.targetX = (e.clientX / window.innerWidth) - 0.5;
      mouseRef.current.targetY = (e.clientY / window.innerHeight) - 0.5;
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useFrame(() => {
    // Lerp rotation coordinates for smooth inertia camera panning
    mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * 0.05;
    mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * 0.05;

    camera.position.x = mouseRef.current.x * 6;
    camera.position.y = -mouseRef.current.y * 6;
    camera.lookAt(0, 0, 0);
  });

  return null;
}

class HeroErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err: any) {
    console.warn("Hero 3D Canvas WebGL unsupported, falling back to CSS orb:", err);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          width: '100%',
          height: '100%',
          minHeight: '400px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative'
        }}>
          <div style={{
            width: '200px',
            height: '200px',
            borderRadius: '50%',
            background: 'radial-gradient(circle at 35% 35%, #06b6d4, #8b5cf6 60%, #1e1b4b 100%)',
            boxShadow: '0 0 60px rgba(139, 92, 246, 0.45), 0 0 120px rgba(6, 182, 212, 0.25)',
            border: '2px solid rgba(255, 255, 255, 0.25)',
            animation: 'pulse 3s infinite'
          }} />
          <span style={{ fontSize: '0.85rem', color: 'hsl(var(--accent-secondary))', marginTop: '20px', fontWeight: 700 }}>
            ⚡ AI Intelligence Core Active
          </span>
        </div>
      );
    }
    return this.props.children;
  }
}

function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch (e) {
    return false;
  }
}

export default function HeroScene() {
  const [canRenderWebGL] = useState(() => isWebGLAvailable());

  if (!canRenderWebGL) {
    return (
      <div style={{
        width: '100%',
        height: '100%',
        minHeight: '400px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative'
      }}>
        <div style={{
          width: '200px',
          height: '200px',
          borderRadius: '50%',
          background: 'radial-gradient(circle at 35% 35%, #06b6d4, #8b5cf6 60%, #1e1b4b 100%)',
          boxShadow: '0 0 60px rgba(139, 92, 246, 0.45), 0 0 120px rgba(6, 182, 212, 0.25)',
          border: '2px solid rgba(255, 255, 255, 0.25)',
          animation: 'pulse 3s infinite'
        }} />
        <span style={{ fontSize: '0.85rem', color: 'hsl(var(--accent-secondary))', marginTop: '20px', fontWeight: 700 }}>
          ⚡ AI Intelligence Core Active
        </span>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '100%', minHeight: '400px', position: 'relative' }}>
      <HeroErrorBoundary>
        <Canvas
          camera={{ position: [0, 0, 11], fov: 60 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            const canvasEl = gl.domElement;
            const onContextLost = (e: Event) => {
              e.preventDefault();
              console.warn("HeroScene: WebGL context lost handled gracefully.");
            };
            const onContextRestored = () => {
              console.info("HeroScene: WebGL context restored.");
            };
            canvasEl.addEventListener('webglcontextlost', onContextLost, false);
            canvasEl.addEventListener('webglcontextrestored', onContextRestored, false);
          }}
        >
          <ambientLight intensity={0.4} />
          
          {/* Soft neon cyan light source */}
          <pointLight position={[-10, 8, 5]} intensity={1.5} color="#06b6d4" />
          
          {/* Soft neon purple light source */}
          <pointLight position={[10, -8, 5]} intensity={2.2} color="#8b5cf6" />
          
          {/* Key spotlight pointing at center AI */}
          <spotLight position={[0, 12, 10]} intensity={1.5} angle={0.6} penumbra={1} color="#ffffff" />

          <group>
            {/* Main Interviewer Core */}
            <AIInterviewerOrb />

            {/* Holographic Concentric Rings */}
            <HolographicRings />

            {/* Surrounding floating geometries */}
            <FloatingGeometry type="cube" position={[-3.5, 1.2, 2]} color="#06b6d4" />
            <FloatingGeometry type="torus" position={[3.2, 3.8, 1]} color="#8b5cf6" />
            <FloatingGeometry type="octahedron" position={[4.0, -1.8, 2]} color="#3b82f6" />
            <FloatingGeometry type="cube" position={[-3.0, -3.8, -2]} color="#6366f1" />

            {/* Floating interactive HTML bits */}
            <FloatingCodeSnippets />

            {/* Soft floating glow particles */}
            <ParticleEmitter />
          </group>

          {/* Parallax mouse movement controller */}
          <MouseController />
        </Canvas>
      </HeroErrorBoundary>
    </div>
  );
}

const styles = {
  codeBubble: {
    background: 'rgba(10, 10, 14, 0.85)',
    backdropFilter: 'blur(16px)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    borderRadius: '10px',
    padding: '8px 14px',
    fontFamily: "'Fira Code', monospace",
    fontSize: '0.8rem',
    color: '#e2e8f0',
    whiteSpace: 'nowrap' as const,
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.45), 0 0 15px rgba(139, 92, 246, 0.08)',
    pointerEvents: 'none' as const
  }
};
