"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";

type SortKey = "date" | "views";

const fetcher = (url: string) => fetch(url).then(res => res.json());

export function Posts({ posts: initialPosts }) {
  const [sort, setSort] = useState<SortKey>("date");
  const { data: posts } = useSWR("/api/posts", fetcher, {
    fallbackData: initialPosts,
    refreshInterval: 5000,
  });

  const sorted = useMemo(
    () =>
      [...posts].sort((a, b) =>
        sort === "date"
          ? new Date(b.date).getTime() - new Date(a.date).getTime()
          : b.views - a.views
      ),
    [posts, sort]
  );

  return (
    <section className="mt-20 md:mt-28">
      <header className="flex items-end justify-between pb-4 font-mono text-[11px] uppercase tracking-widest text-ink/50">
        <h2>
          Writing <span className="text-accent">({posts.length})</span>
        </h2>
        <div className="flex gap-4">
          {(["date", "views"] as const).map(key => (
            <button
              key={key}
              onClick={() => setSort(key)}
              aria-pressed={sort === key}
              className="uppercase tracking-widest underline-offset-4 decoration-accent transition-colors hover:text-ink aria-pressed:text-ink aria-pressed:underline"
            >
              {key}
            </button>
          ))}
        </div>
      </header>

      <ul className="border-b border-ink/15">
        {sorted.map(post => (
          <li key={post.id} className="border-t border-ink/15">
            <Link
              href={`/${new Date(post.date).getFullYear()}/${post.id}`}
              className="group grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-2 py-6 md:grid-cols-[9rem_1fr_auto] md:py-8"
            >
              <span className="col-span-2 font-mono text-[11px] uppercase tracking-widest text-ink/50 md:col-span-1">
                {post.date}
              </span>
              <span className="text-2xl font-semibold leading-[1.05] tracking-tight transition-transform duration-300 group-hover:translate-x-2 group-hover:text-accent md:text-5xl">
                {post.title}
              </span>
              <span className="self-end whitespace-nowrap font-mono text-[11px] uppercase tracking-widest text-ink/50 md:self-auto">
                <span className="text-ink">{post.viewsFormatted}</span> views
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
