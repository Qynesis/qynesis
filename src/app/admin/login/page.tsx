import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/admin/login-form";
import { canSignIn, getSession } from "@/lib/cms/auth";

export const metadata: Metadata = {
  title: "Sign in · Qynesis admin",
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  // Already signed in? Go straight to the panel.
  if (await getSession().catch(() => null)) redirect("/admin");
  const ready = await canSignIn().catch(() => false);

  return (
    <main className="admin-ui grid min-h-dvh bg-neutral-950 text-neutral-950 lg:grid-cols-2">
      <div className="relative hidden items-end overflow-hidden p-12 text-white lg:flex">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(255,255,255,0.12),transparent_60%)]"
        />
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-qynesis.png" alt="Qynesis" className="h-12 w-auto" />
          <p className="mt-8 max-w-sm text-3xl leading-tight tracking-tight">
            Projects, client stories, AI models and companies, all in one place.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center bg-white px-6 py-16">
        <div className="w-full max-w-sm">
          <p className="font-mono text-[0.72rem] uppercase tracking-[0.2em] text-neutral-950/55">Qynesis admin</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Sign in</h1>
          <p className="mb-8 mt-3 text-neutral-950/60">Manage what the website shows.</p>

          <LoginForm canSignIn={ready} />

          <Link
            href="/"
            className="mt-8 inline-block text-sm font-semibold text-neutral-950/60 underline-offset-4 hover:text-neutral-950 hover:underline"
          >
            &larr; Back to the website
          </Link>
        </div>
      </div>
    </main>
  );
}
