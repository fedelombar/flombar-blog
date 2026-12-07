"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

const Game = dynamic(() => import("./game"), { ssr: false });

const WORDS = ["Think,", "Build,", "Ship."];

export function Hero() {
  const [phase, setPhase] = useState(0);

  return (
    <section className="relative flex flex-col md:min-h-[calc(100svh-5.5rem)] md:justify-end md:pb-10">
      <h1 className="sr-only">
        Federico Lombardozzi. Think, Build, and Ship.
      </h1>

      <div className="relative -mx-5 aspect-square md:absolute md:-right-6 md:top-0 md:mx-0 md:w-[min(58vw,86svh)]">
        <Game onPhase={setPhase} />
      </div>

      <div aria-hidden className="pointer-events-none relative z-10 mt-8 md:mt-0">
        {WORDS.map((word, index) => (
          <div
            key={word}
            data-active={phase === index}
            className="hero-word group flex items-start text-[23vw] font-extrabold leading-[0.84] tracking-[-0.055em] md:text-[clamp(5rem,min(14.5vw,23svh),15rem)]"
          >
            <span
              className="mr-3 mt-[0.9em] w-5 font-mono text-[10px] font-normal tracking-widest text-ink/50 group-data-[active=true]:text-accent md:mr-5 md:mt-[1.6em] md:text-[11px]"
              style={{ WebkitTextStroke: "0" }}
            >
              0{index + 1}
            </span>
            {word}
          </div>
        ))}
      </div>

      <p className="relative z-10 mt-8 max-w-md pl-8 text-lg leading-snug text-ink/80 md:mt-10 md:pl-10 md:text-xl">
        I&apos;m a SWE (i guess). I have a passion for building and
        collaborating with startups around the world.
      </p>
    </section>
  );
}
