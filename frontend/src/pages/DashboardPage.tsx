import { useCallback, useEffect, useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  CalendarDays,
  ChevronDown,
  ContactRound,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings2,
  UserRoundPlus,
  Users,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { animate, motion, useReducedMotion } from "motion/react";
import { Logo } from "../components/ui";
import {
  Action,
  Avatar,
  Dialog,
  EmptyState,
  Notice,
  PageHeading,
  Panel,
  Skeleton,
  Status,
  Toast,
} from "../components/workspace-ui";
import { useMe } from "../features/auth/auth";
import type { Me } from "../features/auth/auth";
import { SignOutDialog } from "../features/auth/SignOutDialog";
import {
  CustomerDialog,
  CustomerTable,
  Customers,
} from "../features/workspace/Customers";
import type { CustomerView } from "../features/workspace/Customers";
import { Settings, Team } from "../features/workspace/Management";
import {
  canReadTeam,
  canWriteCustomers,
  currentBusiness,
  customerList,
  errorMessage,
  formatDate,
  roleLabel,
  teamList,
} from "../features/workspace/data";

type Business = NonNullable<Me["business"]>;
const navigation = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "customers", label: "Customers", icon: ContactRound },
  { id: "team", label: "Team", icon: Users },
  { id: "settings", label: "Settings", icon: Settings2 },
] as const;
type View = (typeof navigation)[number]["id"];

function WorkspaceNav({
  active,
  views,
  onSelect,
  compact = false,
}: {
  active: View;
  views: ReadonlyArray<(typeof navigation)[number]>;
  onSelect?: (view: View) => void;
  compact?: boolean;
}) {
  return (
    <nav className="workspace-nav" aria-label="Workspace navigation">
      {!compact && <p>Workspace</p>}
      {views.map(({ id, label, icon: Icon }) => (
        <Link
          key={id}
          to={id === "overview" ? "/" : `/?view=${id}`}
          onClick={() => onSelect?.(id)}
          aria-current={id === active ? "page" : undefined}
          aria-label={label}
          title={compact ? label : undefined}
        >
          <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}

function WorkspaceBadge({ business }: { business: Business }) {
  return (
    <div className="workspace-badge">
      <Avatar name={business.name} square />
      <span>
        <strong>{business.name}</strong>
        <small>Current workspace</small>
      </span>
    </div>
  );
}

function CustomerChart({
  businessId,
  total,
}: {
  businessId: string;
  total: number;
}) {
  const id = useId();
  const reduced = useReducedMotion();
  const query = useQuery({
    ...customerList(businessId, 1, "", "createdAt", "desc", 100),
    enabled: total > 0,
  });
  const week = 7 * 86_400_000;
  const day = new Date();
  day.setHours(23, 59, 59, 999);
  const end = day.getTime();
  const start = end - 4 * week;
  // A full page of newer records can hide older records in this window.
  const oldest = query.data?.items.at(-1);
  const complete = Boolean(
    query.data &&
    (query.data.meta.total <= query.data.items.length ||
      (oldest && Date.parse(oldest.createdAt) < start)),
  );
  const counts = [0, 0, 0, 0];
  if (complete)
    for (const customer of query.data?.items ?? []) {
      const timestamp = Date.parse(customer.createdAt);
      const index = Math.floor((timestamp - start) / week);
      if (index >= 0 && index < counts.length) counts[index]++;
    }
  const max = Math.max(1, ...counts);
  const points = counts.map((count, i) => ({
    x: 22 + i * 165,
    y: 121 - (count / max) * 92,
  }));
  const path = points.reduce((d, point, i) => {
    if (!i) return `M${point.x} ${point.y}`;
    const previous = points[i - 1];
    const midpoint = (point.x + previous.x) / 2;
    return `${d} C${midpoint} ${previous.y} ${midpoint} ${point.y} ${point.x} ${point.y}`;
  }, "");
  return (
    <Panel className="workspace-chart">
      <div className="workspace-panel-header">
        <div>
          <h2>Customer activity</h2>
          <p>New customer records over the last four weeks</p>
        </div>
        <Status>
          <CalendarDays size={14} /> 4 weeks
        </Status>
      </div>
      {total === 0 ? (
        <EmptyState
          icon={ContactRound}
          title="No customer activity yet"
          description="New customer records will appear here as your directory grows."
        />
      ) : query.isPending ? (
        <Skeleton rows={3} />
      ) : query.isError ? (
        <div className="ui-panel-feedback">
          <Notice>{errorMessage(query.error)}</Notice>
          <Action tone="secondary" onClick={() => void query.refetch()}>
            Try again
          </Action>
        </div>
      ) : !complete ? (
        <EmptyState
          icon={ContactRound}
          title="Weekly totals unavailable"
          description="There are more records than this chart can count accurately. Browse all customer records in the directory."
        />
      ) : (
        <div className="workspace-chart-content">
          <p>
            <strong>{counts.reduce((sum, count) => sum + count, 0)}</strong> new
            customers in this period
          </p>
          <svg
            viewBox="0 0 539 139"
            preserveAspectRatio="none"
            role="img"
            aria-label={`New customers, oldest to newest week: ${counts.join(", ")}`}
          >
            <defs>
              <linearGradient id={id} x2="0" y2="1">
                <stop stopColor="#a58bf7" stopOpacity=".38" />
                <stop offset="1" stopColor="#a58bf7" stopOpacity=".04" />
              </linearGradient>
            </defs>
            <path
              d="M0 29H539M0 60H539M0 91H539M0 122H539"
              fill="none"
              stroke="#eeeaf4"
            />
            <motion.path
              d={`${path} L517 122 H22 Z`}
              fill={`url(#${id})`}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduced ? 0 : 0.6 }}
            />
            <motion.path
              d={path}
              fill="none"
              stroke="#9475ed"
              strokeWidth="2.4"
              initial={reduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: reduced ? 0 : 0.8 }}
            />
          </svg>
          <div className="workspace-chart-labels">
            {counts.map((count, i) => (
              <span key={i} title={`${count} new customers`}>
                {new Intl.DateTimeFormat(undefined, {
                  month: "short",
                  day: "numeric",
                }).format(new Date(start + (i + 1) * week))}
              </span>
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}

function Metric({
  label,
  value,
  note,
}: {
  label: string;
  value?: number | string;
  note: string;
}) {
  const reduced = useReducedMotion();
  const [number, setNumber] = useState<number>();
  useEffect(() => {
    if (reduced || typeof value !== "number") return;
    const animation = animate(0, value, {
      duration: 0.55,
      ease: "easeOut",
      onUpdate: (next) => setNumber(Math.round(next)),
    });
    return () => animation.stop();
  }, [reduced, value]);
  return (
    <div className="workspace-metric">
      <span>{label}</span>
      {typeof value === "number" ? (
        <strong aria-label={String(value)}>
          {reduced ? value : (number ?? value)}
        </strong>
      ) : (
        <strong>{value ?? "—"}</strong>
      )}
      <small>{note}</small>
    </div>
  );
}

function Overview({
  user,
  business,
  onView,
  onNavigate,
}: {
  user: Me["user"];
  business: Business;
  onView: (view: CustomerView) => void;
  onNavigate: (view: View) => void;
}) {
  const recent = useQuery(
    customerList(business.id, 1, "", "createdAt", "desc", 5),
  );
  const team = useQuery({
    ...teamList(business.id, 1, 1),
    enabled: canReadTeam(business.role),
  });
  const details = useQuery(currentBusiness(business.id));
  const firstName = user.name.trim().split(/\s+/)[0] || "there";
  const add = canWriteCustomers(business.role) ? (
    <Action onClick={() => onView({ type: "new" })}>
      <Plus size={17} /> Add customer
    </Action>
  ) : undefined;
  return (
    <>
      <PageHeading
        title={`Welcome back, ${firstName}`}
        description={`Here’s what’s happening at ${business.name}.`}
        action={add}
      />
      <Panel className="workspace-metrics" aria-label="Workspace statistics">
        <Metric
          label="Customers"
          value={recent.data?.meta.total}
          note={recent.isError ? "Couldn’t load total" : "In your directory"}
        />
        {canReadTeam(business.role) && (
          <Metric
            label="Team members"
            value={team.data?.total}
            note={
              team.isError ? "Couldn’t load total" : "With workspace access"
            }
          />
        )}
        <Metric
          label="Your role"
          value={roleLabel(business.role)}
          note="Workspace permissions"
        />
        <Metric
          label="Workspace created"
          value={details.data ? formatDate(details.data.createdAt) : undefined}
          note={details.isError ? "Couldn’t load date" : "Business setup date"}
        />
      </Panel>
      <div className="workspace-overview-grid">
        {recent.data && (
          <CustomerChart
            businessId={business.id}
            total={recent.data.meta.total}
          />
        )}
        {recent.isPending && (
          <Panel>
            <div className="workspace-panel-header">
              <h2>Customer activity</h2>
            </div>
            <Skeleton rows={3} />
          </Panel>
        )}
        <Panel className="workspace-quick">
          <div className="workspace-panel-header">
            <div>
              <h2>Quick actions</h2>
              <p>Manage your workspace</p>
            </div>
          </div>
          <div className="workspace-quick-links">
            {canWriteCustomers(business.role) && (
              <Action tone="secondary" onClick={() => onView({ type: "new" })}>
                <ContactRound size={17} /> Add customer
              </Action>
            )}
            <Action tone="secondary" onClick={() => onNavigate("customers")}>
              <Users size={17} /> Browse customers
            </Action>
            {canReadTeam(business.role) && (
              <Action tone="secondary" onClick={() => onNavigate("team")}>
                <UserRoundPlus size={17} /> Manage team
              </Action>
            )}
            <Action tone="secondary" onClick={() => onNavigate("settings")}>
              <Building2 size={17} /> Business details
            </Action>
          </div>
        </Panel>
      </div>
      <Panel className="workspace-recent">
        <div className="workspace-panel-header">
          <div>
            <h2>Recent customers</h2>
            <p>The newest records in your directory</p>
          </div>
          <Action tone="quiet" onClick={() => onNavigate("customers")}>
            View all
          </Action>
        </div>
        {recent.isPending ? (
          <Skeleton />
        ) : recent.isError ? (
          <div className="ui-panel-feedback">
            <Notice>{errorMessage(recent.error)}</Notice>
            <Action tone="secondary" onClick={() => void recent.refetch()}>
              Try again
            </Action>
          </div>
        ) : recent.data.items.length ? (
          <CustomerTable
            customers={recent.data.items}
            onSelect={(customer) =>
              onView({ type: "profile", id: customer.id })
            }
          />
        ) : (
          <EmptyState
            icon={ContactRound}
            title="No customers yet"
            description="Add a customer to keep their contact details and notes together."
            action={add}
          />
        )}
      </Panel>
    </>
  );
}

function Workspace({
  user,
  business,
}: {
  user: Me["user"];
  business: Business;
}) {
  const [params, setParams] = useSearchParams();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [signOut, setSignOut] = useState(false);
  const [profile, setProfile] = useState(false);
  const [customer, setCustomer] = useState<CustomerView>();
  const [toast, setToast] = useState("");
  const dismiss = useCallback(() => setToast(""), []);
  const views = navigation.filter(
    (item) => item.id !== "team" || canReadTeam(business.role),
  );
  const current =
    views.find((item) => item.id === params.get("view")) ?? navigation[0];
  function navigate(view: View) {
    setParams(view === "overview" ? {} : { view });
  }
  return (
    <div
      className="app-surface workspace-shell"
      data-collapsed={collapsed || undefined}
    >
      <a href="#workspace-main" className="workspace-skip">
        Skip to workspace content
      </a>
      <aside className="workspace-sidebar">
        <div className="workspace-side-head">
          <Link to="/" aria-label="FixFlow overview">
            <Logo />
          </Link>
          <Action
            className="ui-icon-action"
            tone="quiet"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? (
              <PanelLeftOpen size={17} />
            ) : (
              <PanelLeftClose size={17} />
            )}
          </Action>
        </div>
        <WorkspaceBadge business={business} />
        <WorkspaceNav active={current.id} views={views} compact={collapsed} />
        <button
          className="workspace-side-profile"
          type="button"
          aria-label="Account settings"
          onClick={() => navigate("settings")}
        >
          <Avatar name={user.name} />
          <span>
            <strong>{user.name}</strong>
            <small>{roleLabel(business.role)}</small>
          </span>
        </button>
      </aside>
      <div className="workspace-body">
        <header className="workspace-top">
          <div>
            <Action
              className="workspace-menu ui-icon-action"
              tone="secondary"
              aria-label="Open workspace navigation"
              aria-expanded={drawer}
              onClick={() => setDrawer(true)}
            >
              <Menu size={20} />
            </Action>
            <p>
              <span>Workspace</span>
              <span aria-hidden="true">/</span>
              <strong>{current.label}</strong>
            </p>
          </div>
          <div className="workspace-top-right">
            <div
              className="workspace-profile-menu"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                  setProfile(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape" && profile) {
                  event.currentTarget.querySelector("button")?.focus();
                  setProfile(false);
                }
              }}
            >
              <button
                className="workspace-profile-trigger"
                type="button"
                aria-label="Account menu"
                aria-expanded={profile}
                aria-controls="workspace-account-menu"
                onClick={() => setProfile(!profile)}
              >
                <Avatar name={user.name} />
                <span>{user.name}</span>
                <ChevronDown size={15} />
              </button>
              {profile && (
                <div className="workspace-dropdown" id="workspace-account-menu">
                  <div>
                    <strong>{user.name}</strong>
                    <small>{user.email}</small>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfile(false);
                      navigate("settings");
                    }}
                  >
                    <Settings2 size={17} /> Account settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfile(false);
                      setSignOut(true);
                    }}
                  >
                    <LogOut size={17} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main
          className="workspace-content"
          id="workspace-main"
          tabIndex={-1}
          key={current.id}
        >
          {current.id === "overview" && (
            <Overview
              user={user}
              business={business}
              onView={setCustomer}
              onNavigate={navigate}
            />
          )}
          {current.id === "customers" && (
            <Customers
              businessId={business.id}
              role={business.role}
              onView={setCustomer}
            />
          )}
          {current.id === "team" && (
            <Team business={business} user={user} notify={setToast} />
          )}
          {current.id === "settings" && (
            <Settings business={business} user={user} notify={setToast} />
          )}
        </main>
      </div>
      {drawer && (
        <Dialog
          title="Workspace navigation"
          drawer
          onClose={() => setDrawer(false)}
        >
          <WorkspaceBadge business={business} />
          <WorkspaceNav
            active={current.id}
            views={views}
            onSelect={() => setDrawer(false)}
          />
        </Dialog>
      )}
      {signOut && <SignOutDialog onClose={() => setSignOut(false)} />}
      {customer && (
        <CustomerDialog
          key={customer.type}
          view={customer}
          role={business.role}
          businessId={business.id}
          onClose={() => setCustomer(undefined)}
          onView={setCustomer}
          onSaved={(message) => {
            setCustomer(undefined);
            setToast(message);
          }}
        />
      )}
      <Toast message={toast} onDismiss={dismiss} />
    </div>
  );
}

export function DashboardPage() {
  const { data } = useMe();
  return data?.business ? (
    <Workspace
      key={data.business.id}
      user={data.user}
      business={data.business}
    />
  ) : null;
}

export function NotFoundPage() {
  return (
    <main className="app-surface setup-layout">
      <div className="setup-content">
        <Panel className="setup-panel">
          <Logo />
          <h1>Page not found</h1>
          <p className="setup-description">That page doesn’t seem to exist.</p>
          <Link className="ui-action ui-primary" to="/">
            Go to FixFlow
          </Link>
        </Panel>
      </div>
    </main>
  );
}
