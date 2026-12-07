"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const G = 10;
const TILE = 0.06;
const MAX_BUGS = 12;
const FAIL_AT = 45;

type Phase = "think" | "build" | "ship" | "failed";

type Hud = {
  phase: Phase;
  progress: number;
  shipped: number;
  squashed: number;
  playing: boolean;
};

type Cell = {
  h: number;
  target: number;
  tall: number;
  built: boolean;
  broken: boolean;
  fixAt: number;
  lift: number;
  delay: number;
  color: THREE.Color;
};

type Bug = {
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  t: number;
  steps: number;
  dying: number;
};

const PHASE_INDEX: Record<Phase, number> = {
  think: 0,
  build: 1,
  failed: 1,
  ship: 2,
};

const vertexShader = /* glsl */ `
  varying vec3 vColor;
  varying float vFace;

  void main() {
    vColor = instanceColor;
    vFace = normal.y > 0.5 ? 0.0 : (abs(normal.x) > 0.5 ? 0.24 : 0.46);
    gl_Position =
      projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uPaper;
  varying vec3 vColor;
  varying float vFace;

  void main() {
    gl_FragColor = vec4(mix(vColor, uPaper, vFace), 1.0);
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

export default function Game({
  onPhase,
}: {
  onPhase: (index: number) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const onPhaseRef = useRef(onPhase);
  onPhaseRef.current = onPhase;
  const [supported, setSupported] = useState(true);
  const [hud, setHud] = useState<Hud>({
    phase: "think",
    progress: 0,
    shipped: 0,
    squashed: 0,
    playing: false,
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setSupported(false);
      return;
    }

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const half = G * 0.74;
    const camera = new THREE.OrthographicCamera(
      -half,
      half,
      half,
      -half,
      0.1,
      100
    );
    camera.position.set(20, 16.5, 20);
    camera.lookAt(0, 0.9, 0);

    const uniforms = { uPaper: { value: new THREE.Color() } };
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
    });

    const box = new THREE.BoxGeometry(0.9, 1, 0.9);
    box.translate(0, 0.5, 0);
    const cellMesh = new THREE.InstancedMesh(box, material, G * G);
    const bugMesh = new THREE.InstancedMesh(box, material, MAX_BUGS);
    cellMesh.frustumCulled = false;
    bugMesh.frustumCulled = false;
    const white = new THREE.Color(1, 1, 1);
    for (let i = 0; i < G * G; i++) cellMesh.setColorAt(i, white);
    for (let i = 0; i < MAX_BUGS; i++) bugMesh.setColorAt(i, white);

    const group = new THREE.Group();
    group.add(cellMesh, bugMesh);
    scene.add(group);

    const ink = new THREE.Color();
    const tile = new THREE.Color();
    const accent = new THREE.Color();
    const syncTheme = () => {
      const paper = cssColor("--paper");
      ink.copy(cssColor("--ink"));
      accent.copy(cssColor("--accent"));
      tile.copy(paper).lerp(ink, 0.13);
      uniforms.uPaper.value = paper;
    };
    syncTheme();
    const themeObserver = new MutationObserver(syncTheme);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const cells: Cell[] = [];
    for (let i = 0; i < G * G; i++) {
      const x = i % G;
      const z = Math.floor(i / G);
      cells.push({
        h: 0,
        target: TILE,
        tall: 0.5 + Math.random() * 1.1,
        built: false,
        broken: false,
        fixAt: 0,
        lift: 0,
        delay: Math.hypot(x - G / 2 + 0.5, z - G / 2 + 0.5) * 0.07,
        color: tile.clone(),
      });
    }
    const bugs: Bug[] = [];

    let phase: Phase = "think";
    let phaseT = 0;
    let time = 0;
    let level = 1;
    let shipped = 0;
    let squashed = 0;
    let playing = false;
    let buildTimer = 0;
    let spawnTimer = 0;
    let breaks = 0;
    let hudKey = "";

    const cellAt = (x: number, z: number) => cells[z * G + x];

    const enter = (next: Phase) => {
      phase = next;
      phaseT = 0;
      onPhaseRef.current(PHASE_INDEX[next]);
      if (next === "think") {
        for (const cell of cells) {
          cell.built = false;
          cell.broken = false;
          cell.target = TILE;
          cell.h = 0;
          cell.lift = 0;
          cell.tall = 0.5 + Math.random() * 1.1;
        }
        bugs.length = 0;
      }
      if (next === "build") {
        buildTimer = 0;
        spawnTimer = 1.2;
        breaks = 0;
      }
      if (next === "ship") {
        shipped++;
        for (const bug of bugs) if (!bug.dying) bug.dying = 0.001;
      }
      if (next === "failed") {
        for (const cell of cells) cell.delay = Math.random() * 0.6;
      }
    };

    const spawnBug = () => {
      const side = Math.floor(Math.random() * 4);
      const along = Math.floor(Math.random() * G);
      const x = side === 0 ? 0 : side === 1 ? G - 1 : along;
      const z = side === 2 ? 0 : side === 3 ? G - 1 : along;
      bugs.push({ fromX: x, fromZ: z, toX: x, toZ: z, t: 1, steps: 0, dying: 0 });
    };

    const stepBug = (bug: Bug) => {
      const options = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]
        .map(([dx, dz]) => [bug.toX + dx, bug.toZ + dz])
        .filter(([x, z]) => x >= 0 && z >= 0 && x < G && z < G);
      const tasty = options.filter(([x, z]) => cellAt(x, z).built);
      const pool = tasty.length && Math.random() < 0.75 ? tasty : options;
      const [x, z] = pool[Math.floor(Math.random() * pool.length)];
      bug.fromX = bug.toX;
      bug.fromZ = bug.toZ;
      bug.toX = x;
      bug.toZ = z;
      bug.t = 0;
      bug.steps++;
    };

    const update = (dt: number) => {
      time += dt;
      phaseT += dt;

      if (phase === "think") {
        if (Math.random() < dt * 14) {
          cells[Math.floor(Math.random() * cells.length)].h = 0.34;
        }
        if (phaseT > 2.2) enter("build");
      }

      if (phase === "build") {
        const maxBugs = Math.min(MAX_BUGS, playing ? 1 + level : 1);
        const spawnEvery = playing ? Math.max(0.55, 2.4 - level * 0.35) : 3.6;
        const stepTime = playing ? Math.max(0.3, 0.56 - level * 0.04) : 0.6;

        buildTimer += dt;
        while (buildTimer > 0.075) {
          buildTimer -= 0.075;
          const open = cells.filter(cell => !cell.built && !cell.broken);
          if (open.length) {
            const cell = open[Math.floor(Math.random() * open.length)];
            cell.built = true;
            cell.target = cell.tall;
          }
        }

        spawnTimer += dt;
        if (spawnTimer > spawnEvery) {
          spawnTimer = 0;
          if (bugs.filter(bug => !bug.dying).length < maxBugs) spawnBug();
        }

        for (const bug of bugs) {
          if (bug.dying) continue;
          bug.t += dt / stepTime;
          if (bug.t < 1) continue;
          const cell = cellAt(bug.toX, bug.toZ);
          if (cell.built) {
            cell.built = false;
            cell.broken = true;
            cell.fixAt = time + 1;
            breaks++;
            cell.target = TILE;
          }
          if (!playing && bug.steps > 3) bug.dying = 0.001;
          else stepBug(bug);
        }

        let built = 0;
        for (const cell of cells) {
          if (cell.broken && time > cell.fixAt) cell.broken = false;
          if (cell.built) built++;
        }
        if (built === cells.length) enter("ship");
        else if (playing && breaks >= FAIL_AT) enter("failed");
      }

      if (phase === "ship") {
        for (const cell of cells) {
          const t = Math.max(0, phaseT - 0.35 - cell.delay);
          cell.lift = t * t * 26;
        }
        if (phaseT > 2.6) {
          if (playing) level++;
          enter("think");
        }
      }

      if (phase === "failed") {
        for (const cell of cells) {
          const t = Math.max(0, phaseT - cell.delay);
          cell.lift = -t * t * 22;
          cell.broken = true;
        }
        if (phaseT > 2) {
          level = 1;
          enter("think");
        }
      }

      for (let i = bugs.length - 1; i >= 0; i--) {
        if (!bugs[i].dying) continue;
        bugs[i].dying += dt * 4.5;
        if (bugs[i].dying >= 1) bugs.splice(i, 1);
      }
    };

    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const rotation = new THREE.Quaternion();
    const identity = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const offset = G / 2 - 0.5;

    const bugPosition = (bug: Bug, out: THREE.Vector3) => {
      const t = Math.min(bug.t, 1);
      const from = cellAt(bug.fromX, bug.fromZ).h;
      const to = cellAt(bug.toX, bug.toZ).h;
      return out.set(
        bug.fromX + (bug.toX - bug.fromX) * t - offset,
        from + (to - from) * t + Math.sin(Math.PI * t) * 0.9,
        bug.fromZ + (bug.toZ - bug.fromZ) * t - offset
      );
    };

    const draw = (dt: number) => {
      const ease = Math.min(1, dt * 11);
      cells.forEach((cell, i) => {
        cell.h += (cell.target - cell.h) * ease;
        const fade = Math.max(0, 1 - Math.abs(cell.lift) / 9);
        position.set((i % G) - offset, cell.lift, Math.floor(i / G) - offset);
        scale.set(fade, Math.max(cell.h, 0.001), fade);
        matrix.compose(position, identity, scale);
        cellMesh.setMatrixAt(i, matrix);
        cell.color.lerp(cell.broken ? accent : cell.built ? ink : tile, ease);
        cellMesh.setColorAt(i, cell.color);
      });
      cellMesh.instanceMatrix.needsUpdate = true;
      cellMesh.instanceColor!.needsUpdate = true;

      bugMesh.count = bugs.length;
      bugs.forEach((bug, i) => {
        bugPosition(bug, position);
        const squash = bug.dying;
        scale.set(0.66 + squash * 0.5, 0.6 * (1 - squash), 0.66 + squash * 0.5);
        rotation.setFromAxisAngle(up, Math.min(bug.t, 1) * Math.PI * 0.5);
        matrix.compose(position, rotation, scale);
        bugMesh.setMatrixAt(i, matrix);
        bugMesh.setColorAt(i, accent);
      });
      bugMesh.instanceMatrix.needsUpdate = true;
      bugMesh.instanceColor!.needsUpdate = true;

      const built = cells.filter(cell => cell.built).length;
      const next: Hud = {
        phase,
        progress: phase === "ship" ? 100 : Math.floor((built / cells.length) * 100),
        shipped,
        squashed,
        playing,
      };
      const key = Object.values(next).join("|");
      if (key !== hudKey) {
        hudKey = key;
        setHud(next);
      }

      renderer.render(scene, camera);
    };

    const projected = new THREE.Vector3();
    const onPointerDown = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      const reach = Math.max(34, (rect.width / G) * 0.8);
      let best: Bug | null = null;
      let bestDistance = reach;
      for (const bug of bugs) {
        if (bug.dying) continue;
        bugPosition(bug, projected).applyMatrix4(group.matrixWorld);
        projected.project(camera);
        const x = rect.left + ((projected.x + 1) / 2) * rect.width;
        const y = rect.top + ((1 - projected.y) / 2) * rect.height;
        const distance = Math.hypot(event.clientX - x, event.clientY - y);
        if (distance < bestDistance) {
          best = bug;
          bestDistance = distance;
        }
      }
      if (!best) return;
      best.dying = 0.001;
      squashed++;
      playing = true;
    };
    host.addEventListener("pointerdown", onPointerDown);

    let tilt = 0;
    let tiltTarget = 0;
    const onPointerMove = (event: PointerEvent) => {
      tiltTarget = (event.clientX / window.innerWidth) * 2 - 1;
    };
    if (!reduced) window.addEventListener("pointermove", onPointerMove);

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
    let last = performance.now();

    if (reduced) {
      for (const cell of cells) {
        cell.built = true;
        cell.target = cell.h = cell.tall;
      }
      phase = "ship";
      onPhaseRef.current(PHASE_INDEX.ship);
      const still = () => draw(1);
      still();
      themeObserver.disconnect();
      const stillObserver = new MutationObserver(() => {
        syncTheme();
        still();
      });
      stillObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });
      resizeObserver.disconnect();
      const stillResize = new ResizeObserver(() => {
        resize();
        still();
      });
      stillResize.observe(host);
      return () => {
        stillObserver.disconnect();
        stillResize.disconnect();
        visibility.disconnect();
        host.removeEventListener("pointerdown", onPointerDown);
        box.dispose();
        material.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    }

    onPhaseRef.current(PHASE_INDEX.think);
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!onScreen || document.hidden) return;
      tilt += (tiltTarget - tilt) * 0.05;
      group.rotation.y = tilt * 0.14;
      group.updateMatrixWorld();
      update(dt);
      draw(dt);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      host.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      visibility.disconnect();
      box.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const filled = Math.round(hud.progress / 10);
  const status =
    hud.phase === "think"
      ? "think"
      : hud.phase === "ship"
      ? `ship v${hud.shipped} ✓`
      : hud.phase === "failed"
      ? "build failed ✗"
      : `build ${"▮".repeat(filled)}${"▯".repeat(10 - filled)} ${hud.progress}%`;

  return (
    <div className="relative h-full w-full select-none font-mono text-[10px] uppercase tracking-widest text-ink/50 md:text-[11px]">
      <div
        ref={hostRef}
        aria-hidden
        className="game h-full w-full cursor-crosshair touch-manipulation"
      />
      {supported && (
        <>
          <p
            className={`pointer-events-none absolute left-5 top-2 md:left-0 ${
              hud.phase === "failed" ? "text-accent" : ""
            }`}
          >
            <span className="text-accent">&gt;</span> {status}
          </p>
          <p className="pointer-events-none absolute bottom-0 left-5 md:left-0">
            squashed <span className="text-ink">{hud.squashed}</span>
            <span className="mx-2">/</span>
            shipped <span className="text-ink">{hud.shipped}</span>
          </p>
          {!hud.playing && (
            <p className="pointer-events-none absolute bottom-0 right-5 text-accent md:right-6">
              squash the bugs
            </p>
          )}
        </>
      )}
    </div>
  );
}
