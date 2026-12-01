"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBook, IconCalendar, IconCart, IconDice, IconPlus } from "./icons";

const TABS = [
  { href: "/", label: "Recettes", Icon: IconBook },
  { href: "/ce-soir", label: "Ce soir", Icon: IconDice },
  { href: "/ajouter", label: "Ajouter", Icon: IconPlus },
  { href: "/semaine", label: "Semaine", Icon: IconCalendar },
  { href: "/courses", label: "Courses", Icon: IconCart },
];

export function BottomNav() {
  const pathname = usePathname();
  if (pathname.startsWith("/connexion")) return null;
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur-md">
      <ul className="mx-auto flex max-w-xl items-end justify-around px-2 pt-1.5">
        {TABS.map(({ href, label, Icon }) => {
          const active = href === "/" ? pathname === "/" || pathname.startsWith("/recette") : pathname.startsWith(href);
          if (href === "/ajouter") {
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-label="Ajouter une recette"
                  className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-leaf text-white shadow-lg shadow-leaf/30 ring-4 ring-white active:scale-95"
                >
                  <IconPlus size={28} strokeWidth={2.5} />
                </Link>
              </li>
            );
          }
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex w-16 flex-col items-center gap-1 py-1 text-[11px] font-bold ${active ? "text-leaf" : "text-muted"}`}
              >
                <span className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${active ? "bg-lime-soft" : ""}`}>
                  <Icon size={21} strokeWidth={active ? 2.4 : 2} />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
