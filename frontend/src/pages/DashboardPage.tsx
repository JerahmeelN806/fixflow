import { useEffect, useRef, useState } from "react";
import {
  Archive,
  Bell,
  Box,
  ChevronDown,
  ChevronRight,
  CircleUserRound,
  ClipboardList,
  Gauge,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PackagePlus,
  Plus,
  Search,
  Settings,
  Store,
  Sun,
  UserPlus,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { queryClient } from "../lib/query-client";
import { useMe } from "../features/auth/auth";
import { Button, Logo } from "../components/ui";

const navigation = [
  ["Dashboard", LayoutDashboard],
  ["Repairs", Wrench],
  ["Customers", CircleUserRound],
  ["Technicians", Users],
  ["Inventory", Archive],
  ["Invoices", ClipboardList],
  ["Payments", Store],
  ["Analytics", Gauge],
  ["Notifications", Bell],
  ["Settings", Settings],
] as const;
const stats = [
  [Wrench, "All time", "Total repairs", "0", "No repairs yet"],
  [ClipboardList, "Active", "In progress", "0", "Nothing on the bench"],
  [PackagePlus, "Waiting", "Ready for pickup", "0", "Nothing waiting"],
  [Store, "Payments", "Revenue", "0.00", "No payments yet"],
] as const;
const quickActions = [
  [CircleUserRound, "Add customer"],
  [Plus, "New repair"],
  [Box, "Add inventory item"],
  [UserPlus, "Invite team member"],
] as const;
const tasks = [
  "Add your first customer",
  "Create your first repair",
  "Invite your team",
  "Add inventory items",
];
const tooltip = (label: string) => (
  <span className="tooltip left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap">
    {label}
  </span>
);
const titleCase = (value?: string) =>
  value ? `${value[0]}${value.slice(1).toLowerCase()}` : "";

export function RepairRow() {
  return (
    <div className="flex items-center border-t border-border p-5">
      <div className="w-20 text-xs text-slate">
        NOV 06
        <br />
        2026
      </div>
      <span className="grid h-10 w-10 place-items-center rounded-full bg-canvas">
        <Wrench size={18} />
      </span>
      <div className="ml-4">
        <p className="font-medium">Repair title</p>
        <p className="text-sm text-slate">Device and customer</p>
      </div>
      <ChevronRight className="ml-auto text-slate" />
    </div>
  );
}

function MobileDashboard({
  businessName,
  firstName,
  greeting,
  date,
  hour,
  onSignOut,
  showChecklist,
  onDismissChecklist,
}: {
  businessName?: string;
  firstName: string;
  greeting: string;
  date: string;
  hour: number;
  onSignOut: () => void;
  showChecklist: boolean;
  onDismissChecklist: () => void;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [toast, setToast] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const showComingSoon = () => setToast(true);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(false), 2000);
    return () => window.clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreOpen(false);
      if (event.key !== "Tab") return;
      const focusable = sheetRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    sheetRef.current?.querySelector<HTMLElement>("button")?.focus();
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  const moreItems = [
    [Users, "Technicians"],
    [ClipboardList, "Invoices"],
    [Store, "Payments"],
    [Gauge, "Analytics"],
    [Bell, "Notifications"],
    [Settings, "Settings"],
  ] as const;
  const mobileTabs = [
    [Wrench, "Repairs"],
    [CircleUserRound, "Customers"],
    [Archive, "Inventory"],
  ] as const;

  return (
    <main className="mobile-dashboard min-h-[100dvh] bg-canvas pb-[calc(80px+env(safe-area-inset-bottom))] md:hidden">
      <header className="mobile-topbar sticky top-0 z-20 flex h-[calc(64px+env(safe-area-inset-top))] items-end border-b border-border bg-white px-4 pb-3 pt-[env(safe-area-inset-top)]">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-lime text-graphite"><Wrench size={20} strokeWidth={1.75} /></span>
          <div className="min-w-0"><p className="font-heading text-lg font-bold leading-5">FixFlow</p><p className="text-xs text-slate">Repair management</p></div>
        </div>
        <button className="mobile-icon-button" aria-label="Sign out" onClick={onSignOut}><LogOut size={20} strokeWidth={1.75} /></button>
      </header>
      <div className="space-y-4 p-4">
        <section className="workbench-hero">
          <p className="workbench-kicker">Workspace overview</p>
          <div className="flex items-start gap-2"><h1 className="text-balance font-heading text-2xl font-semibold leading-tight tracking-[-0.02em]">Good {greeting}, {firstName}</h1><span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-amber/15 text-amber">{hour >= 18 ? <Moon size={17} /> : <Sun size={17} />}</span></div>
          <p className="mt-2 text-sm text-slate">Here is what is happening at {businessName}.</p>
          <p className="mt-3 text-[13px] text-slate">{date}</p>
          <span className="mt-2 inline-flex max-w-full items-center gap-2 truncate rounded-full bg-white px-3 py-2 text-xs font-medium"><Store size={15} className="shrink-0" /> <span className="truncate">{businessName}</span></span>
        </section>
        <section className="grid min-w-0 grid-cols-2 gap-3">
          {stats.map(([Icon, pill, label, value, hint], index) => <article className="mobile-stat-card min-w-0" key={label}>
            <div className="flex items-center justify-between gap-2"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-canvas"><Icon size={18} strokeWidth={1.75} /></span><span className="truncate rounded-full bg-canvas px-2.5 py-1 text-[11px] font-medium text-slate">{pill}</span></div>
            <p className="mt-4 truncate text-[13px] text-slate">{label}</p><p className="mt-1 font-heading text-2xl font-semibold tabular-nums">{value}</p><p className="mt-1 truncate text-xs text-slate">{hint}</p>
            {index === 0 && <div className="mt-3 h-1 rounded-full bg-border"><div className="h-full w-0 rounded-full bg-lime" /></div>}
          </article>)}
        </section>
        <section className="mobile-cta relative overflow-hidden rounded-2xl bg-graphite p-5 text-white"><div className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-lime/15 blur-3xl" /><div className="relative"><h2 className="font-heading text-xl font-semibold">Ready for your first repair?</h2><p className="mt-2 text-sm leading-6 text-white/70">Log a device, assign a technician and keep your customer updated.</p><Button disabled className="mt-4 h-11 w-full !bg-white !text-graphite"><Plus size={18} />New repair</Button></div></section>
        <section className="card overflow-hidden"><div className="flex items-center justify-between gap-3 p-4"><div className="min-w-0"><h2 className="font-heading text-lg font-semibold">Recent repairs</h2><p className="mt-1 text-xs text-slate">Your newest repair tickets</p></div><button disabled className="shrink-0 text-sm font-medium text-slate">View all →</button></div><div className="border-t border-border"><div className="grid place-items-center p-7 text-center"><h3 className="font-heading text-base font-semibold">No repairs logged yet</h3><p className="mt-1 text-sm text-slate">Repairs you create will appear here.</p><Button disabled className="mt-4">Create repair</Button></div></div></section>
        {showChecklist && <section className="card relative p-4"><button className="mobile-icon-button absolute right-3 top-3 !h-9 !w-9 border-0" onClick={onDismissChecklist} aria-label="Dismiss checklist"><X size={18} /></button><h2 className="font-heading text-lg font-semibold">Get started</h2><p className="mt-1 text-sm text-slate">0 of 4 completed</p><div className="mt-3 h-1.5 rounded bg-border" />{tasks.map((task, index) => <div className="mt-4 flex items-center gap-3" key={task}><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-xs text-slate">{index + 1}</span><span className="text-sm font-medium">{task}</span></div>)}</section>}
      </div>
      {toast && <div className="mobile-toast" role="status" aria-live="polite">Coming soon</div>}
      <nav className="mobile-tabbar" aria-label="Primary navigation"><button className="mobile-tab mobile-tab-active"><span><LayoutDashboard size={22} strokeWidth={1.75} /></span>Dashboard</button>{mobileTabs.map(([Icon, label]) => <button key={label} className="mobile-tab" aria-disabled="true" onClick={showComingSoon}><span><Icon size={22} strokeWidth={1.75} /></span>{label}</button>)}<button className="mobile-tab" onClick={() => setMoreOpen(true)}><span><Menu size={22} strokeWidth={1.75} /></span>More</button></nav>
      {moreOpen && <div className="mobile-sheet-backdrop" onClick={() => setMoreOpen(false)}><div className="mobile-sheet" role="dialog" aria-modal="true" aria-label="More navigation" ref={sheetRef} onClick={(event) => event.stopPropagation()}><span className="mobile-sheet-handle" /><div className="flex items-center justify-between px-4 pb-2"><h2 className="font-heading text-lg font-semibold">More</h2><button className="mobile-icon-button !h-10 !w-10" onClick={() => setMoreOpen(false)} aria-label="Close more menu"><X size={19} /></button></div>{moreItems.map(([Icon, label]) => <button key={label} className="mobile-sheet-item" aria-disabled="true" onClick={showComingSoon}><Icon size={20} strokeWidth={1.75} />{label}</button>)}</div></div>}
    </main>
  );
}

export function DashboardPage() {
  const { data, isPending } = useMe();
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);
  const [showChecklist, setShowChecklist] = useState(true);
  const navigate = useNavigate();
  const signOut = async () => {
    await api("/api/v1/auth/logout", { method: "POST" });
    queryClient.clear();
    navigate("/login");
  };
  if (isPending) return <DashboardSkeleton />;
  const firstName = data?.user.name.split(" ")[0] ?? "there";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const date = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date());
  const nav = (
    <aside className="flex h-screen w-[272px] flex-col overflow-hidden border-r border-border bg-white p-4">
      <div className="shrink-0 px-3 pt-3 [&_.font-extrabold]:!font-bold">
        <Logo size="sidebar" />
        <p className="mt-1 text-sm text-slate">Repair management</p>
      </div>
      <nav className="my-7 flex-1 space-y-1 overflow-y-auto pr-1">
        {navigation.map(([label, Icon], index) => (
          <div className="group relative" key={label}>
            <button
              disabled={index !== 0}
              className={`flex h-10 w-full items-center gap-3 rounded-xl px-4 text-left text-sm font-medium ${index === 0 ? "border-l-[3px] border-l-lime bg-lime/[.14] font-semibold text-graphite" : "cursor-not-allowed text-slate"}`}
            >
              <Icon size={18} strokeWidth={1.75} />
              {label}
            </button>
            {index !== 0 && tooltip("Coming soon")}
          </div>
        ))}
      </nav>
      <div
        aria-hidden="true"
        className="shrink-0 overflow-hidden rounded-2xl border border-border bg-canvas [@media(max-height:799px)]:hidden"
      >
        <div className="relative h-32 [background-image:linear-gradient(#e6e8e455_1px,transparent_1px),linear-gradient(90deg,#e6e8e455_1px,transparent_1px)] [background-size:18px_18px]">
          <div className="absolute inset-7 rounded-2xl border border-lime/50" />
          <div className="absolute inset-12 rounded-xl border border-graphite/15" />
          <Wrench className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-graphite" />
        </div>
        <p className="bg-graphite px-4 py-3 font-semibold text-lime">
          Every repair, tracked.
        </p>
      </div>
      <div className="mt-5 shrink-0 border-t border-border pt-4 text-[11px] font-medium tracking-wide text-slate">
        <div className="flex justify-between">
          <span>OPEN REPAIRS</span>
          <b className="font-semibold text-graphite">0</b>
        </div>
        <div className="mt-4 flex justify-between">
          <span>LOW STOCK</span>
          <b className="font-semibold text-graphite">0</b>
        </div>
      </div>
      {/* These values become real when the repairs and inventory endpoints exist. */}
      <button
        className="mt-4 flex shrink-0 items-center gap-2 px-3 py-3 text-sm text-slate"
        onClick={signOut}
      >
        <LogOut size={18} />
        Sign out
      </button>
    </aside>
  );
  return (
    <>
      <MobileDashboard
        businessName={data?.business?.name}
        firstName={firstName}
        greeting={greeting}
        date={date}
        hour={hour}
        onSignOut={signOut}
        showChecklist={showChecklist}
        onDismissChecklist={() => setShowChecklist(false)}
      />
      <main className="dashboard-page hidden min-h-screen bg-canvas md:block">
      <div className="fixed inset-y-0 left-0 z-20 hidden lg:block">{nav}</div>
      {drawer && (
        <div
          className="fixed inset-0 z-40 bg-graphite/30 lg:hidden"
          onClick={() => setDrawer(false)}
        >
          <div
            className="h-full w-fit"
            onClick={(event) => event.stopPropagation()}
          >
            {nav}
          </div>
        </div>
      )}
      <section className="lg:ml-[272px]">
        <header className="sticky top-0 z-10 flex h-[88px] items-center gap-5 border-b border-border bg-white/80 px-6 backdrop-blur">
          <button
            className="lg:hidden"
            onClick={() => setDrawer(true)}
            aria-label="Open navigation"
          >
            <Menu />
          </button>
          <div className="relative max-w-[672px] flex-1">
            <Search className="absolute left-4 top-3 text-slate" size={20} />
            <input
              disabled
              placeholder="Search coming soon"
              className="h-13 w-full rounded-xl border-0 bg-canvas py-3 pl-12 text-base text-slate"
            />
          </div>
          <button disabled aria-label="Notifications" className="text-slate">
            <Bell size={22} />
          </button>
          <div className="relative">
            <button
              className="flex items-center gap-3 text-left"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setMenu(false);
              }}
            >
              <span className="grid h-12 w-12 place-items-center rounded-full bg-lime font-semibold text-graphite">
                {firstName.slice(0, 1)}
              </span>
              <span className="hidden sm:block">
                <span className="text-sm font-semibold">
                  Hello, {firstName}
                </span>
                <small className="block text-slate">
                  {titleCase(data?.business?.role)} · {data?.business?.name}
                </small>
              </span>
              <ChevronDown className="text-slate" size={18} />
            </button>
            {menu && (
              <div className="workbench-dropdown absolute right-0 top-14 w-40 rounded-xl border border-border bg-white p-2 shadow-lg">
                <button
                  className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-canvas"
                  onClick={signOut}
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </header>
        <div className="dashboard-content mx-auto grid max-w-[1500px] gap-5 p-6 2xl:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            <div className="workbench-hero flex flex-wrap justify-between gap-4">
              <div>
                <p className="workbench-kicker">Workspace overview</p>
                <h1 className="max-w-xl text-balance font-heading text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] sm:text-[32px]">
                  Good {greeting}, {firstName}
                </h1>
                <p className="mt-2 text-base font-normal text-slate">
                  Here is what is happening at {data?.business?.name}.
                </p>
              </div>
              <div className="flex flex-wrap items-start gap-3 lg:justify-end">
                <p className="pt-3 text-sm font-medium text-slate">{date}</p>
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-amber/15 text-amber">
                    {hour >= 18 ? <Moon /> : <Sun />}
                  </span>
                  <span className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-medium">
                    <Store size={17} />
                    {data?.business?.name}
                  </span>
                </div>
              </div>
            </div>
            <section className="mt-8 grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {stats.map(([Icon, pill, label, value, hint], index) => (
                <article
                  className="card workbench-stat min-w-0 p-5"
                  style={{ animationDelay: `${index * 40}ms` }}
                  key={label}
                >
                  <div className="flex justify-between">
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-canvas text-graphite">
                      <Icon size={20} />
                    </span>
                    <b className="rounded-full bg-canvas px-3 py-2 text-[11px] font-medium text-slate">
                      {pill}
                    </b>
                  </div>
                  <p className="mt-5 text-[13px] font-medium text-slate">
                    {label}
                  </p>
                  <p className="mt-1 font-heading text-[28px] font-semibold tabular-nums">
                    {value}
                  </p>
                  <p className="mt-2 text-[13px] font-normal text-slate">
                    {hint}
                  </p>
                  {index === 0 && (
                    <div className="mt-4 h-1 rounded bg-border">
                      <div className="h-full w-0 rounded bg-lime" />
                    </div>
                  )}
                </article>
              ))}
            </section>
            {/* Dashboard numbers become real when the analytics endpoints exist. */}
            <section className="card mt-8 overflow-hidden">
              <div className="flex items-center justify-between p-6">
                <div>
                  <h2 className="font-heading text-lg font-semibold">
                    Recent repairs
                  </h2>
                  <p className="mt-1 text-slate">Your newest repair tickets</p>
                </div>
                <div className="group relative">
                  <button disabled className="text-sm font-medium text-slate">
                    View all →
                  </button>
                  {tooltip("Coming soon")}
                </div>
              </div>
              <div className="border-t border-border">
                <div className="grid place-items-center p-12 text-center">
                  <svg
                    width="110"
                    height="72"
                    viewBox="0 0 110 72"
                    aria-hidden="true"
                  >
                    <rect
                      x="7"
                      y="21"
                      width="58"
                      height="40"
                      rx="9"
                      fill="#E6E8E4"
                    />
                    <rect
                      x="27"
                      y="8"
                      width="58"
                      height="40"
                      rx="9"
                      fill="#A4E66B"
                      opacity=".75"
                    />
                    <rect
                      x="48"
                      y="21"
                      width="55"
                      height="40"
                      rx="9"
                      fill="#17191C"
                      opacity=".9"
                    />
                  </svg>
                  <h3 className="mt-4 font-heading text-lg font-semibold">
                    No repairs logged yet
                  </h3>
                  <p className="mt-1 text-sm text-slate">
                    Repairs you create will appear here.
                  </p>
                  <Button className="mt-5" disabled title="Coming soon">
                    Create repair
                  </Button>
                </div>
              </div>
            </section>
          </div>
          <aside className="space-y-5">
            <section className="relative flex min-h-[240px] flex-col overflow-hidden rounded-2xl bg-graphite p-6 text-white">
              <div className="absolute -right-16 -top-12 h-52 w-52 rounded-full bg-lime/15 blur-3xl" />
              <div className="absolute inset-0 opacity-[.08] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
              <div className="relative flex min-h-[192px] flex-col">
                <h2 className="font-heading text-[22px] font-semibold leading-tight">
                  Ready for your first repair?
                </h2>
                <p className="mt-3 max-w-xs text-sm font-normal leading-6 text-white/70">
                  Log a device, assign a technician and keep your customer
                  updated.
                </p>
                <div className="group relative mt-auto">
                  <Button disabled className="w-full !bg-white !text-graphite">
                    <Plus size={18} />
                    New repair
                  </Button>
                  {tooltip("Coming soon")}
                </div>
              </div>
            </section>
            <section className="card p-5">
              <h2 className="font-heading text-lg font-semibold">
                Quick actions
              </h2>
              <div className="mt-3">
                {quickActions.map(([Icon, label]) => (
                  <div className="group relative" key={label}>
                    <button
                      disabled
                      className="flex w-full items-center gap-3 border-t border-border py-4 text-left text-sm font-medium text-slate"
                    >
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-canvas">
                        <Icon size={18} />
                      </span>
                      {label}
                      <ChevronRight className="ml-auto" size={17} />
                    </button>
                    {tooltip("Coming soon")}
                  </div>
                ))}
              </div>
            </section>
            {showChecklist && (
              <section className="card relative p-5">
                <button
                  className="absolute right-4 top-4 text-slate"
                  onClick={() => setShowChecklist(false)}
                  aria-label="Dismiss checklist"
                >
                  <span>×</span>
                </button>
                <h2 className="font-heading text-lg font-semibold">
                  Get started
                </h2>
                <p className="mt-1 text-sm text-slate">0 of 4 completed</p>
                <div className="mt-3 h-1.5 rounded bg-border" />
                {tasks.map((task, index) => (
                  <div className="mt-4 flex items-center gap-3" key={task}>
                    <span className="grid h-6 w-6 place-items-center rounded-full border border-border text-xs text-slate">
                      {index + 1}
                    </span>
                    <span className="text-sm font-medium">{task}</span>
                  </div>
                ))}
              </section>
            )}
          </aside>
        </div>
      </section>
      </main>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <main className="min-h-[100dvh] bg-canvas p-4 pb-24 md:hidden">
        <div className="skeleton h-16 rounded-b-xl" />
        <div className="mt-5 space-y-4">
          <div className="skeleton h-32 rounded-2xl" />
          <div className="grid grid-cols-2 gap-3">{Array.from({ length: 4 }).map((_, i) => <div className="skeleton h-40 rounded-2xl" key={i} />)}</div>
          <div className="skeleton h-44 rounded-2xl" />
          <div className="skeleton h-56 rounded-2xl" />
        </div>
      </main>
      <main className="hidden min-h-screen bg-canvas p-6 md:block">
      <div className="skeleton h-20 rounded-xl" />
      <div className="mx-auto mt-8 grid max-w-[1500px] gap-5 xl:grid-cols-[1fr_340px]">
        <div>
          <div className="skeleton h-32 rounded-xl" />
          <div className="mt-6 grid grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div className="skeleton h-52 rounded-2xl" key={i} />
            ))}
          </div>
          <div className="skeleton mt-6 h-80 rounded-2xl" />
        </div>
        <div className="skeleton h-[600px] rounded-2xl" />
      </div>
      </main>
    </>
  );
}

export function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <Logo />
        <h1 className="mt-8 font-heading text-4xl font-extrabold">
          Page not found
        </h1>
        <p className="mt-3 text-slate">That page does not seem to exist.</p>
        <a className="btn-primary mt-6" href="/">
          Go to dashboard
        </a>
      </div>
    </main>
  );
}
