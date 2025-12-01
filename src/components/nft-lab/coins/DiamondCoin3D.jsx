import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';

/**
 * DiamondCoin3D - Realistic 3D Diamond/Crystal Coin using Three.js
 */
export default function DiamondCoin3D({
  size = 200,
  amount,
  label = "DIAMOND",
  centerImageUrl = "",
  symbol = "JC",
  className = "",
}) {
  const containerRef = useRef(null);
  const rendererRef = useRef(null);
  const frameRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();

    // Camera
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
    camera.position.z = 3;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ 
      alpha: true, 
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(size, size);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.5;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Create rainbow/crystal env map
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    
    // Rainbow gradient for crystal reflections
    const gradient = ctx.createLinearGradient(0, 0, 512, 512);
    gradient.addColorStop(0, '#FF6B9D');
    gradient.addColorStop(0.2, '#00D4FF');
    gradient.addColorStop(0.4, '#9D4EDD');
    gradient.addColorStop(0.6, '#00FF88');
    gradient.addColorStop(0.8, '#FFD700');
    gradient.addColorStop(1, '#FF6B9D');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 512);
    
    // Add sparkles
    for (let i = 0; i < 50; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = Math.random() * 10 + 5;
      const sparkle = ctx.createRadialGradient(x, y, 0, x, y, r);
      sparkle.addColorStop(0, 'rgba(255,255,255,0.9)');
      sparkle.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sparkle;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = texture;

    // Diamond/Crystal material - transparent with refraction simulation
    const diamondMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0,
      transmission: 0.95,
      thickness: 0.5,
      envMap: texture,
      envMapIntensity: 3,
      clearcoat: 1,
      clearcoatRoughness: 0,
      ior: 2.42, // Diamond IOR
      reflectivity: 1,
    });

    // Platinum rim material
    const platinumMaterial = new THREE.MeshStandardMaterial({
      color: 0xE5E4E2,
      metalness: 1,
      roughness: 0.1,
      envMap: texture,
      envMapIntensity: 2,
    });

    // Coin geometry with facets
    const coinGeometry = new THREE.CylinderGeometry(1, 1, 0.15, 12); // 12 sides for crystal look
    const coin = new THREE.Mesh(coinGeometry, diamondMaterial);
    coin.rotation.x = Math.PI / 2;

    // Platinum edge ring
    const edgeGeometry = new THREE.TorusGeometry(1.05, 0.08, 16, 64);
    const edge = new THREE.Mesh(edgeGeometry, platinumMaterial);
    edge.rotation.x = Math.PI / 2;

    // Inner crystal faceted ring
    const innerRingGeometry = new THREE.TorusGeometry(0.6, 0.04, 6, 24);
    const innerRing = new THREE.Mesh(innerRingGeometry, diamondMaterial);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.z = 0.08;

    // Center crystal
    const centerGeometry = new THREE.OctahedronGeometry(0.25, 0);
    const centerCrystal = new THREE.Mesh(centerGeometry, diamondMaterial);
    centerCrystal.position.z = 0.15;
    centerCrystal.scale.z = 0.5;

    const group = new THREE.Group();
    group.add(coin);
    group.add(edge);
    group.add(innerRing);
    group.add(centerCrystal);
    scene.add(group);

    // Lighting for diamond sparkle
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 3);
    keyLight.position.set(2, 3, 4);
    scene.add(keyLight);

    const blueLight = new THREE.PointLight(0x00D4FF, 2, 10);
    blueLight.position.set(-2, 1, 2);
    scene.add(blueLight);

    const pinkLight = new THREE.PointLight(0xFF6B9D, 2, 10);
    pinkLight.position.set(2, -1, 2);
    scene.add(pinkLight);

    const purpleLight = new THREE.PointLight(0x9D4EDD, 1.5, 10);
    purpleLight.position.set(0, 2, 3);
    scene.add(purpleLight);

    // Interaction
    let mouseX = 0, mouseY = 0;
    let isHovered = false;
    let time = 0;

    const handleMouseMove = (e) => {
      const rect = containerRef.current.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / size - 0.5) * 2;
      mouseY = ((e.clientY - rect.top) / size - 0.5) * 2;
    };

    containerRef.current.addEventListener('mousemove', handleMouseMove);
    containerRef.current.addEventListener('mouseenter', () => isHovered = true);
    containerRef.current.addEventListener('mouseleave', () => {
      isHovered = false;
      mouseX = 0;
      mouseY = 0;
    });

    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      time += 0.01;

      // Animate lights for sparkle effect
      blueLight.position.x = Math.sin(time * 2) * 3;
      pinkLight.position.x = Math.cos(time * 2) * 3;
      purpleLight.position.y = Math.sin(time * 1.5) * 2 + 1;

      // Center crystal rotation
      centerCrystal.rotation.z = time * 0.5;

      if (isHovered) {
        group.rotation.x = -mouseY * 0.4;
        group.rotation.y += 0.015;
        group.rotation.z = mouseX * 0.25;
      } else {
        group.rotation.y += 0.008;
        group.rotation.x *= 0.95;
        group.rotation.z *= 0.95;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameRef.current);
      containerRef.current?.removeChild(renderer.domElement);
      renderer.dispose();
    };
  }, [size]);

  return (
    <div className={`flex flex-col items-center gap-3 ${className}`}>
      <div 
        ref={containerRef} 
        style={{ width: size, height: size }}
        className="cursor-pointer"
      />
      {amount !== undefined && (
        <span 
          className="text-xl font-bold tabular-nums"
          style={{
            background: 'linear-gradient(135deg, #00D4FF 0%, #9D4EDD 50%, #FF6B9D 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {typeof amount === 'number' ? amount.toLocaleString() : amount}
        </span>
      )}
      {label && (
        <span 
          className="text-xs font-semibold tracking-wider uppercase"
          style={{
            background: 'linear-gradient(90deg, #00D4FF, #9D4EDD, #FF6B9D)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}