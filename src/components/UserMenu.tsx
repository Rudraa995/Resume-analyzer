"use client";

import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export default function UserMenu() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const cleared = useRef(false);

  useEffect(() => {
    if (!isPending && !session && !cleared.current) {
      cleared.current = true;
      authClient.signOut().then(() => router.refresh());
    }
  }, [isPending, session, router]);

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/sign-in");
    router.refresh();
  }

  if (!session) {
    return (
      <div className="flex gap-2">
        <a href="/sign-in" className="text-sm underline">Sign in</a>
        <a href="/sign-up" className="text-sm underline">Sign up</a>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm">{session.user.name || session.user.email}</span>
      <button
        onClick={handleSignOut}
        className="px-3 py-2 rounded-md text-sm border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
      >
        Sign out
      </button>
    </div>
  );
}
