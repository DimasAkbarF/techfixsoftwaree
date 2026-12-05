"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { IconLogout } from "@tabler/icons-react";

export function AdminNavLogout({
  variant = "light",
  compact = false,
}: {
  variant?: "light" | "dark";
  compact?: boolean;
}) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await authClient.signOut();
      router.push("/admin/login");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  };

  const cls =
    variant === "dark"
      ? "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/15 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399] disabled:opacity-50"
      : "flex w-full cursor-pointer items-center gap-3 rounded-[var(--radius)] px-3 py-2 text-sm text-[var(--color-danger)] transition-colors hover:bg-[#FCE8E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] disabled:opacity-50";

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loggingOut}
      title={compact ? "Keluar Sesi" : undefined}
      aria-label={compact ? "Keluar Sesi" : undefined}
      className={`${cls} ${compact ? "justify-center px-0" : ""}`}
    >
      <IconLogout className="h-4 w-4 shrink-0" />
      {!compact && <span>{loggingOut ? "Keluar..." : "Keluar Sesi"}</span>}
    </button>
  );
}
