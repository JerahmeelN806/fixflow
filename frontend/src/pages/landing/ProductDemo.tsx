import { useId, useState } from "react";
import type { KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bell,
  ChevronDown,
  CircleHelp,
  LayoutDashboard,
  Search,
  Settings,
  SlidersHorizontal,
  UserRound,
  Users,
  Wrench,
} from "lucide-react";

const views = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "customers", label: "Customers", icon: Users },
  { id: "jobs", label: "Repair jobs", icon: Wrench },
  { id: "team", label: "Team", icon: UserRound },
] as const;

type ViewId = (typeof views)[number]["id"];

const activity = [
  {
    id: "FF-1842",
    customer: "Amara Okafor",
    item: "MacBook Air",
    status: "In repair",
    person: "Mina K.",
  },
  {
    id: "FF-1839",
    customer: "Ethan Bello",
    item: "iPhone 14",
    status: "Ready",
    person: "Jamie R.",
  },
  {
    id: "FF-1836",
    customer: "Mira Ibrahim",
    item: "Dell XPS 13",
    status: "Diagnosing",
    person: "Avery A.",
  },
  {
    id: "FF-1831",
    customer: "Dayo Martins",
    item: "Samsung S23",
    status: "Awaiting part",
    person: "Mina K.",
  },
] as const;

const directory = [
  {
    initials: "AO",
    name: "Amara Okafor",
    contact: "amara@example.com",
    visits: 4,
    last: "Today",
  },
  {
    initials: "EB",
    name: "Ethan Bello",
    contact: "ethan@example.com",
    visits: 2,
    last: "Yesterday",
  },
  {
    initials: "MI",
    name: "Mira Ibrahim",
    contact: "mira@example.com",
    visits: 3,
    last: "28 Nov",
  },
  {
    initials: "DM",
    name: "Dayo Martins",
    contact: "dayo@example.com",
    visits: 5,
    last: "24 Nov",
  },
] as const;

const members = [
  { initials: "AA", name: "Avery Adeyemi", role: "Owner", active: 4 },
  { initials: "MK", name: "Mina Kalu", role: "Technician", active: 6 },
  { initials: "JR", name: "Jamie Reed", role: "Front desk", active: 3 },
] as const;

function OverviewPanel({ showJobs }: { showJobs: () => void }) {
  return (
    <div className="ff-demo-overview">
      <div className="ff-dashboard-stats">
        <div data-ff-stat>
          <span>Active jobs</span>
          <strong data-ff-count="24">24</strong>
          <small>
            <b>+8%</b> this month
          </small>
        </div>
        <div data-ff-stat>
          <span>Completed</span>
          <strong data-ff-count="128">128</strong>
          <small>
            <b>+12</b> this week
          </small>
        </div>
        <div data-ff-stat>
          <span>Customers</span>
          <strong data-ff-count="248">248</strong>
          <small>
            <b>+16</b> this month
          </small>
        </div>
        <div data-ff-stat>
          <span>Avg. turnaround</span>
          <strong>2.4d</strong>
          <small>
            <b>0.3d faster</b>
          </small>
        </div>
      </div>

      <div className="ff-dashboard-chart">
        <section
          className="ff-chart-card"
          aria-label="Sample repair activity chart"
        >
          <div className="ff-widget-heading">
            <span>
              <strong>Repair activity</strong>
              <small>Completed jobs · Last 30 days</small>
            </span>
          </div>
          <div className="ff-chart-total">
            <strong>128</strong>
            <span>completed repairs</span>
          </div>
          <svg
            className="ff-area-chart"
            viewBox="0 0 620 180"
            preserveAspectRatio="none"
            role="img"
            aria-label="A rising sample repair activity trend"
          >
            <defs>
              <linearGradient id="ff-area-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#a58bf7" stopOpacity=".32" />
                <stop offset="1" stopColor="#a58bf7" stopOpacity="0" />
              </linearGradient>
            </defs>
            <g className="ff-chart-gridlines">
              <path d="M0 30H620M0 78H620M0 126H620M0 174H620" />
            </g>
            <path
              className="ff-chart-area"
              d="M0 146C40 141 59 115 96 119s54 30 92 20 50-50 90-43 53 31 94 15 45-58 91-51 58 35 96 13 39-30 61-32V180H0Z"
              fill="url(#ff-area-fill)"
            />
            <path
              data-ff-chart
              className="ff-chart-line"
              pathLength="1"
              d="M0 146C40 141 59 115 96 119s54 30 92 20 50-50 90-43 53 31 94 15 45-58 91-51 58 35 96 13 39-30 61-32"
            />
          </svg>
          <div className="ff-chart-labels" aria-hidden="true">
            <span>Nov 03</span>
            <span>Nov 10</span>
            <span>Nov 17</span>
            <span>Nov 24</span>
            <span>Dec 01</span>
          </div>
        </section>
      </div>

      <section
        className="ff-activity-table"
        aria-label="Recent sample repair activity"
      >
        <div className="ff-widget-heading">
          <span>
            <strong>Recent activity</strong>
            <small>Illustrative repair workflow data</small>
          </span>
          <button type="button" onClick={showJobs}>
            View all
          </button>
        </div>
        <div className="ff-table-head">
          <span>Job</span>
          <span>Customer</span>
          <span>Item</span>
          <span>Status</span>
          <span>Assigned</span>
        </div>
        {activity.map((row) => (
          <div className="ff-table-row" data-ff-row key={row.id}>
            <span>
              <b>{row.id}</b>
            </span>
            <span>{row.customer}</span>
            <span>{row.item}</span>
            <span>
              <i data-status={row.status}>{row.status}</i>
            </span>
            <span>{row.person}</span>
          </div>
        ))}
      </section>
    </div>
  );
}

function CustomersPanel() {
  const [query, setQuery] = useState("");
  const filtered = directory.filter((item) =>
    `${item.name} ${item.contact}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  return (
    <section className="ff-directory-panel">
      <div className="ff-panel-tools">
        <label>
          <Search size={15} />
          <span className="ff-visually-hidden">Search sample customers</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search customers"
          />
        </label>
        <button type="button" disabled>
          <SlidersHorizontal size={14} /> Filter
        </button>
        <button type="button" className="ff-demo-primary" disabled>
          Add customer
        </button>
      </div>
      <div className="ff-directory-table">
        <div className="ff-directory-head">
          <span>Customer</span>
          <span>Visits</span>
          <span>Last service</span>
          <span>Status</span>
        </div>
        {filtered.map((person, index) => (
          <div className="ff-directory-row" key={person.name}>
            <span>
              <i className="ff-avatar" data-tone={index}>
                {person.initials}
              </i>
              <span>
                <b>{person.name}</b>
                <small>{person.contact}</small>
              </span>
            </span>
            <span>{person.visits}</span>
            <span>{person.last}</span>
            <span>
              <i className="ff-status">Active</i>
            </span>
          </div>
        ))}
        {!filtered.length && (
          <p className="ff-empty-state">
            No sample customers match that search.
          </p>
        )}
      </div>
    </section>
  );
}

function JobsPanel() {
  const columns = [
    {
      title: "Waiting",
      jobs: activity.filter((job) => job.status === "Awaiting part"),
    },
    {
      title: "In progress",
      jobs: activity.filter(
        (job) => job.status === "In repair" || job.status === "Diagnosing",
      ),
    },
    { title: "Ready", jobs: activity.filter((job) => job.status === "Ready") },
  ];
  return (
    <section className="ff-jobs-panel">
      <div className="ff-planned-banner">
        <span>Product concept</span>
        <strong>
          Repair job tracking is planned and not yet part of the live product.
        </strong>
      </div>
      <div className="ff-board-columns">
        {columns.map(({ title, jobs }, columnIndex) => (
          <div key={title}>
            <h4>
              {title}
              <span>{jobs.length}</span>
            </h4>
            {jobs.map((job, index) => (
              <article key={job.id}>
                <small>{job.id}</small>
                <strong>{job.item}</strong>
                <span>{job.customer}</span>
                <footer>
                  <i className="ff-avatar" data-tone={columnIndex + index}>
                    {job.person
                      .split(" ")
                      .map((part) => part[0])
                      .join("")}
                  </i>
                  <span>{job.status}</span>
                </footer>
              </article>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

function TeamPanel() {
  return (
    <section className="ff-team-panel">
      <div className="ff-team-summary">
        <span>
          <strong>3</strong> team members
        </span>
        <span>
          <strong>4</strong> permission levels
        </span>
        <button type="button" className="ff-demo-primary" disabled>
          Invite member
        </button>
      </div>
      <div className="ff-member-grid">
        {members.map((member, index) => (
          <article key={member.name}>
            <span className="ff-avatar ff-avatar-large" data-tone={index}>
              {member.initials}
            </span>
            <strong>{member.name}</strong>
            <small>{member.role}</small>
            <div>
              <span>{member.active} active assignments</span>
              <i>Available</i>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function ProductDemo() {
  const [view, setView] = useState<ViewId>("overview");
  const reduced = useReducedMotion();
  const id = useId();
  const activeIndex = views.findIndex((item) => item.id === view);
  const current = views[activeIndex];

  function activateTab(index: number) {
    setView(views[index].id);
    document.getElementById(`${id}-tab-${index}`)?.focus();
  }

  function handleTabKey(event: KeyboardEvent<HTMLButtonElement>) {
    let next: number;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowUp":
        next = (activeIndex + views.length - 1) % views.length;
        break;
      case "ArrowRight":
      case "ArrowDown":
        next = (activeIndex + 1) % views.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = views.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    activateTab(next);
  }

  return (
    <div className="ff-dashboard-shell">
      <aside className="ff-dashboard-sidebar">
        <div className="ff-demo-logo">
          <span>F</span>
          <strong>FixFlow</strong>
        </div>
        <div className="ff-demo-workspace">
          <span>NR</span>
          <span>
            <strong>Northline</strong>
            <small>Demo workspace</small>
          </span>
          <ChevronDown size={12} />
        </div>
        <div
          className="ff-dashboard-tabs"
          role="tablist"
          aria-label="Product preview views"
        >
          {views.map(({ id: viewId, label, icon: Icon }, index) => (
            <button
              id={`${id}-tab-${index}`}
              type="button"
              role="tab"
              aria-selected={view === viewId}
              aria-controls={`${id}-panel`}
              aria-label={viewId === "jobs" ? "Repair jobs (planned)" : label}
              tabIndex={view === viewId ? 0 : -1}
              key={viewId}
              onClick={() => setView(viewId)}
              onKeyDown={handleTabKey}
            >
              <Icon size={15} /> <span>{label}</span>
              {viewId === "jobs" && <small>Planned</small>}
            </button>
          ))}
        </div>
        <div className="ff-sidebar-spacer" />
        <button className="ff-sidebar-utility" type="button" disabled>
          <CircleHelp size={15} />
          <span>Help centre</span>
        </button>
        <button className="ff-sidebar-utility" type="button" disabled>
          <Settings size={15} />
          <span>Settings</span>
        </button>
        <div className="ff-demo-profile">
          <span className="ff-avatar">AA</span>
          <span>
            <strong>Avery</strong>
            <small>Owner</small>
          </span>
          <ChevronDown size={12} />
        </div>
      </aside>

      <div className="ff-dashboard-main">
        <header className="ff-dashboard-topbar">
          <div>
            <p>Workspace / {current.label}</p>
            <h2>{current.label}</h2>
          </div>
          <div>
            <span className="ff-demo-label">Fictional data</span>
            <button type="button" aria-label="Notifications" disabled>
              <Bell size={16} />
            </button>
            <button type="button" className="ff-demo-primary" disabled>
              New entry
            </button>
          </div>
        </header>
        <div
          id={`${id}-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${activeIndex}`}
          tabIndex={0}
          className="ff-dashboard-content"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={view}
              initial={reduced ? false : { opacity: 0, y: 7 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: reduced ? 0 : 0.2 }}
            >
              {view === "overview" && (
                <OverviewPanel showJobs={() => activateTab(2)} />
              )}
              {view === "customers" && <CustomersPanel />}
              {view === "jobs" && <JobsPanel />}
              {view === "team" && <TeamPanel />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
