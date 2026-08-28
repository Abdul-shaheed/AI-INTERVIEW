import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function TrophyScene() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const width = 160;
    const height = 160;

    const scene = new THREE.Scene();
    
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.z = 8;
    camera.position.y = 0.5;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    containerRef.current.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0xf59e0b, 2.5, 20); // Golden light
    pointLight1.position.set(5, 5, 3);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0x8b5cf6, 2, 20); // Purple light
    pointLight2.position.set(-5, -5, 3);
    scene.add(pointLight2);

    // Create a 3D Trophy out of glowing futuristic wireframes
    const trophyGroup = new THREE.Group();

    // 1. Trophy Cup (Cone)
    const cupGeom = new THREE.ConeGeometry(1.2, 1.8, 16, 1, true); // open ended
    const material = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      metalness: 0.9,
      roughness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide
    });
    const cup = new THREE.Mesh(cupGeom, material);
    cup.position.y = 1.0;
    trophyGroup.add(cup);

    // 2. Cup interior glow sphere
    const glowGeom = new THREE.SphereGeometry(0.8, 16, 16);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0x06b6d4, // Cyan inner energy glow
      transparent: true,
      opacity: 0.6
    });
    const glowBall = new THREE.Mesh(glowGeom, glowMaterial);
    glowBall.position.y = 1.2;
    trophyGroup.add(glowBall);

    // 3. Stem (Cylinder)
    const stemGeom = new THREE.CylinderGeometry(0.18, 0.18, 1.2, 16);
    const stem = new THREE.Mesh(stemGeom, material);
    stem.position.y = -0.4;
    trophyGroup.add(stem);

    // 4. Base (Cylinder / Octagon)
    const baseGeom = new THREE.CylinderGeometry(0.8, 1.0, 0.5, 8);
    const base = new THREE.Mesh(baseGeom, material);
    base.position.y = -1.25;
    trophyGroup.add(base);

    // 5. Handles (Torus arcs)
    const handleGeom = new THREE.TorusGeometry(0.6, 0.08, 8, 24, Math.PI * 1.2);
    const handleLeft = new THREE.Mesh(handleGeom, material);
    handleLeft.position.set(-0.95, 0.9, 0);
    handleLeft.rotation.z = Math.PI * 0.4;
    trophyGroup.add(handleLeft);

    const handleRight = new THREE.Mesh(handleGeom, material);
    handleRight.position.set(0.95, 0.9, 0);
    handleRight.rotation.z = -Math.PI * 1.4;
    trophyGroup.add(handleRight);

    scene.add(trophyGroup);

    // Floating particles (rays of celebration)
    const particleCount = 40;
    const particleGeom = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    
    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 1.5 + Math.random() * 2.0;
      particlePositions[i * 3] = Math.cos(angle) * radius;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 3;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 2;
    }
    
    particleGeom.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    
    const particleMaterial = new THREE.PointsMaterial({
      color: 0xffd700,
      size: 0.12,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending
    });

    const particles = new THREE.Points(particleGeom, particleMaterial);
    scene.add(particles);

    // Animation Loop
    let animId: number;
    const animate = () => {
      const time = Date.now() * 0.001;
      
      // Rotate trophy
      trophyGroup.rotation.y = time * 0.7;
      trophyGroup.rotation.x = Math.sin(time * 0.5) * 0.12;

      // Pulse glowball
      glowBall.scale.setScalar(1 + Math.sin(time * 5) * 0.15);

      // Spin particles in opposite direction
      particles.rotation.y = -time * 0.3;
      particles.position.y = Math.sin(time) * 0.1;

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      renderer.dispose();
      cupGeom.dispose();
      glowGeom.dispose();
      stemGeom.dispose();
      baseGeom.dispose();
      handleGeom.dispose();
      particleGeom.dispose();
      material.dispose();
      glowMaterial.dispose();
      particleMaterial.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        width: '160px',
        height: '160px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        filter: 'drop-shadow(0 0 20px rgba(245, 158, 11, 0.35))'
      }}
    />
  );
}
