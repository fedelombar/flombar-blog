"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";

export function Logo() {
  const pathname = usePathname();
  const name = (
    <>
      <span className="mr-2 inline-block h-2 w-2 rounded-full bg-accent" />
      Federico Lombardozzi
    </>
  );
  return (
    <span className="whitespace-nowrap text-sm font-semibold tracking-tight md:text-base">
      {pathname === "/" ? (
        <span className="cursor-default">{name}</span>
      ) : (
        <Link href="/" className="transition-colors hover:text-accent">
          {name}
        </Link>
      )}
    </span>
  );
}
