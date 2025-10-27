"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const links = [
  { href: "/new", label: "New Run" },
  { href: "/runs", label: "Runs" },
  { href: "/drafts", label: "Drafts" },
  { href: "/settings", label: "Settings" }
];

export function SideNav() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 border-r border-primary/20 bg-black/50 backdrop-blur-sm p-6 lg:block">
      <nav className="space-y-2">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "flex items-center rounded-md px-3 py-2 text-sm font-medium transition-all",
              pathname === link.href 
                ? "bg-gradient-to-r from-blue-500 to-purple-500 text-white glow-blue" 
                : "text-gray-400 hover:bg-primary/10 hover:text-blue-400"
            )}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
