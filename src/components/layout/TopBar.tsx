"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "HOME", match: (p: string) => p === "/" },
  { href: "/world", label: "WORLD", match: (p: string) => p.startsWith("/world") },
  { href: "/botanical", label: "BOTANICAL", match: (p: string) => p.startsWith("/botanical") },
  { href: "/blend", label: "BLEND LAB", match: (p: string) => p.startsWith("/blend") || p.startsWith("/result") },
  { href: "/archive", label: "ARCHIVE", match: (p: string) => p.startsWith("/archive") },
];

export function TopBar() {
  const pathname = usePathname();
  return (
    <header className="fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between bg-gradient-to-b from-void via-void/70 to-transparent px-4 sm:px-10">
      <Link href="/" className="flex h-full shrink-0 items-center">
        <Image src="/eon-logo.svg" alt="EON" width={48} height={20} className="h-auto w-[36.8px] sm:w-12" />
      </Link>
      <nav aria-label="주요 메뉴">
        <ul className="flex gap-3 sm:gap-10">
          {TABS.map((t) => {
            const active = t.match(pathname);
            return (
              <li key={t.href}>
                <Link
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  className={`group relative font-mono text-[11px] tracking-[0.2em] transition-colors ${
                    active ? "text-light" : "text-silver hover:text-light"
                  }`}
                >
                  {t.label}
                  <span
                    className={`absolute -bottom-2 left-0 h-px bg-light transition-all duration-500 ${
                      active ? "w-full" : "w-0 group-hover:w-full"
                    }`}
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
