"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/new", label: "New Run" },
  { href: "/runs", label: "Runs" },
  { href: "/drafts", label: "Drafts" },
  { href: "/settings", label: "Settings" }
];

export function SideNav() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 border-r bg-background/80 p-6 lg:block">
      <nav className="space-y-2">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors",
              pathname === link.href ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
