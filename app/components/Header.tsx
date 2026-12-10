'use client'

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers } from "lucide-react";
import { GithubIcon } from "@/app/components/icons/BrandIcons";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./ThemeToggle";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/calculator", label: "Calculator" },
  { href: "/houseSamplePage", label: "House view" },
];

export default function Header() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.replace(/\/$/, "").startsWith(href);

  return (
    <header className="sticky top-0 z-50 border-b bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-3 sm:gap-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Layers className="size-4" />
          </span>
          <span className="hidden sm:inline">WallU</span>
        </Link>

        <nav className="flex min-w-0 items-center gap-0.5 overflow-x-auto text-sm [scrollbar-width:none] sm:gap-1 print:hidden" aria-label="Main">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "rounded-md px-1.5 py-1.5 font-medium pointer-coarse:py-2.5 whitespace-nowrap text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:px-2.5",
                isActive(item.href) && "bg-accent text-foreground"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-0.5 sm:gap-1 print:hidden">
          <ThemeToggle />
          <Button variant="ghost" size="icon" className="size-8 sm:size-9 pointer-coarse:size-10" asChild>
            <a
              href="https://github.com/Kaloszer/WallUCalculator"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Source code on GitHub"
              title="Source code on GitHub"
            >
              <GithubIcon className="size-4" />
            </a>
          </Button>
        </div>
      </div>
    </header>
  );
}
