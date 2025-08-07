import React, { useEffect, useRef } from "react";
import * as THREE from "three";

const SnakeHologram = () => {
  const containerRef = useRef();

  useEffect(() => {
    const container = containerRef.current;

    const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x000000, 150, 400);

    const camera = new THREE.PerspectiveCamera(
      75,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 30, 80);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);


    // Luz holográfica
    const platformLight = new THREE.PointLight(0x00ffff, 2, 100);
    platformLight.position.set(0, 10, 0);
    scene.add(platformLight);

    // Materiais
    const innerMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      transparent: true,
      opacity: 0.6,
    });

    const outlineMaterial = new THREE.LineBasicMaterial({
      color: 0xffffff,
      linewidth: 1,
      transparent: true,
      opacity: 0.9,
    });

    // Geometrias ajustadas (um pouco menores)
    const geometries = [
      new THREE.SphereGeometry(1.9, 12, 12),
      new THREE.BoxGeometry(3, 3, 3),
      new THREE.CylinderGeometry(1.35, 1.35, 3, 10),
      new THREE.ConeGeometry(1.9, 3.8, 8),
      new THREE.TetrahedronGeometry(2.3),
    ];

    const segmentCount = 40;
    const segments = [];
    const trail = [];

    for (let i = 0; i < segmentCount; i++) {
      const geometry = geometries[i % geometries.length].clone();
      const mesh = new THREE.Mesh(geometry, innerMaterial.clone());
      const edges = new THREE.EdgesGeometry(geometry);
      const outline = new THREE.LineSegments(edges, outlineMaterial.clone());

      const group = new THREE.Group();
      group.add(mesh);
      group.add(outline);
      scene.add(group);
      segments.push(group);
      trail.push(new THREE.Vector3(0, 0, 0));
    }

    // Estrelas de fundo
    const starGeometry = new THREE.BufferGeometry();
    const starCount = 800;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i++) {
      starPositions[i] = (Math.random() - 0.5) * 500;
    }
    starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMaterial = new THREE.PointsMaterial({
      color: 0x00ffff,
      size: 0.8,
      transparent: true,
      opacity: 0.3,
    });
    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);

    // Partículas holográficas
    const particles = [];
    const maxParticles = 200;
    const particleLife = 2.5; // segundos

    const particleMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      transparent: true,
      opacity: 0.5,
    });

    const particleGeometry = new THREE.SphereGeometry(0.2, 8, 8);

    function spawnParticle(position) {
      if (particles.length >= maxParticles) {
        const p = particles.shift();
        scene.remove(p.mesh);
      }
      const mesh = new THREE.Mesh(particleGeometry, particleMaterial.clone());
      mesh.position.copy(position);
      scene.add(mesh);
      particles.push({
        mesh,
        life: particleLife,
      });
    }

    // Movimento e clique
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const planeY = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    const randomPosition = () =>
      new THREE.Vector3(
        (Math.random() - 0.5) * 80,
        0,
        (Math.random() - 0.5) * 80
      );

    let target = randomPosition();

    // Velocidade normal e rápida
    const normalSpeed = 0.18;
    const fastSpeed = 2; // velocidade rápida ao seguir mouse
    let speed = normalSpeed;

    setInterval(() => {
      // Só muda o target se não estiver em modo rápido (quando o usuário clicou)
      if (speed === normalSpeed) {
        target = randomPosition();
      }
    }, 8000);

    const onClick = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const intersection = new THREE.Vector3();
      raycaster.ray.intersectPlane(planeY, intersection);
      if (intersection) {
        target = intersection;
        speed = fastSpeed; // Aumenta a velocidade para seguir rápido
      }
    };
    window.addEventListener("click", onClick);

    // Parâmetros de movimento (movimento lateral aberto)
    const amplitude = 10;
    const wavelength = 55;
    const frequency = 0.8;

    let time = 0;

    const animate = () => {
      requestAnimationFrame(animate);

      camera.position.x = Math.sin(time * 0.1) * 100;
      camera.position.y = 40 + Math.cos(time * 0.05) * 20;
      camera.position.z = Math.cos(time * 0.1) * 100;
      camera.lookAt(0, 0, 0);

      const headPos = trail[0];
      const dirToTarget = new THREE.Vector3().subVectors(target, headPos);
      const dist = dirToTarget.length();

      if (dist > speed) {
        dirToTarget.normalize().multiplyScalar(speed);
        headPos.add(dirToTarget);
      } else {
        if (speed === fastSpeed) {
          // Quando alcançar o clique, volta para o modo normal e muda target aleatório
          speed = normalSpeed;
          target = randomPosition();
        }
      }

      for (let i = 1; i < segmentCount; i++) {
        trail[i].lerp(trail[i - 1], 0.1);
      }

      for (let i = 0; i < segmentCount; i++) {
  const current = trail[i];

  let forward;
  if (i < segmentCount - 1) {
    forward = new THREE.Vector3().subVectors(trail[i], trail[i + 1]);
  } else {
    forward = new THREE.Vector3(1, 0, 0);
  }
  forward.normalize();

  const up = new THREE.Vector3(0, 1, 0);
  const lateral = new THREE.Vector3().crossVectors(up, forward).normalize();
  const phase = frequency * time - (i / wavelength) * Math.PI * 2;
  const offset = lateral.clone().multiplyScalar(Math.sin(phase) * amplitude);
  const pos = current.clone().add(offset);

  segments[i].position.lerp(pos, 0.15);

  if (i < segmentCount - 1) {
    segments[i].lookAt(segments[i + 1].position);
  }

  segments[i].rotation.z += 0.002;

  // 🔹 Brilho pulsante
  const pulse = Math.sin(time * 5 + i * 0.2) * 0.3 + 0.6; // varia entre ~0.3 e ~0.9
  segments[i].children[0].material.opacity = pulse;
  segments[i].children[1].material.opacity = pulse + 0.1;

  // 🔹 Partículas acompanhando o corpo (uma a cada 6 segmentos)
  if (i % 6 === 0) {
    const jitter = new THREE.Vector3(
      (Math.random() - 0.5) * 0.3,
      (Math.random() - 0.5) * 0.3,
      (Math.random() - 0.5) * 0.3
    );
    spawnParticle(segments[i].position.clone().add(jitter));
  }
}


      // Spawn de partículas perto da cauda (exemplo: 5 segmentos antes do fim)
      const tailIndex = segmentCount - 5;
      spawnParticle(segments[tailIndex].position);

      // Atualizar partículas (vida e opacidade)
const delta = 0.016; // ~60fps
for (let i = particles.length - 1; i >= 0; i--) {
  const p = particles[i];
  p.life -= delta;

  if (p.life <= 0) {
    scene.remove(p.mesh);
    particles.splice(i, 1);
  } else {
    // ✨ Cauda: rastro visual com transparência
    const fade = p.life / particleLife;
    p.mesh.material.opacity = fade * 0.5;

    // ✨ Subida leve para simular dissipação
    p.mesh.position.y += 0.01;

    // 🌈 Cor dinâmica com base no tempo
    const hue = ((time + i * 0.03) * 30) % 360; // gira cor devagar
    p.mesh.material.color.setHSL(hue / 360, 1, 0.5);

    // ✨ Alongar para parecer uma cauda (tipo luz em movimento)
    const scaleY = 1 + (1 - fade) * 4;
    p.mesh.scale.set(1, scaleY, 1);
  }
}


      stars.rotation.y += 0.0005;
      time += 0.01;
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
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("click", onClick);
      container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        width: "100vw",
        height: "100vh",
        background: "black",
        overflow: "hidden",
      }}
    />
  );
};

export default SnakeHologram;