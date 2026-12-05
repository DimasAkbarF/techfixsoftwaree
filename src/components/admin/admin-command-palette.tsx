"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  IconSearch,
  IconPlus,
  IconDashboard,
  IconUsers,
  IconMessageCircle,
  IconTool,
  IconBrandAndroid,
  IconArticle,
  IconStar,
  IconSettings,
  IconExternalLink,
  IconLoader2,
} from "@tabler/icons-react";
import { getTicketCode } from "@/lib/service-receipt";

interface CommandItem {
  id: string;
  label: string;
  subtitle?: string;
  group: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
}

interface GlobalSearchResult {
  leads: Array<{
    id: string;
    name: string;
    phone: string | null;
    deviceType: string;
    status: string;
    refCode: string | null;
  }>;
  chats: Array<{
    id: string;
    shortCode: string;
    customerName: string;
    customerPhone: string | null;
    status: string;
  }>;
  services: Array<{
    id: string;
    name: string;
    slug: string;
    isPublished: boolean;
  }>;
  articles: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
  }>;
}

interface AdminCommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpenManualOrder: () => void;
  unreadChatsCount: number;
}

export function AdminCommandPalette({
  open,
  onClose,
  onOpenManualOrder,
  unreadChatsCount,
}: AdminCommandPaletteProps) {
  const router = useRouter();
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [query, setQuery] = React.useState("");
  const [selectedIdx, setSelectedIdx] = React.useState(0);
  const [searching, setSearching] = React.useState(false);
  const [liveData, setLiveData] = React.useState<GlobalSearchResult | null>(null);

  const navigate = React.useCallback(
    (href: string) => {
      onClose();
      router.push(href);
    },
    [onClose, router]
  );

  const staticItems = React.useMemo<CommandItem[]>(
    () => [
      {
        id: "new-order",
        label: "Input Order Manual (Fallback)",
        group: "Aksi Cepat",
        keywords: "order wa manual fallback lead baru omzet catat",
        icon: IconPlus,
        action: () => {
          onClose();
          onOpenManualOrder();
        },
      },
      {
        id: "new-service",
        label: "Tambah Layanan Baru",
        group: "Aksi Cepat",
        keywords: "tambah layanan servis katalog",
        icon: IconTool,
        action: () => navigate("/admin/services/new"),
      },
      {
        id: "new-article",
        label: "Tulis Artikel SEO Baru",
        group: "Aksi Cepat",
        keywords: "tulis artikel blog panduan seo",
        icon: IconArticle,
        action: () => navigate("/admin/articles/new"),
      },
      {
        id: "nav-dashboard",
        label: "Dashboard Operasional",
        group: "Navigasi",
        keywords: "dashboard ringkasan omzet grafik",
        icon: IconDashboard,
        action: () => navigate("/admin"),
      },
      {
        id: "nav-leads",
        label: "Manajemen Leads & Order",
        group: "Navigasi",
        keywords: "leads pelanggan order status wa kanban antrean",
        icon: IconUsers,
        action: () => navigate("/admin/leads"),
      },
      {
        id: "nav-leads-today",
        label: "Agenda Follow-up Hari Ini",
        group: "Navigasi",
        keywords: "agenda hari ini today jadwal follow up leads",
        icon: IconUsers,
        action: () => navigate("/admin/leads?today=1"),
      },
      {
        id: "nav-chats",
        label:
          unreadChatsCount > 0
            ? `Inbox Live Chat CS (${unreadChatsCount} unread)`
            : "Inbox Live Chat CS",
        group: "Navigasi",
        keywords: "live chat cs inbox pesan",
        icon: IconMessageCircle,
        action: () => navigate("/admin/chats"),
      },
      {
        id: "nav-services",
        label: "Katalog Layanan",
        group: "Navigasi",
        keywords: "layanan root unbrick frp downgrade",
        icon: IconTool,
        action: () => navigate("/admin/services"),
      },
      {
        id: "nav-roms",
        label: "Daftar Custom ROM",
        group: "Navigasi",
        keywords: "custom rom lineageos pixelos",
        icon: IconBrandAndroid,
        action: () => navigate("/admin/roms"),
      },
      {
        id: "nav-articles",
        label: "Artikel & Panduan SEO",
        group: "Navigasi",
        keywords: "artikel panduan konten seo",
        icon: IconArticle,
        action: () => navigate("/admin/articles"),
      },
      {
        id: "nav-testimonials",
        label: "Testimoni Pelanggan",
        group: "Navigasi",
        keywords: "testimoni ulasan review",
        icon: IconStar,
        action: () => navigate("/admin/testimonials"),
      },
      {
        id: "nav-settings",
        label: "Pengaturan Situs, Template & Keamanan",
        group: "Navigasi",
        keywords: "pengaturan setting whatsapp harga template cs keamanan",
        icon: IconSettings,
        action: () => navigate("/admin/settings"),
      },
      {
        id: "open-public",
        label: "Buka Website Publik (Tab Baru)",
        group: "Tautan",
        keywords: "web publik homepage live",
        icon: IconExternalLink,
        action: () => {
          onClose();
          window.open("/", "_blank", "noopener,noreferrer");
        },
      },
    ],
    [navigate, onClose, onOpenManualOrder, unreadChatsCount]
  );

  // Pencarian live ke database saat query >= 2 karakter (debounce 200ms)
  React.useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setLiveData(null);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/v1/admin/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) {
          setLiveData(null);
          return;
        }
        const payload = (await res.json()) as {
          success?: boolean;
          data?: GlobalSearchResult;
        };
        if (payload.success && payload.data) {
          setLiveData(payload.data);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setLiveData(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  const liveItems = React.useMemo<CommandItem[]>(() => {
    if (!liveData || query.trim().length < 2) return [];
    const results: CommandItem[] = [];

    for (const lead of liveData.leads) {
      const parts = [
        lead.deviceType,
        lead.phone || lead.refCode || "Tanpa WA",
        `#${getTicketCode(lead.id)}`,
        lead.status,
      ];
      results.push({
        id: `lead-${lead.id}`,
        label: lead.name,
        subtitle: parts.join(" · "),
        group: "Lead",
        keywords: "",
        icon: IconUsers,
        action: () => navigate(`/admin/leads?lead=${lead.id}`),
      });
    }

    for (const chat of liveData.chats) {
      const parts = [
        `#${chat.shortCode}`,
        chat.customerPhone || "Web Live Chat",
        chat.status === "OPEN" ? "Aktif" : "Ditutup",
      ];
      results.push({
        id: `chat-${chat.id}`,
        label: chat.customerName,
        subtitle: parts.join(" · "),
        group: "Live Chat",
        keywords: "",
        icon: IconMessageCircle,
        action: () => navigate(`/admin/chats?session=${chat.id}`),
      });
    }

    for (const svc of liveData.services) {
      results.push({
        id: `svc-${svc.id}`,
        label: svc.name,
        subtitle: `/layanan/${svc.slug} · ${svc.isPublished ? "Publik" : "Draft"}`,
        group: "Layanan",
        keywords: "",
        icon: IconTool,
        action: () => navigate(`/admin/services/${svc.id}/edit`),
      });
    }

    for (const art of liveData.articles) {
      results.push({
        id: `art-${art.id}`,
        label: art.title,
        subtitle: `/artikel/${art.slug} · ${art.status}`,
        group: "Artikel",
        keywords: "",
        icon: IconArticle,
        action: () => navigate(`/admin/articles/${art.id}/edit`),
      });
    }

    return results;
  }, [liveData, navigate, query]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return staticItems;
    const matchedStatic = staticItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
    return [...liveItems, ...matchedStatic];
  }, [liveItems, query, staticItems]);

  React.useEffect(() => {
    setSelectedIdx(0);
  }, [query, open, liveItems.length]);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setQuery("");
      setLiveData(null);
      dialog.showModal();
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Safari fallback for closedby="any"
  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (filtered.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIdx((i) => (i + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIdx((i) => (i - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      filtered[selectedIdx]?.action();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-label="Command Palette Admin"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        onClose();
      }}
      className="m-auto mt-20 w-[calc(100%-2rem)] max-w-lg rounded-xl border border-slate-200 bg-white p-0 text-[#0b1220] shadow-2xl"
    >
      <div className="flex items-center gap-2.5 border-b border-slate-200 bg-white px-4 py-3">
        {searching ? (
          <IconLoader2 className="h-4 w-4 shrink-0 animate-spin text-[#0d9488]" />
        ) : (
          <IconSearch className="h-4 w-4 shrink-0 text-[#0d9488]" />
        )}
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Cari nama pelanggan, WA, kode tiket, chat, layanan, atau menu..."
          className="w-full bg-white text-xs text-[#0b1220] placeholder:text-slate-400 focus:outline-none"
        />
        <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
          ESC
        </kbd>
      </div>

      <ul className="max-h-96 overflow-y-auto bg-white p-2 text-xs">
        {filtered.length === 0 ? (
          <li className="px-3 py-6 text-center text-slate-400">
            {searching ? "Mencari di database..." : "Tidak ada data atau perintah yang cocok."}
          </li>
        ) : (
          filtered.map((item, idx) => {
            const Icon = item.icon;
            const active = idx === selectedIdx;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={item.action}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors ${
                    active
                      ? "bg-teal-50 text-[#0b1220] font-semibold"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-[#0d9488]" : "text-slate-400"
                      }`}
                    />
                    <span className="min-w-0">
                      <span className="block truncate">{item.label}</span>
                      {item.subtitle && (
                        <span className="block truncate font-mono text-[10px] font-normal text-slate-500">
                          {item.subtitle}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                    {item.group}
                  </span>
                </button>
              </li>
            );
          })
        )}
      </ul>
    </dialog>
  );
}
