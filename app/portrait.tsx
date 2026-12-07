"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const SRC = "/images/flombar-3d4cecf.jpeg";
const TRANSITION_MS = 1500;

const vertexShader = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uGrid;
  uniform float uFrom;
  uniform float uTo;
  uniform float uProgress;
  uniform float uTime;
  uniform float uDark;
  uniform vec2 uPointer;

  attribute vec2 aCell;
  attribute float aRand;

  varying vec2 vUv;
  varying float vRound;
  varying float vShade;
  varying float vHot;

  float lumAt(vec2 uv) {
    vec3 c = texture2D(uTex, clamp(uv, 0.0, 1.0)).rgb;
    return smoothstep(0.06, 0.94, dot(c, vec3(0.299, 0.587, 0.114)));
  }

  // x,y = quad size, z = depth, w = roundness. Shade comes back through "shade".
  vec4 shapeFor(float mode, float ink, float row, out float shade) {
    float c = 1.0 / uGrid;
    if (mode < 0.5) {
      float on = step(mod(row, 3.0), 0.5);
      shade = 1.0;
      return vec4(c * 1.04, c * 0.2 * on, 0.0, 0.0);
    }
    if (mode < 1.5) {
      float q = floor(ink * 5.0) / 4.0;
      shade = clamp(0.1 + 0.9 * q, 0.0, 1.0);
      return vec4(c * 0.84, c * 0.84, ink * 0.2, 0.0);
    }
    shade = 1.0;
    float d = c * 1.3 * sqrt(clamp(ink, 0.0, 1.0));
    d *= 1.0 + 0.05 * sin(uTime * 1.4 + aRand * 6.2831);
    return vec4(d, d, 0.0, 1.0);
  }

  void main() {
    float c = 1.0 / uGrid;
    float row = floor(aCell.y * uGrid);
    float lum = lumAt(aCell);
    float ink = mix(1.0 - lum, lum, uDark);

    float delay = (aRand * 0.35 + (1.0 - aCell.y) * 0.65) * 0.6;
    float p = clamp(uProgress * 1.6 - delay, 0.0, 1.0);
    p = p * p * (3.0 - 2.0 * p);

    float shadeA;
    float shadeB;
    vec4 a = shapeFor(uFrom, ink, row, shadeA);
    vec4 b = shapeFor(uTo, ink, row, shadeB);
    vec4 s = mix(a, b, p);
    vShade = mix(shadeA, shadeB, p);
    vRound = s.w;

    float think = (uFrom < 0.5 ? 1.0 - p : 0.0) + (uTo < 0.5 ? p : 0.0);
    float lumL = lumAt(aCell - vec2(c * 0.5, 0.0));
    float lumR = lumAt(aCell + vec2(c * 0.5, 0.0));
    float ridge = mix(lumL, lumR, position.x + 0.5) * c * 5.5;
    ridge += sin(uTime * 0.9 + aCell.x * 7.0 + row * 0.35) * c * 0.35;

    vec2 center = aCell - 0.5;
    float dist = distance(center, uPointer);
    float hot = smoothstep(0.17, 0.0, dist);
    vec2 away = dist > 0.0001 ? (center - uPointer) / dist : vec2(0.0);
    center += away * hot * 0.035;
    vHot = hot;

    vec3 pos = vec3(
      center.x + position.x * s.x * (1.0 + hot * 0.35),
      center.y + position.y * s.y * (1.0 + hot * 0.35) + ridge * think,
      s.z + hot * 0.1
    );

    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uPaper;
  uniform vec3 uAccent;

  varying vec2 vUv;
  varying float vRound;
  varying float vShade;
  varying float vHot;

  void main() {
    vec2 q = abs(vUv - 0.5) * 2.0;
    float d = mix(max(q.x, q.y), length(q), vRound);
    float fw = fwidth(d);
    float alpha = (1.0 - smoothstep(1.0 - fw, 1.0, d)) * vRound + (1.0 - vRound);
    if (alpha < 0.01) discard;
    vec3 col = mix(uPaper, uInk, vShade);
    col = mix(col, uAccent, clamp(vHot * 1.4, 0.0, 1.0));
    gl_FragColor = vec4(col, alpha);
  }
`;

function cssColor(name: string) {
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim()
    .split(/\s+/)
    .map(Number);
  return new THREE.Color(raw[0] / 255, raw[1] / 255, raw[2] / 255);
}

export default function Portrait({ mode }: { mode: number }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef(mode);
  const transitionRef = useRef<(to: number) => void>();
  const [state, setState] = useState<"loading" | "ready" | "failed">(
    "loading"
  );

  useEffect(() => {
    modeRef.current = mode;
    transitionRef.current?.(mode);
  }, [mode]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setState("failed");
      return;
    }

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const grid = host.clientWidth < 520 ? 64 : 96;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 10);
    camera.position.z = 2.05;

    const geometry = new THREE.InstancedBufferGeometry();
    const plane = new THREE.PlaneGeometry(1, 1);
    geometry.index = plane.index;
    geometry.setAttribute("position", plane.getAttribute("position"));
    geometry.setAttribute("uv", plane.getAttribute("uv"));

    const cells = new Float32Array(grid * grid * 2);
    const rands = new Float32Array(grid * grid);
    for (let y = 0; y < grid; y++) {
      for (let x = 0; x < grid; x++) {
        const i = y * grid + x;
        cells[i * 2] = (x + 0.5) / grid;
        cells[i * 2 + 1] = (y + 0.5) / grid;
        rands[i] = Math.random();
      }
    }
    geometry.setAttribute("aCell", new THREE.InstancedBufferAttribute(cells, 2));
    geometry.setAttribute("aRand", new THREE.InstancedBufferAttribute(rands, 1));
    geometry.instanceCount = grid * grid;

    const uniforms = {
      uTex: { value: null as THREE.Texture | null },
      uGrid: { value: grid },
      uFrom: { value: modeRef.current },
      uTo: { value: modeRef.current },
      uProgress: { value: 1 },
      uTime: { value: 0 },
      uDark: { value: 0 },
      uPointer: { value: new THREE.Vector2(9, 9) },
      uInk: { value: new THREE.Color() },
      uPaper: { value: new THREE.Color() },
      uAccent: { value: new THREE.Color() },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      alphaToCoverage: true,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.visible = false;
    const group = new THREE.Group();
    group.add(mesh);
    scene.add(group);

    const syncTheme = () => {
      uniforms.uDark.value = document.documentElement.classList.contains("dark")
        ? 1
        : 0;
      uniforms.uInk.value = cssColor("--ink");
      uniforms.uPaper.value = cssColor("--paper");
      uniforms.uAccent.value = cssColor("--accent");
    };
    syncTheme();
    const themeObserver = new MutationObserver(syncTheme);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 192;
      canvas.getContext("2d")!.drawImage(image, 0, 0, 192, 192);
      const texture = new THREE.CanvasTexture(canvas);
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;
      uniforms.uTex.value = texture;
      mesh.visible = true;
      setState("ready");
    };
    image.onerror = () => setState("failed");
    image.src = SRC;

    let transitionStart = -1;
    transitionRef.current = (to: number) => {
      if (to === uniforms.uTo.value) return;
      uniforms.uFrom.value = uniforms.uTo.value;
      uniforms.uTo.value = to;
      if (reduced) {
        uniforms.uProgress.value = 1;
      } else {
        uniforms.uProgress.value = 0;
        transitionStart = performance.now();
      }
    };

    const tilt = new THREE.Vector2();
    const tiltTarget = new THREE.Vector2();
    const canvasNdc = new THREE.Vector2(9, 9);
    const raycaster = new THREE.Raycaster();
    const inverse = new THREE.Matrix4();

    const onPointerMove = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      canvasNdc.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -(((event.clientY - rect.top) / rect.height) * 2 - 1)
      );
      tiltTarget.set(
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * 2 - 1
      );
    };
    const onPointerGone = () => {
      canvasNdc.set(9, 9);
      tiltTarget.set(0, 0);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") onPointerGone();
    };
    if (!reduced) {
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      document.documentElement.addEventListener("pointerleave", onPointerGone);
    }

    const resize = () => {
      const size = host.clientWidth;
      renderer.setSize(size, size, false);
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);

    let onScreen = true;
    const visibility = new IntersectionObserver(entries => {
      onScreen = entries[0].isIntersecting;
    });
    visibility.observe(host);

    let frame = 0;
    const started = performance.now();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (!onScreen || document.hidden) return;

      if (transitionStart >= 0) {
        const t = Math.min((now - transitionStart) / TRANSITION_MS, 1);
        uniforms.uProgress.value = t;
        if (t === 1) transitionStart = -1;
      }

      if (!reduced) {
        uniforms.uTime.value = (now - started) / 1000;
        tilt.lerp(tiltTarget, 0.06);
        group.rotation.y = tilt.x * 0.3;
        group.rotation.x = tilt.y * 0.2;
        group.updateMatrixWorld();

        if (Math.abs(canvasNdc.x) <= 1.2 && Math.abs(canvasNdc.y) <= 1.2) {
          raycaster.setFromCamera(canvasNdc, camera);
          inverse.copy(group.matrixWorld).invert();
          const ray = raycaster.ray.applyMatrix4(inverse);
          const t = -ray.origin.z / ray.direction.z;
          uniforms.uPointer.value.set(
            ray.origin.x + ray.direction.x * t,
            ray.origin.y + ray.direction.y * t
          );
        } else {
          uniforms.uPointer.value.set(9, 9);
        }
      }

      renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      document.documentElement.removeEventListener(
        "pointerleave",
        onPointerGone
      );
      themeObserver.disconnect();
      resizeObserver.disconnect();
      visibility.disconnect();
      transitionRef.current = undefined;
      uniforms.uTex.value?.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-hidden
      className={`portrait h-full w-full transition-opacity duration-700 ${
        state === "loading" ? "opacity-0" : "opacity-100"
      }`}
    >
      {state === "failed" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={SRC}
          alt=""
          className="h-full w-full object-cover grayscale contrast-125"
        />
      )}
    </div>
  );
}
