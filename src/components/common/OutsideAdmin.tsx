"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import SmoothScrollProvider from "@/components/common/SmoothScrollProvider";

const isAdmin = (pathname: string | null) => pathname === "/admin" || Boolean(pathname?.startsWith("/admin/"));

/** Renders site-only effects (e.g. the fluid cursor) everywhere except the admin panel. */
export function OutsideAdmin({ children }: { children: ReactNode }) {
  return isAdmin(usePathname()) ? null : <>{children}</>;
}

/** Lenis smooth scrolling on the site; plain native scrolling in the admin panel's forms. */
export function SmoothScrollOutsideAdmin({ children }: { children: ReactNode }) {
  return isAdmin(usePathname()) ? <>{children}</> : <SmoothScrollProvider>{children}</SmoothScrollProvider>;
}
