import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const SnakeGame = () => {
  const containerRef = useRef();
  const [score, setScore] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / container.clientHeight,
      0.1,
      2000
    );

    const radius = 400;
    let angle = 0;
    camera.position.set(Math.sin(angle) * radius, 200, Math.cos(angle) * radius);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const PLANE_SIZE = 500;
    const bounds = PLANE_SIZE / 2;

    const planeGeometry = new THREE.PlaneGeometry(PLANE_SIZE, PLANE_SIZE, 20, 20);
    const planeMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      wireframe: true,
      transparent: true,
      opacity: 0.2,
    });
    const platform = new THREE.Mesh(planeGeometry, planeMaterial);
    platform.rotation.x = -Math.PI / 2;
    scene.add(platform);

    const light = new THREE.PointLight(0x00ffff, 2, 1000);
    light.position.set(0, 300, 0);
    scene.add(light);

    const innerMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      transparent: true,
      opacity: 0.6,
    });

    const outlineMaterial = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
    });

    const geometries = [
      new THREE.SphereGeometry(3, 12, 12),
      new THREE.BoxGeometry(4, 4, 4),
      new THREE.CylinderGeometry(2, 2, 3.5, 10),
      new THREE.ConeGeometry(2.8, 5, 8),
      new THREE.TetrahedronGeometry(3.2),
    ];

    const initialSegmentCount = 10;
    let segments = [];
    let trail = [];

    const createSegment = (index) => {
      const geometry = geometries[index % geometries.length].clone();
      const mesh = new THREE.Mesh(geometry, innerMaterial.clone());
      const edges = new THREE.EdgesGeometry(geometry);
      const outline = new THREE.LineSegments(edges, outlineMaterial.clone());
      const group = new THREE.Group();
      group.add(mesh);
      group.add(outline);
      scene.add(group);
      return group;
    };

    const resetSnake = () => {
      // Remove segmentos antigos
      segments.forEach((s) => scene.remove(s));
      segments = [];
      trail = [];

      // Cria novos
      for (let i = 0; i < initialSegmentCount; i++) {
        const seg = createSegment(i);
        segments.push(seg);
        trail.push(new THREE.Vector3(0, 0, 0));
      }

      setScore(0);
    };

    resetSnake();

    const particles = [];
    const maxParticles = 300;
    const particleLife = 2.5;
    const particleMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      transparent: true,
      opacity: 0.5,
    });
    const particleGeometry = new THREE.SphereGeometry(0.4, 8, 8);

    const spawnParticle = (position) => {
      if (particles.length >= maxParticles) {
        const p = particles.shift();
        scene.remove(p.mesh);
      }
      const mesh = new THREE.Mesh(particleGeometry, particleMaterial.clone());
      mesh.position.copy(position);
      scene.add(mesh);
      particles.push({ mesh, life: particleLife });
    };

    const foodGeometry = new THREE.DodecahedronGeometry(4, 0);
    const foodMaterial = new THREE.MeshBasicMaterial({ color: 0xff00ff });
    const food = new THREE.Mesh(foodGeometry, foodMaterial);
    scene.add(food);

    const repositionFood = () => {
      food.position.set(
        (Math.random() - 0.5) * (bounds * 2 - 20),
        0,
        (Math.random() - 0.5) * (bounds * 2 - 20)
      );
    };
    repositionFood();

    const speed = 3;
    let direction = new THREE.Vector3(1, 0, 0);
    let nextDirection = direction.clone();
    let keyboardMode = false;
    let keyboardTimeout;

    const onKeyDown = (e) => {
      switch (e.key) {
        case "ArrowUp":
          if (direction.z !== 1) nextDirection.set(0, 0, -1);
          break;
        case "ArrowDown":
          if (direction.z !== -1) nextDirection.set(0, 0, 1);
          break;
        case "ArrowLeft":
          if (direction.x !== 1) nextDirection.set(-1, 0, 0);
          break;
        case "ArrowRight":
          if (direction.x !== -1) nextDirection.set(1, 0, 0);
          break;
      }
      keyboardMode = true;
      clearTimeout(keyboardTimeout);
      keyboardTimeout = setTimeout(() => (keyboardMode = false), 2000);
    };
    window.addEventListener("keydown", onKeyDown);

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const mouseTarget = new THREE.Vector3();

    const onMouseMove = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      raycaster.ray.intersectPlane(plane, mouseTarget);
    };
    window.addEventListener("mousemove", onMouseMove);

    const animate = () => {
      requestAnimationFrame(animate);

      angle += 0.0005;
      camera.position.x = Math.sin(angle) * radius;
      camera.position.z = Math.cos(angle) * radius;
      camera.position.y = 200;
      camera.lookAt(0, 0, 0);

      const headPos = trail[0];

      // Movimento
      if (keyboardMode) {
        direction.copy(nextDirection);
        headPos.add(direction.clone().multiplyScalar(speed));
      } else {
        const dir = new THREE.Vector3().subVectors(mouseTarget, headPos);
        if (dir.length() > speed) {
          dir.normalize().multiplyScalar(speed);
          headPos.add(dir);
        }
      }

      // Verificar colisão com bordas
      if (
        Math.abs(headPos.x) > bounds - 5 ||
        Math.abs(headPos.z) > bounds - 5
      ) {
        resetSnake(); // ⛔️ Colidiu: reinicia
        repositionFood();
        return;
      }

      for (let i = 1; i < segments.length; i++) {
        trail[i].lerp(trail[i - 1], 0.15);
      }

      for (let i = 0; i < segments.length; i++) {
        segments[i].position.lerp(trail[i], 0.3);
        if (i < segments.length - 1) {
          segments[i].lookAt(segments[i + 1].position);
        }
      }

      const tailIndex = segments.length - 5;
      if (tailIndex >= 0) {
        spawnParticle(segments[tailIndex].position);
      }

      const delta = 0.016;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= delta;
        if (p.life <= 0) {
          scene.remove(p.mesh);
          particles.splice(i, 1);
        } else {
          p.mesh.material.opacity = (p.life / particleLife) * 0.5;
          p.mesh.position.y += 0.01;
        }
      }

      if (segments[0].position.distanceTo(food.position) < 6) {
        const newSeg = createSegment(segments.length);
        segments.push(newSeg);
        trail.push(trail[trail.length - 1].clone());
        setScore((prev) => prev + 1);
        repositionFood();
      }

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("resize", handleResize);
      container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh", background: "black" }}>
      <div
        style={{
          position: "absolute",
          top: 20,
          left: 20,
          color: "#00ffff",
          fontSize: "1.5rem",
          fontFamily: "monospace",
          zIndex: 1,
        }}
      >
        Pontos: {score}
      </div>
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />
    </div>
  );
};

export default SnakeGame;

