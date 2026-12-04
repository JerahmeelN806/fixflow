import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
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
import {
  AnimatePresence,
  animate,
  motion,
  useReducedMotion,
} from "motion/react";
import { Logo } from "../components/ui";
import { AppearancePicker } from "../components/AppearancePicker";
import { useWorkspaceEntrance } from "../features/workspace/useWorkspaceEntrance";
import { CustomerActivity } from "../features/workspace/CustomerActivity";
import {
  Action,
  Avatar,
  Dialog,
  EmptyState,
  Notice,
  PageHeading,
  Panel,
  Skeleton,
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
  const indicatorId = useId();
  const reduced = useReducedMotion();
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
          {active === id && (
            <motion.span
              aria-hidden="true"
              className="workspace-active-indicator"
              layoutId={reduced ? undefined : indicatorId}
              initial={false}
              transition={{
                duration: reduced ? 0 : 0.24,
                ease: [0.22, 1, 0.36, 1],
              }}
            />
          )}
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
  const display = useRef<HTMLSpanElement>(null);
  const previous = useRef<number | undefined>(undefined);
  useEffect(() => {
    const node = display.current;
    if (!node || typeof value !== "number") return;
    const from = previous.current ?? 0;
    if (reduced || from === value) {
      node.textContent = value.toLocaleString();
      previous.current = value;
      return;
    }
    const animation = animate(from, value, {
      duration: previous.current === undefined ? 0.45 : 0.22,
      delay: previous.current === undefined ? 0.2 : 0,
      ease: "easeOut",
      onUpdate: (next) => {
        previous.current = Math.round(next);
        node.textContent = previous.current.toLocaleString();
      },
    });
    return () => animation.stop();
  }, [reduced, value]);
  return (
    <div className="workspace-metric">
      <span>{label}</span>
      {typeof value === "number" ? (
        <strong aria-label={value.toLocaleString()}>
          <span ref={display} aria-hidden="true">
            {value.toLocaleString()}
          </span>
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
  const welcome = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = welcome.current;
    if (!element || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      element.dataset.inView = String(entry.isIntersecting);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <section className="workspace-welcome" ref={welcome}>
        <div className="workspace-welcome-atmosphere" aria-hidden="true" />
        <svg
          className="workspace-welcome-lines"
          viewBox="0 0 420 220"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M42 225C115 223 127 123 220 128S290 40 425 41M97 225C143 205 159 163 239 161S312 88 425 88M172 225C205 189 248 207 291 169S339 136 425 138" />
        </svg>
        <div data-entrance-title>
          <PageHeading
            title={`Welcome back, ${firstName}`}
            description={`Here’s what’s happening at ${business.name}.`}
          />
          <div className="workspace-welcome-actions">
            {add}
            <Action tone="secondary" onClick={() => onNavigate("customers")}>
              View customers
            </Action>
          </div>
        </div>
        <div className="workspace-welcome-summary" data-entrance-summary>
          <Avatar name={business.name} square />
          <div>
            <strong>{business.name}</strong>
            <small>{roleLabel(business.role)} · Current workspace</small>
          </div>
        </div>
      </section>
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
          <CustomerActivity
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
  const shell = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const dismiss = useCallback(() => setToast(""), []);
  const views = navigation.filter(
    (item) => item.id !== "team" || canReadTeam(business.role),
  );
  const current =
    views.find((item) => item.id === params.get("view")) ?? navigation[0];
  useWorkspaceEntrance(shell, current.id);
  function navigate(view: View) {
    setParams(view === "overview" ? {} : { view });
  }
  return (
    <div
      className="app-surface workspace-shell"
      ref={shell}
      data-view={current.id}
      data-collapsed={collapsed || undefined}
    >
      <a href="#workspace-main" className="workspace-skip">
        Skip to workspace content
      </a>
      <aside className="workspace-sidebar" data-entrance-shell>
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
        <header className="workspace-top" data-entrance-shell>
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
              <strong key={current.id} className="workspace-crumb">
                {current.label}
              </strong>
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
              <AnimatePresence>
                {profile && (
                  <motion.div
                    className="workspace-dropdown"
                    id="workspace-account-menu"
                    initial={
                      reduced ? false : { opacity: 0, y: -5, scale: 0.98 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reduced ? undefined : { opacity: 0, y: -4 }}
                    transition={{ duration: reduced ? 0 : 0.17 }}
                  >
                    <div>
                      <strong>{user.name}</strong>
                      <small>{user.email}</small>
                    </div>
                    <AppearancePicker />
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
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>
        <main
          className="workspace-content"
          data-overview={current.id === "overview" || undefined}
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
