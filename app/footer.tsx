export function Footer() {
  const link =
    "underline-offset-4 decoration-accent hover:underline hover:text-ink transition-colors";
  return (
    <footer className="mt-16 flex justify-between border-t border-ink/15 py-6 font-mono text-[11px] uppercase tracking-widest text-ink/50">
      <div>
        Federico Lombardozzi (
        <a target="_blank" href="https://x.com/lombarrr" className={link}>
          @lombarrr
        </a>
        )
      </div>
      <a target="_blank" href="https://faneando.com" className={link}>
        Surprise
      </a>
    </footer>
  );
}
