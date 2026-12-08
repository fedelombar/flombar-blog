"use client";

import { useState } from "react";

// The player iframe only loads after a click; until then the page shows a
// poster image with a play button.
export default function VideoEmbed({
  src,
  poster,
  title = "Video",
  style: customStyle = {},
}: {
  src: string;
  poster?: string;
  title?: string;
  style?: React.CSSProperties;
}) {
  const [playing, setPlaying] = useState(false);

  return (
    <div
      className="relative mb-8 overflow-hidden rounded-lg bg-black"
      style={{ aspectRatio: "16 / 9", ...customStyle }}
    >
      {playing ? (
        <iframe
          src={`${src}${src.includes("?") ? "&" : "?"}autoplay=1`}
          title={title}
          allow="autoplay; fullscreen"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      ) : (
        <button
          type="button"
          aria-label={`Play ${title}`}
          onClick={() => setPlaying(true)}
          className="group absolute inset-0 h-full w-full"
        >
          {poster && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={poster}
              alt=""
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-white transition-transform group-hover:scale-110">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
