








"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Baby,
  Users,
  HeartHandshake,
  Syringe,
  LineChart,
  CalendarDays,
  FileBarChart,
  Settings,
  LogOut,
  Menu,
  X,
  UserCog,
  Stethoscope,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  ChevronDown,
  ChevronRight,
  GraduationCap,
  School,
  UserCheck,
  Search,
} from "lucide-react";
import {
  logout,
  refreshSession,
  SESSION_TTL,
  getSession,
} from "@/lib/auth";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: NavItem[];
};

type NavGroup = {
  title: string;
  items: NavItem[];
};

const topItems: NavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/warga-lacak", label: "Warga (Lacak NIK)", icon: Search },
];

const navGroups: NavGroup[] = [
  {
    title: "Pelayanan & Kesehatan",
    items: [
      {
        href: "#prasekolah",
        label: "Data Prasekolah",
        icon: Baby,
        children: [
          { href: "/admin/balita", label: "Data Balita", icon: Baby },
          { href: "/admin/tk", label: "Data TK / PAUD", icon: GraduationCap },
        ],
      },
      {
        href: "#sekolah",
        label: "Data Sekolah",
        icon: School,
        children: [
          { href: "/admin/praremaja", label: "Data Praremaja", icon: Users },
          { href: "/admin/remaja", label: "Data Remaja", icon: Users },
          { href: "/admin/sekolah", label: "Data Sekolah", icon: School },
        ],
      },
      { href: "/admin/dewasa", label: "Data Dewasa", icon: UserCheck },
      { href: "/admin/lansia", label: "Data Lansia", icon: Users },
      {
        href: "/admin/ibu",
        label: "Data Ibu",
        icon: HeartHandshake,
      },
      { href: "/admin/orang-tua", label: "Data Orang Tua", icon: Users },
      { href: "/admin/imunisasi", label: "Imunisasi", icon: Syringe },
      { href: "/admin/pertumbuhan", label: "Pertumbuhan", icon: LineChart },
      { href: "/admin/posyandu", label: "Jadwal Posyandu", icon: CalendarDays },
    ],
  },
  {
    title: "Manajemen",
    items: [
      { href: "/admin/petugas-posyandu", label: "Petugas Posyandu", icon: Stethoscope },
      { href: "/admin/pengguna-admin", label: "Pengguna Admin", icon: UserCog },
      { href: "/admin/laporan", label: "Laporan", icon: FileBarChart },
      { href: "/admin/pengaturan-stunting", label: "Pengaturan Stunting", icon: LineChart },
      { href: "/admin/pengaturan", label: "Setting Halaman Depan", icon: Settings },
    ],
  },
];


const petugasAllowed = new Set<string>([
  "/admin/dashboard",
  "/admin/warga-lacak",
  "/admin/balita",
  "/admin/tk",
  "/admin/ibu",
  "/admin/ibu-hamil",
  "/admin/ibu-menyusui",
  "/admin/orang-tua",
  "/admin/imunisasi",
  "/admin/pertumbuhan",
  "/admin/posyandu",
  "/admin/lansia",
  "/admin/dewasa",
  "/admin/praremaja",
  "/admin/remaja",
  "/admin/sekolah",
]);

export default function AdminShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title: string;
}) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState("");
  const [isPetugas, setIsPetugas] = useState(false);
  const [userName, setUserName] = useState("");
  const [dark, setDark] = useState(false);
  const [openSubs, setOpenSubs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    document.documentElement.classList.toggle("admin-dark", dark);
  }, [dark]);

  const toggleTheme = async () => {
    const next = !dark;
    setDark(next);
    try {
      const response = await fetch("/api/auth/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: next ? "dark" : "light" }),
      });
      if (!response.ok) throw new Error("Gagal menyimpan tema pengguna");
    } catch (error) {
      console.error("Gagal menyimpan tema pengguna", error);
      setDark(!next);
    }
  };

  const toggleSub = (key: string) => {
    setOpenSubs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  
  
  const visibleTopItems = topItems;
  const visibleGroups = isPetugas
    ? navGroups.filter((g) => g.title === "Pelayanan & Kesehatan")
    : navGroups;

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      refreshSession();
      clearTimeout(timer);
      timer = setTimeout(() => {
        logout();
        router.replace("/login");
      }, SESSION_TTL);
    };
    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];

    async function initializeSession() {
      try {
        const user = await getSession();
        if (!user) {
          router.replace("/login");
          return;
        }

        const role = user.role;
        if (cancelled) return;
        if (typeof role !== "string") {
          logout();
          router.replace("/login");
          return;
        }

        const petugas = role === "petugas_posyandu";
        setIsPetugas(petugas);
        setUserName(user.username || user.nama_lengkap || user.nama || "");

        try {
          const preferences = await fetch("/api/auth/preferences", {
            cache: "no-store",
          });
          if (!preferences.ok) {
            throw new Error("Gagal memuat tema pengguna");
          }
          const result = await preferences.json();
          if (cancelled) return;
          const isDark = result?.theme === "dark";
          setDark(isDark);
          document.documentElement.classList.toggle("admin-dark", isDark);
        } catch (error) {
          console.error("Gagal memuat tema pengguna", error);
        }

        if (petugas && !petugasAllowed.has(path)) {
          router.replace("/admin/dashboard");
          return;
        }

        setReady(true);
        events.forEach((event) => window.addEventListener(event, reset));
        reset();
      } catch (error) {
        console.error("Gagal memverifikasi sesi admin", error);
        logout();
        router.replace("/login");
      }
    }

    void initializeSession();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, reset));
    };
  }, [router, path]);

  useEffect(() => {
    setToday(
      new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    );
  }, []);

  if (!ready) return null;

  return (
    <div className='min-h-screen bg-slate-50'>
      <aside
        style={{ backgroundColor: "#104F17" }}
        className={`fixed inset-y-0 left-0 z-40 flex flex-col text-white shadow-xl transition-all duration-200 lg:rounded-tr-[2rem] ${collapsed ? "w-64 lg:w-[76px]" : "w-64"} ${open ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}>
        <div
          className={`flex h-16 items-center gap-2 ${collapsed ? "justify-center px-2" : "justify-between px-4"}`}>
          <Link
            href='/admin/dashboard'
            className='flex items-center gap-2'
            title='PosBunda'>
            <Image
              src='/logo.png'
              alt='PosBunda'
              width={32}
              height={32}
              className='rounded-lg bg-white p-1'
            />
            {!collapsed && (
              <span className='text-lg font-bold text-white'>PosBunda</span>
            )}
          </Link>

          {!collapsed && (
            <div className='flex items-center gap-1'>
              <button
                onClick={() => setCollapsed(true)}
                className='hidden rounded-lg p-1.5 hover:bg-white/15 lg:inline-flex'
                aria-label='Perkecil sidebar'
                title='Perkecil sidebar'>
                <PanelLeftClose className='h-5 w-5' />
              </button>
              <button
                onClick={() => setOpen(false)}
                className='rounded-lg p-1.5 hover:bg-white/15 lg:hidden'
                aria-label='Tutup'
                title='Tutup'>
                <X className='h-5 w-5' />
              </button>
            </div>
          )}
        </div>


        {collapsed && (
          <button
            onClick={() => setCollapsed(false)}
            className='mx-3 mt-3 hidden justify-center rounded-lg p-2 hover:bg-white/15 lg:flex'
            aria-label='Buka sidebar'
            title='Buka sidebar'>
            <PanelLeftOpen className='h-5 w-5' />
          </button>
        )}

        <nav className='flex-1 overflow-y-auto px-3 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
          {visibleTopItems.map(({ href, label, icon: Icon }) => {
            const active = path === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                title={collapsed ? label : undefined}
                className={`flex items-center gap-3 px-3 py-3 text-sm transition ${collapsed ? "justify-center" : ""} ${active ? "rounded-full bg-white font-semibold text-[#104F17]" : "text-white/90 hover:rounded-full hover:bg-white/10"}`}
                data-active={active ? "" : undefined}>
                <Icon className='h-4 w-4 shrink-0' />
                {!collapsed && <span>{label}</span>}
              </Link>
            );
          })}
          {visibleGroups.map((group) => (
            <div key={group.title} className='mb-2'>
              {!collapsed && (
                <div className='px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-white/60'>
                  {group.title}
                </div>
              )}
              {group.items.map((item) => {
                const { href, label, icon: Icon, children } = item;
                if (children && children.length > 0) {
                  const hasActiveChild = children.some((c) => path === c.href);
                  const isOpen = openSubs[href] ?? hasActiveChild;
                  return (
                    <div key={href} className='mb-0.5'>
                      <button
                        type='button'
                        onClick={() => {
                          if (collapsed) {
                            setCollapsed(false);
                            setOpenSubs((prev) => ({ ...prev, [href]: true }));
                          } else {
                            toggleSub(href);
                          }
                        }}
                        title={collapsed ? label : undefined}
                        className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-sm transition ${collapsed ? "justify-center" : ""} ${hasActiveChild ? "rounded-full bg-white/15 font-semibold text-white" : "text-white/90 hover:rounded-full hover:bg-white/10"}`} data-active={hasActiveChild ? "" : undefined}>
                        <span className='flex items-center gap-3'>
                          <Icon className='h-4 w-4 shrink-0' />
                          {!collapsed && <span>{label}</span>}
                        </span>
                        {!collapsed &&
                          (isOpen ? (
                            <ChevronDown className='h-4 w-4 shrink-0 text-white/70' />
                          ) : (
                            <ChevronRight className='h-4 w-4 shrink-0 text-white/70' />
                          ))}
                      </button>
                      {!collapsed && isOpen && (
                        <div className='ml-4 mt-1 space-y-0.5 border-l border-white/20 pl-2'>
                          {children.map((sub) => {
                            const SubIcon = sub.icon;
                            const active = path === sub.href;
                            return (
                              <Link
                                key={sub.href}
                                href={sub.href}
                                onClick={() => setOpen(false)}
                                className={`flex items-center gap-2.5 px-3 py-2 text-xs transition ${active ? "rounded-full bg-white font-semibold text-[#104F17]" : "text-white/85 hover:rounded-full hover:bg-white/10"}`} data-active={active ? "" : undefined}>
                                <SubIcon className='h-3.5 w-3.5 shrink-0' />
                                <span>{sub.label}</span>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                const active = path === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setOpen(false)}
                    title={collapsed ? label : undefined}
                    className={`flex items-center gap-3 px-3 py-3 text-sm transition ${collapsed ? "justify-center" : ""} ${active ? "rounded-full bg-white font-semibold text-[#104F17]" : "text-white/90 hover:rounded-full hover:bg-white/10"}`}
                data-active={active ? "" : undefined}>
                    <Icon className='h-4 w-4 shrink-0' />
                    {!collapsed && <span>{label}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
          <button
            onClick={() => {
              logout();
              router.push("/login");
            }}
            title={collapsed ? "Keluar" : undefined}
            className={`mt-4 flex w-full items-center gap-3 rounded-full px-3 py-3 text-sm text-white/90 transition hover:bg-white/10 ${collapsed ? "justify-center" : ""}`}>
            <LogOut className='h-4 w-4 shrink-0' />
            {!collapsed && <span>Keluar</span>}
          </button>
        </nav>
      </aside>

      <div
        className={`transition-all duration-200 ${collapsed ? "lg:pl-[76px]" : "lg:pl-64"}`}>
        <header className='sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-100 bg-white/80 px-4 backdrop-blur sm:px-6'>
          <div className='flex items-center gap-3'>
            <button
              className='rounded-lg p-2 hover:bg-slate-100 lg:hidden'
              onClick={() => setOpen(true)}
              aria-label='menu'>
              <Menu className='h-5 w-5' />
            </button>
            <h1 className='text-lg font-semibold text-slate-900'>{title}</h1>
          </div>
          <div className='flex items-center gap-3 text-sm'>
            <span className='hidden text-slate-500 sm:inline dark:text-slate-400'>
              Halo, {userName || "Admin"}
            </span>
            <button
              onClick={toggleTheme}
              aria-label='Ganti tema'
              title={dark ? "Mode Terang" : "Mode Gelap"}
              className='rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'>
              {dark ? <Sun className='h-5 w-5' /> : <Moon className='h-5 w-5' />}
            </button>
            <div className='grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#104F17] to-[#0c3d12] font-semibold text-white'>
              {(userName || "Admin").charAt(0).toUpperCase()}
            </div>
          </div>
        </header>
        <main className='p-4 sm:p-6'>{children}</main>
      </div>

      {open && (
        <div
          className='fixed inset-0 z-30 bg-slate-900/40 lg:hidden'
          onClick={() => setOpen(false)}
        />
      )}
    </div>
  );
}
