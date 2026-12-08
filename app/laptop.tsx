"use client";

import { useEffect, useRef, useState } from "react";

type Line = { text: string; typed?: boolean };

const SCRIPT: Line[] = [
  { text: "whoami", typed: true },
  { text: "federico lombardozzi, swe (i guess)" },
  { text: "cat now.txt", typed: true },
  { text: "building with startups around the world" },
  { text: "git push origin main", typed: true },
  { text: "✓ shipped" },
];

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Decorative laptop under the post list: the lid opens when it scrolls into
// view, then a terminal types a short loop.
export function Laptop() {
  const scene = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const el = scene.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      setOpen(true);
      setLines(SCRIPT);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setOpen(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open || still) return;
    let cancelled = false;

    async function run() {
      await sleep(1500);
      while (!cancelled) {
        const done: Line[] = [];
        for (const line of SCRIPT) {
          if (line.typed) {
            for (let i = 0; i <= line.text.length; i++) {
              if (cancelled) return;
              setLines([...done, { text: line.text.slice(0, i), typed: true }]);
              await sleep(45 + Math.random() * 60);
            }
            await sleep(350);
          }
          done.push(line);
          if (cancelled) return;
          setLines([...done]);
          await sleep(line.typed ? 150 : 700);
        }
        setLines([...done, { text: "", typed: true }]);
        await sleep(4200);
      }
    }
    run();

    return () => {
      cancelled = true;
    };
  }, [open, still]);

  useEffect(() => {
    const el = scene.current;
    if (!el || still || !window.matchMedia("(hover: hover)").matches) return;

    function onMove(event: PointerEvent) {
      const x = event.clientX / window.innerWidth - 0.5;
      el!.style.setProperty("--turn", `${(x * 14).toFixed(2)}deg`);
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [still]);

  const last = lines.length - 1;

  return (
    <div
      ref={scene}
      aria-hidden="true"
      className={`laptop-scene ${open ? "is-open" : ""} ${
        still ? "is-still" : ""
      }`}
    >
      <div className="laptop">
        <div className="laptop-lid">
          <div className="laptop-screen">
            <div className="laptop-term">
              {lines.map((line, i) => (
                <div key={i} className={line.typed ? "" : "laptop-out"}>
                  {line.typed && <span className="laptop-prompt">~ $ </span>}
                  {line.text}
                  {i === last && line.typed && (
                    <span className="laptop-caret" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="laptop-base">
          <div className="laptop-keys" />
          <div className="laptop-pad" />
          <div className="laptop-lip" />
        </div>
      </div>
      <div className="laptop-shadow" />
    </div>
  );
}
