import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { logout } from "@/app/admin/actions";
import { AdminNav } from "@/components/admin/nav";
import { requireAdmin } from "@/lib/cms/auth";

export const metadata: Metadata = {
  title: "Qynesis admin",
  robots: { index: false, follow: false },
};

/**
 * Checks the session before anything in the admin area renders: signed-out
 * visitors are sent to the login page. Pages and Server Actions check again
 * next to their own data, since a layout is not re-run on every navigation.
 */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const session = await requireAdmin();

  return (
    <div className="admin-ui min-h-dvh w-full bg-[#f4f4f2] text-neutral-950 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="flex flex-col gap-5 bg-neutral-950 p-4 text-white lg:sticky lg:top-0 lg:h-dvh lg:gap-8 lg:p-5">
        <div className="flex items-center justify-between">
          <Link href="/admin" aria-label="Qynesis admin, overview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-qynesis.png" alt="Qynesis" className="h-8 w-auto" />
          </Link>
          <span className="rounded-full border border-white/25 px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.16em]">
            Admin
          </span>
        </div>

        <AdminNav />

        <div className="flex items-center gap-2 lg:mt-auto lg:flex-col lg:items-stretch">
          <p className="hidden truncate text-xs text-white/50 lg:block">{session.email}</p>
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="flex h-10 flex-1 items-center lg:flex-none justify-center rounded-lg border border-white/25 px-3 text-sm font-semibold transition-colors hover:bg-white hover:text-neutral-950"
          >
            View site &#8599;
          </a>
          <form action={logout} className="flex-1">
            <button
              type="submit"
              className="h-10 w-full cursor-pointer rounded-lg bg-transparent px-3 text-sm font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <main className="min-w-0 px-4 py-8 sm:px-8 lg:px-12 lg:py-12">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
