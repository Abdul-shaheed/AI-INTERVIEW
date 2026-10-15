import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';

interface CinematicIntroProps {
  onComplete: () => void;
}

export default function CinematicIntro({ onComplete }: CinematicIntroProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [showSkip, setShowSkip] = useState(false);
  const logoTextRef = useRef<HTMLDivElement | null>(null);
  const flashRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Hard emergency fallback timeout (ensure intro never locks page on black screen)
    const emergencyTimer = setTimeout(() => {
      onComplete();
    }, 4500);

    // Show skip button after 500ms
    const skipTimer = setTimeout(() => setShowSkip(true), 500);

    const width = window.innerWidth;
    const height = window.innerHeight;

    // Scene setup
    let renderer: THREE.WebGLRenderer;
    let scene: THREE.Scene;
    let camera: THREE.PerspectiveCamera;

    try {
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
      camera.position.z = 25;

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      containerRef.current.appendChild(renderer.domElement);
    } catch (err) {
      console.warn("WebGL not supported for CinematicIntro, skipping:", err);
      clearTimeout(emergencyTimer);
      onComplete();
      return;
    }

    // Particle Configuration
    const count = 3000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    // Generate random star coordinates for Phase 1
    const randomPositions: number[] = [];
    const brainPositions: number[] = [];
    const logoPositions: number[] = [];
    
    const colorPurple = new THREE.Color('#8b5cf6');
    const colorCyan = new THREE.Color('#06b6d4');

    for (let i = 0; i < count; i++) {
      // 1. Random star field (Phase 1)
      const rx = (Math.random() - 0.5) * 50;
      const ry = (Math.random() - 0.5) * 50;
      const rz = (Math.random() - 0.5) * 40 - 10;
      randomPositions.push(rx, ry, rz);

      // 2. Brain mesh approximation (Phase 2)
      // Two spheres representing hemispheres, with sinusoidal ripples
      const isLeftLobe = Math.random() > 0.5;
      const lobeOffsetX = isLeftLobe ? -1.8 : 1.8;
      
      const phi = Math.random() * Math.PI * 2;
      const theta = Math.acos((Math.random() * 2) - 1);
      
      // Radius with sine noise ripples to make it look like brain cortex
      const ripple = Math.sin(phi * 8) * Math.cos(theta * 8) * 0.4;
      const radius = 3.5 + ripple;
      
      let bx = radius * Math.sin(theta) * Math.cos(phi) + lobeOffsetX;
      let by = radius * Math.sin(theta) * Math.sin(phi) * 1.3; // slightly elongated
      let bz = radius * Math.cos(theta);

      // Add a brain stem
      if (i < 300) {
        bx = (Math.random() - 0.5) * 0.8;
        by = -4 - Math.random() * 3;
        bz = (Math.random() - 0.5) * 0.8;
      }
      
      brainPositions.push(bx, by, bz);

      // 3. Logo letters approximation (Phase 3)
      // Concentric holographic microphone ring structure
      const ringAngle = Math.random() * Math.PI * 2;
      const ringChoice = Math.floor(Math.random() * 4);
      let lx = 0, ly = 0, lz = 0;

      if (ringChoice === 0) {
        // Outer glow circle
        const ringRad = 7.0 + (Math.random() - 0.5) * 0.2;
        lx = Math.cos(ringAngle) * ringRad;
        ly = Math.sin(ringAngle) * ringRad;
        lz = (Math.random() - 0.5) * 0.5;
      } else if (ringChoice === 1) {
        // Inner microphone head mesh
        const scale = 3.2;
        lx = Math.cos(ringAngle) * scale;
        ly = Math.sin(ringAngle) * scale + 1.0;
        lz = (Math.random() - 0.5) * 1.5;
      } else if (ringChoice === 2) {
        // Microphone handle
        lx = (Math.random() - 0.5) * 0.8;
        ly = -1.5 - Math.random() * 4;
        lz = (Math.random() - 0.5) * 0.8;
      } else {
        // Text backing particles
        lx = (Math.random() - 0.5) * 12;
        ly = -5.5 + (Math.random() - 0.5) * 0.5;
        lz = (Math.random() - 0.5) * 1.0;
      }
      logoPositions.push(lx, ly, lz);

      // Colors interpolation
      const mixedColor = new THREE.Color().lerpColors(
        colorPurple, 
        colorCyan, 
        Math.random()
      );
      colors[i * 3] = mixedColor.r;
      colors[i * 3 + 1] = mixedColor.g;
      colors[i * 3 + 2] = mixedColor.b;
    }

    // Set initial coordinates
    for (let i = 0; i < count * 3; i++) {
      positions[i] = randomPositions[i];
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Particle Shader Material (glow circles)
    const material = new THREE.PointsMaterial({
      size: 0.18,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);

    // Neural Network line connections setup
    const lineCount = 180;
    const lineGeometry = new THREE.BufferGeometry();
    const linePositions = new Float32Array(lineCount * 2 * 3);
    const lineColors = new Float32Array(lineCount * 2 * 3);

    const lineMaterial = new THREE.LineBasicMaterial({
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      linewidth: 1
    });

    const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
    scene.add(lines);

    // Timeline configuration
    const tl = gsap.timeline({
      onComplete: () => {
        onComplete();
      }
    });

    // Object for GSAP morph values
    const morpher = { val: 0 };

    // 1. Neural net lines fade in (0s -> 1.5s)
    tl.to(lineMaterial, { duration: 1.2, opacity: 0.25, ease: 'power2.inOut' }, 0.2);

    // 2. Morph from Starfield to 3D AI Brain (1.2s -> 2.5s)
    tl.to(morpher, {
      val: 1,
      duration: 1.5,
      ease: 'power3.inOut',
      onUpdate: () => {
        const pos = geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < count * 3; i++) {
          pos[i] = randomPositions[i] + (brainPositions[i] - randomPositions[i]) * morpher.val;
        }
        geometry.attributes.position.needsUpdate = true;
      }
    }, 1.2);

    // Make particles rotate slowly while forming brain
    tl.to(particleSystem.rotation, { y: Math.PI * 0.8, duration: 2.5, ease: 'sine.inOut' }, 1.0);
    tl.to(lines.rotation, { y: Math.PI * 0.8, duration: 2.5, ease: 'sine.inOut' }, 1.0);

    // Update line connections to attach to brain nodes
    const updateLines = () => {
      const pos = geometry.attributes.position.array as Float32Array;
      const linePos = lineGeometry.attributes.position?.array as Float32Array;
      if (!linePos) return;

      let idx = 0;
      for (let i = 0; i < lineCount; i++) {
        // connect particle i directly with its neighbour
        const p1Idx = i * 4;
        const p2Idx = (i * 4 + 13) % count;

        linePos[idx++] = pos[p1Idx * 3];
        linePos[idx++] = pos[p1Idx * 3 + 1];
        linePos[idx++] = pos[p1Idx * 3 + 2];

        linePos[idx++] = pos[p2Idx * 3];
        linePos[idx++] = pos[p2Idx * 3 + 1];
        linePos[idx++] = pos[p2Idx * 3 + 2];
      }
      lineGeometry.attributes.position.needsUpdate = true;
    };

    // Initialize line coordinates
    const initialLinePositions = new Float32Array(lineCount * 2 * 3);
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(initialLinePositions, 3));
    
    const initialLineColors = new Float32Array(lineCount * 2 * 3);
    for (let i = 0; i < lineCount * 2; i++) {
      initialLineColors[i * 3] = 0.54; // purple
      initialLineColors[i * 3 + 1] = 0.36;
      initialLineColors[i * 3 + 2] = 0.96;
    }
    lineGeometry.setAttribute('color', new THREE.BufferAttribute(initialLineColors, 3));

    // Listen to frame updates to bind lines
    const lineUpdater = {
      tick: () => {
        updateLines();
        requestAnimationFrame(lineUpdater.tick);
      }
    };
    const lineRequest = requestAnimationFrame(lineUpdater.tick);

    // 3. Morph from Brain to Logo (2.7s -> 3.8s)
    tl.to(lineMaterial, { duration: 0.6, opacity: 0.0, ease: 'power2.out' }, 2.5); // hide connections

    const logoMorpher = { val: 0 };
    tl.to(logoMorpher, {
      val: 1,
      duration: 1.2,
      ease: 'back.out(1.1)',
      onUpdate: () => {
        const pos = geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < count * 3; i++) {
          pos[i] = brainPositions[i] + (logoPositions[i] - brainPositions[i]) * logoMorpher.val;
        }
        geometry.attributes.position.needsUpdate = true;
      }
    }, 2.7);

    // Rotate slightly towards normal view
    tl.to(particleSystem.rotation, { y: Math.PI * 2, x: 0, duration: 1.5, ease: 'power2.inOut' }, 2.7);

    // Reveal logo overlay text (3.3s -> 4.0s)
    tl.to(logoTextRef.current, {
      opacity: 1,
      filter: 'blur(0px)',
      scale: 1,
      duration: 0.8,
      ease: 'power2.out'
    }, 3.3);

    // 4. Spread soft purple light / Flash (3.9s -> 4.1s)
    tl.to(flashRef.current, {
      opacity: 0.8,
      duration: 0.2,
      ease: 'power1.in',
      onComplete: () => {
        // Dissolve start
        gsap.to(logoTextRef.current, { opacity: 0, filter: 'blur(20px)', scale: 1.1, duration: 0.6 });
      }
    }, 3.9);

    tl.to(flashRef.current, {
      opacity: 0,
      duration: 0.6,
      ease: 'power1.out'
    }, 4.1);

    // 5. Dissolve particles out (4.0s -> 5.0s)
    const dissolveMorpher = { val: 0 };
    tl.to(dissolveMorpher, {
      val: 1,
      duration: 1.0,
      ease: 'power3.in',
      onUpdate: () => {
        const pos = geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < count; i++) {
          // Accelerate particles towards the camera (increase Z)
          pos[i * 3 + 2] += (40 + Math.random() * 60) * 0.05 * dissolveMorpher.val;
          // Scatter X and Y slightly
          pos[i * 3] += (Math.random() - 0.5) * 5 * dissolveMorpher.val;
          pos[i * 3 + 1] += (Math.random() - 0.5) * 5 * dissolveMorpher.val;
        }
        geometry.attributes.position.needsUpdate = true;
        material.opacity = 1 - dissolveMorpher.val;
      }
    }, 4.0);

    // Resize Handler
    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation Loop
    let mainLoopId: number;
    const animate = () => {
      // Gentle rotate particle system continuously
      if (tl.time() < 2.5) {
        particleSystem.rotation.y += 0.002;
        lines.rotation.y += 0.002;
      } else if (tl.time() < 4.0) {
        particleSystem.rotation.y += 0.0005;
      }

      renderer.render(scene, camera);
      mainLoopId = requestAnimationFrame(animate);
    };
    animate();

    const currentContainer = containerRef.current;

    return () => {
      clearTimeout(emergencyTimer);
      clearTimeout(skipTimer);
      cancelAnimationFrame(lineRequest);
      cancelAnimationFrame(mainLoopId);
      window.removeEventListener('resize', handleResize);
      if (currentContainer && renderer.domElement.parentNode === currentContainer) {
        currentContainer.removeChild(renderer.domElement);
      }
      renderer.dispose();
      geometry.dispose();
      material.dispose();
      lineGeometry.dispose();
      lineMaterial.dispose();
    };
  }, [onComplete]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: '#000000',
        zIndex: 99999,
        overflow: 'hidden',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center'
      }}
    >
      {/* Absolute Logo Text (fades in when particles form logo shape) */}
      <div
        ref={logoTextRef}
        style={{
          position: 'absolute',
          color: '#ffffff',
          fontFamily: "'Outfit', sans-serif",
          fontSize: '4.5rem',
          fontWeight: 900,
          opacity: 0,
          scale: 0.9,
          filter: 'blur(20px)',
          textAlign: 'center',
          pointerEvents: 'none',
          letterSpacing: '-0.04em',
          textShadow: '0 0 50px rgba(139, 92, 246, 0.65), 0 0 100px rgba(6, 182, 212, 0.4)'
        }}
      >
        Interva<span style={{ color: '#8b5cf6' }}>.ai</span>
      </div>

      {/* Radial soft purple light flash */}
      <div
        ref={flashRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.4) 0%, rgba(6, 182, 212, 0.1) 40%, transparent 80%)',
          pointerEvents: 'none',
          opacity: 0,
          zIndex: 10
        }}
      />

      {/* Skip Intro button */}
      {showSkip && (
        <button
          className="btn-premium btn-premium-secondary"
          onClick={onComplete}
          style={{
            position: 'absolute',
            bottom: '40px',
            right: '40px',
            fontSize: '0.85rem',
            padding: '10px 18px',
            borderRadius: '10px',
            cursor: 'pointer',
            zIndex: 100
          }}
        >
          Skip Intro
        </button>
      )}
    </div>
  );
}
