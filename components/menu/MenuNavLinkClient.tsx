"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface MenuNavLinkClientProps {
  href: string;
  label: string;
}

export default function MenuNavLinkClient({ href, label }: MenuNavLinkClientProps) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(href + "/");

  return (
    <Link
      href={href}
      prefetch={true}
      className={cn(
        "relative px-4 py-3 text-sm font-semibold transition-colors duration-200 border-b-2 -mb-px",
        isActive
          ? "text-amber-700 border-amber-600"
          : "text-stone-500 border-transparent hover:text-stone-800 hover:border-stone-300"
      )}
    >
      {label}
    </Link>
  );
}
