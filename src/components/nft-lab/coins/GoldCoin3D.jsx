import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';

/**
 * GoldCoin3D - Realistic 3D Gold Coin using Three.js
 */
export default function GoldCoin3D({
  size = 200,
  amount,
  label = "GOLD",
  centerImageUrl = "",
  symbol = "JC",
  className = "",
}) {
  const containerRef = useRef(null);
  const rendererRef = useRef(null);
  const sceneRef = useRef(null);
  const coinRef = useRef(null);
  const frameRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;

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
    renderer.toneMappingExposure = 1.2;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Gold material
    const goldMaterial = new THREE.MeshStandardMaterial({
      color: 0xFFD700,
      metalness: 1,
      roughness: 0.2,
      envMapIntensity: 1.5,
    });

    // Create environment map for reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = new THREE.CubeTextureLoader().load([
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
    ]);

    // Create procedural env map
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 256, 256);
    gradient.addColorStop(0, '#FFE5A0');
    gradient.addColorStop(0.3, '#FFFDF0');
    gradient.addColorStop(0.5, '#D4A846');
    gradient.addColorStop(0.7, '#9A7B2D');
    gradient.addColorStop(1, '#5C4A1A');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = texture;
    goldMaterial.envMap = texture;

    // Coin geometry - main disc
    const coinGeometry = new THREE.CylinderGeometry(1, 1, 0.15, 64);
    const coin = new THREE.Mesh(coinGeometry, goldMaterial);
    coin.rotation.x = Math.PI / 2;
    coinRef.current = coin;

    // Edge details - notched rim
    const edgeGeometry = new THREE.TorusGeometry(1.02, 0.08, 8, 120);
    const edgeMaterial = new THREE.MeshStandardMaterial({
      color: 0xB8963A,
      metalness: 1,
      roughness: 0.3,
      envMap: texture,
    });
    const edge = new THREE.Mesh(edgeGeometry, edgeMaterial);
    edge.rotation.x = Math.PI / 2;

    // Inner raised ring
    const innerRingGeometry = new THREE.TorusGeometry(0.7, 0.03, 16, 64);
    const innerRing = new THREE.Mesh(innerRingGeometry, goldMaterial);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.z = 0.08;

    // Add text around edge
    const group = new THREE.Group();
    group.add(coin);
    group.add(edge);
    group.add(innerRing);
    scene.add(group);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xFFE5A0, 2);
    keyLight.position.set(2, 3, 4);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xD4A846, 1);
    fillLight.position.set(-2, 1, 2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xFFFFFF, 1.5);
    rimLight.position.set(0, -2, 3);
    scene.add(rimLight);

    // Animation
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
        group.rotation.y += 0.01;
        group.rotation.z = mouseX * 0.2;
      } else {
        group.rotation.y += 0.005;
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
            background: 'linear-gradient(135deg, #FFE5A0 0%, #D4A846 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {typeof amount === 'number' ? amount.toLocaleString() : amount}
        </span>
      )}
      {label && (
        <span className="text-xs text-amber-400 font-semibold tracking-wider uppercase">
          {label}
        </span>
      )}
    </div>
  );
}