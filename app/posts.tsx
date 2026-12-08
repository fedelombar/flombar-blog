"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Suspense } from "react";
import useSWR from "swr";

type SortSetting = ["date" | "views", "desc" | "asc"];

const fetcher = (url: string) => fetch(url).then(res => res.json());

export function Posts({ posts: initialPosts }) {
  const [sort, setSort] = useState<SortSetting>(["date", "desc"]);
  const { data: posts } = useSWR("/api/posts", fetcher, {
    fallbackData: initialPosts,
    refreshInterval: 5000,
  });

  function sortDate() {
    setSort(sort => [
      "date",
      sort[0] !== "date" || sort[1] === "asc" ? "desc" : "asc",
    ]);
  }

  function sortViews() {
    setSort(sort => [
      sort[0] === "views" && sort[1] === "asc" ? "date" : "views",
      sort[0] !== "views" ? "desc" : sort[1] === "asc" ? "desc" : "asc",
    ]);
  }

  return (
    <Suspense fallback={null}>
      <main className="max-w-2xl font-mono m-auto mb-10 text-sm">
        <header className="text-gray-400 dark:text-gray-500 flex items-center text-xs border-b border-gray-200/80 dark:border-white/10 mb-1">
          <button
            onClick={sortDate}
            className={`w-14 h-9 text-left transition-colors hover:text-gray-700 dark:hover:text-gray-300 ${
              sort[0] === "date" && sort[1] !== "desc"
                ? "text-gray-700 dark:text-gray-400"
                : ""
            }`}
          >
            date
            {sort[0] === "date" && sort[1] === "asc" && "↑"}
          </button>
          <span className="grow">title</span>
          <button
            onClick={sortViews}
            className={`
                  h-9
                  pl-4
                  transition-colors hover:text-gray-700 dark:hover:text-gray-300
                  ${
                    sort[0] === "views"
                      ? "text-gray-700 dark:text-gray-400"
                      : ""
                  }
                `}
          >
            views
            {sort[0] === "views" ? (sort[1] === "asc" ? "↑" : "↓") : ""}
          </button>
        </header>

        <List posts={posts} sort={sort} />
      </main>
    </Suspense>
  );
}

function List({ posts, sort }) {
  // sort can be ["date", "desc"] or ["views", "desc"] for example
  const sortedPosts = useMemo(() => {
    const [sortKey, sortDirection] = sort;
    return [...posts].sort((a, b) => {
      if (sortKey === "date") {
        return sortDirection === "desc"
          ? new Date(b.date).getTime() - new Date(a.date).getTime()
          : new Date(a.date).getTime() - new Date(b.date).getTime();
      } else {
        return sortDirection === "desc" ? b.views - a.views : a.views - b.views;
      }
    });
  }, [posts, sort]);

  return (
    <ul>
      {sortedPosts.map((post, i: number) => {
        const year = getYear(post.date);
        const firstOfYear =
          !sortedPosts[i - 1] || getYear(sortedPosts[i - 1].date) !== year;

        return (
          <li
            key={post.id}
            className={`border-gray-200/80 dark:border-white/10 ${
              firstOfYear && i > 0 ? "border-t" : ""
            }`}
          >
            <Link
              href={`/${new Date(post.date).getFullYear()}/${post.id}`}
              className="group flex items-center -mx-3 px-3 py-3 rounded-lg transition-[background-color] hover:bg-gray-100 dark:hover:bg-white/5 active:bg-gray-200 dark:active:bg-white/10"
            >
              <span className="w-14 shrink-0 self-start text-gray-400 dark:text-gray-500 tabular-nums">
                {firstOfYear ? year : ""}
              </span>

              <span className="grow dark:text-gray-100">{post.title}</span>

              <span className="pl-4 text-gray-400 dark:text-gray-500 text-xs tabular-nums transition-colors group-hover:text-gray-700 dark:group-hover:text-gray-300">
                {post.viewsFormatted}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function getYear(date: string) {
  return new Date(date).getFullYear();
}
