import { ThemeToggle } from "./theme-toggle";
import { Logo } from "./logo";
import Link from "next/link";

const link =
  "underline-offset-4 decoration-accent hover:underline hover:text-ink transition-colors";

export function Header() {
  return (
    <header className="flex items-center justify-between py-5 md:py-7">
      <Logo />

      <nav className="flex items-center gap-4 font-mono text-[11px] uppercase tracking-widest text-ink/60 md:gap-7">
        <Link href="/about" className={link}>
          About
        </Link>
        <a href="https://github.com/fedelombar" target="_blank" className={link}>
          GitHub
        </a>
        <a href="https://x.com/lombarrr" target="_blank" className={link}>
          X
        </a>
        <ThemeToggle />
      </nav>
    </header>
  );
}
