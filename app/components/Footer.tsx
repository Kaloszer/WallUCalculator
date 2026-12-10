export default function Footer() {
  return (
    <footer className="border-t print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="max-w-prose text-pretty">
          U-values per ISO 6946, condensation per ISO 13788 (Glaser method). Results are estimates for design
          guidance, not a substitute for a certified calculation.
        </p>
        <p className="text-pretty sm:shrink-0">
          Built with{" "}
          <a className="underline underline-offset-4 hover:text-foreground" href="https://nextjs.org" target="_blank" rel="noopener noreferrer">
            Next.js
          </a>
          ,{" "}
          <a className="underline underline-offset-4 hover:text-foreground" href="https://ui.shadcn.com" target="_blank" rel="noopener noreferrer">
            shadcn/ui
          </a>{" "}
          and{" "}
          <a className="underline underline-offset-4 hover:text-foreground" href="https://bun.sh" target="_blank" rel="noopener noreferrer">
            Bun
          </a>
        </p>
      </div>
    </footer>
  );
}
