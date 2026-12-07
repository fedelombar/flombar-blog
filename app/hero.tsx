"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const Portrait = dynamic(() => import("./portrait"), { ssr: false });

const MODES = [
  { word: "Think,", label: "contour" },
  { word: "Build,", label: "blocks" },
  { word: "Ship.", label: "halftone" },
];

const CYCLE_MS = 4600;

export function Hero() {
  const [mode, setMode] = useState(0);
  const held = useRef(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      if (!held.current && !document.hidden) {
        setMode(current => (current + 1) % MODES.length);
      }
    }, CYCLE_MS);
    return () => clearInterval(id);
  }, []);

  const pick = (index: number) => {
    held.current = true;
    setMode(index);
  };

  return (
    <section className="relative flex flex-col md:min-h-[calc(100svh-5.5rem)] md:justify-end md:pb-10">
      <h1 className="sr-only">
        Federico Lombardozzi. Think, Build, and Ship.
      </h1>

      <div className="relative -mx-5 aspect-square md:absolute md:-right-6 md:top-0 md:mx-0 md:w-[min(58vw,86svh)]">
        <Portrait mode={mode} />
        <p className="absolute -bottom-4 right-5 font-mono text-[10px] uppercase tracking-widest text-ink/50 md:bottom-0 md:right-6">
          fig. 0{mode + 1} / {MODES[mode].label}
        </p>
      </div>

      <div
        className="relative z-10 mt-8 md:mt-0"
        onMouseLeave={() => (held.current = false)}
      >
        {MODES.map((item, index) => (
          <button
            key={item.word}
            type="button"
            aria-pressed={mode === index}
            onMouseEnter={() => pick(index)}
            onFocus={() => pick(index)}
            onClick={() => pick(index)}
            className="hero-word group flex items-start text-left text-[23vw] font-extrabold leading-[0.84] tracking-[-0.055em] outline-none md:text-[clamp(6rem,14.5vw,15rem)]"
          >
            <span
              className="mr-3 mt-[0.9em] w-5 font-mono text-[10px] font-normal tracking-widest text-ink/50 group-aria-pressed:text-accent md:mr-5 md:mt-[1.6em] md:text-[11px]"
              style={{ WebkitTextStroke: "0" }}
            >
              0{index + 1}
            </span>
            {item.word}
          </button>
        ))}
      </div>

      <p className="relative z-10 mt-8 max-w-md pl-8 text-lg leading-snug text-ink/80 md:mt-10 md:pl-10 md:text-xl">
        I&apos;m a SWE (i guess). I have a passion for building and
        collaborating with startups around the world.
      </p>
    </section>
  );
}
