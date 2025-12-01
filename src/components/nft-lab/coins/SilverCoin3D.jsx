import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';

/**
 * SilverCoin3D - Realistic 3D Silver Coin using Three.js
 */
export default function SilverCoin3D({
  size = 200,
  amount,
  label = "SILVER",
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
    renderer.toneMappingExposure = 1.3;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Create procedural env map for silver
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 256, 256);
    gradient.addColorStop(0, '#FFFFFF');
    gradient.addColorStop(0.3, '#E8E8F0');
    gradient.addColorStop(0.5, '#C0C0D0');
    gradient.addColorStop(0.7, '#8A8A9A');
    gradient.addColorStop(1, '#5A5A6A');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = texture;

    // Silver material
    const silverMaterial = new THREE.MeshStandardMaterial({
      color: 0xC0C0C0,
      metalness: 1,
      roughness: 0.15,
      envMap: texture,
      envMapIntensity: 2,
    });

    const darkSilverMaterial = new THREE.MeshStandardMaterial({
      color: 0x909090,
      metalness: 1,
      roughness: 0.25,
      envMap: texture,
    });

    // Coin geometry
    const coinGeometry = new THREE.CylinderGeometry(1, 1, 0.12, 64);
    const coin = new THREE.Mesh(coinGeometry, silverMaterial);
    coin.rotation.x = Math.PI / 2;

    // Edge ring
    const edgeGeometry = new THREE.TorusGeometry(1.02, 0.06, 8, 120);
    const edge = new THREE.Mesh(edgeGeometry, darkSilverMaterial);
    edge.rotation.x = Math.PI / 2;

    // Inner ring
    const innerRingGeometry = new THREE.TorusGeometry(0.65, 0.025, 16, 64);
    const innerRing = new THREE.Mesh(innerRingGeometry, silverMaterial);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.z = 0.07;

    // Center emblem
    const emblemGeometry = new THREE.CylinderGeometry(0.35, 0.35, 0.02, 32);
    const emblem = new THREE.Mesh(emblemGeometry, silverMaterial);
    emblem.rotation.x = Math.PI / 2;
    emblem.position.z = 0.07;

    const group = new THREE.Group();
    group.add(coin);
    group.add(edge);
    group.add(innerRing);
    group.add(emblem);
    scene.add(group);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
    keyLight.position.set(2, 3, 4);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xB8C4D8, 1);
    fillLight.position.set(-2, 1, 2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xE8E8F0, 1.5);
    rimLight.position.set(0, -2, 3);
    scene.add(rimLight);

    // Interaction
    let mouseX = 0, mouseY = 0;
    let isHovered = false;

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

      if (isHovered) {
        group.rotation.x = -mouseY * 0.3;
        group.rotation.y += 0.012;
        group.rotation.z = mouseX * 0.2;
      } else {
        group.rotation.y += 0.006;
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
            background: 'linear-gradient(135deg, #E8E8F0 0%, #C0C0D0 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {typeof amount === 'number' ? amount.toLocaleString() : amount}
        </span>
      )}
      {label && (
        <span className="text-xs text-gray-300 font-semibold tracking-wider uppercase">
          {label}
        </span>
      )}
    </div>
  );
}