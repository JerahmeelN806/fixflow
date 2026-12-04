import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  BatteryCharging,
  Check,
  CircleDot,
  ClipboardCheck,
  Cpu,
  Gauge,
  Laptop,
  Menu,
  Smartphone,
  Store,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ProductDemo } from "./landing/ProductDemo";
import { useLandingMotion } from "./landing/useLandingMotion";
import { AppearancePicker } from "../components/AppearancePicker";
import "./landing/landing.css";

const navLinks = [
  ["Product", "#product"],
  ["Features", "#features"],
  ["How it works", "#how-it-works"],
  ["About", "#about"],
] as const;

const categories = [
  { label: "Auto repair", icon: Gauge },
  { label: "Electronics repair", icon: Cpu },
  { label: "Device servicing", icon: Smartphone },
  { label: "Maintenance", icon: BatteryCharging },
  { label: "Independent workshops", icon: Store },
] as const;

const customers = [
  {
    initials: "AO",
    name: "Amara Okafor",
    contact: "amara@example.com",
    service: "Screen replacement",
    status: "Active",
  },
  {
    initials: "EB",
    name: "Ethan Bello",
    contact: "ethan@example.com",
    service: "Battery service",
    status: "Returning",
  },
  {
    initials: "MI",
    name: "Mira Ibrahim",
    contact: "mira@example.com",
    service: "Laptop diagnostics",
    status: "New",
  },
] as const;

const team = [
  { initials: "AA", name: "Avery Adeyemi", role: "Owner", jobs: 4 },
  { initials: "MK", name: "Mina Kalu", role: "Technician", jobs: 6 },
  { initials: "JR", name: "Jamie Reed", role: "Front desk", jobs: 3 },
] as const;

const onboardingSteps = [
  {
    number: "01",
    title: "Create your business",
    body: "Add the essentials and shape a workspace around the way your repair business operates.",
    view: "business",
  },
  {
    number: "02",
    title: "Organize your customers and team",
    body: "Bring customer details and team access together in one clear, shared place.",
    view: "people",
  },
  {
    number: "03",
    title: "Manage your daily operations",
    body: "Open your workspace each day with the context your team needs to keep work moving.",
    view: "operations",
  },
] as const;

type OnboardingView = (typeof onboardingSteps)[number]["view"];

function LandingWordmark() {
  return (
    <span className="ff-wordmark">
      <span className="ff-wordmark-icon" aria-hidden="true" />
      FixFlow
    </span>
  );
}

function Navigation() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const reduced = useReducedMotion();
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 900px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    desktop.addEventListener("change", closeOnDesktop);
    closeOnDesktop();
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <header
      className="ff-nav-wrap"
      data-scrolled={scrolled || undefined}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          menuButton.current?.focus();
        }
      }}
    >
      <nav className="ff-nav ff-container" aria-label="Main navigation">
        <a className="ff-nav-logo" href="#top" aria-label="FixFlow home">
          <LandingWordmark />
        </a>
        <div className="ff-nav-links">
          {navLinks.map(([label, href]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </div>
        <div className="ff-nav-actions">
          <Link className="ff-login-link" to="/login">
            Log in
          </Link>
          <Link
            className="ff-button ff-button-dark ff-button-small"
            to="/register"
          >
            Get started
          </Link>
        </div>
        <button
          ref={menuButton}
          className="ff-menu-button"
          type="button"
          aria-controls="ff-mobile-menu"
          aria-expanded={open}
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>
      <AnimatePresence initial={false}>
        {open && (
          <motion.nav
            id="ff-mobile-menu"
            className="ff-mobile-menu"
            aria-label="Mobile navigation"
            initial={reduced ? false : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: reduced ? 0 : 0.22, ease: "easeOut" }}
          >
            <div className="ff-mobile-menu-inner ff-container">
              {navLinks.map(([label, href]) => (
                <a key={href} href={href} onClick={() => setOpen(false)}>
                  {label}
                </a>
              ))}
              <div className="ff-mobile-menu-actions">
                <Link to="/login" onClick={() => setOpen(false)}>
                  Log in
                </Link>
                <Link
                  className="ff-button ff-button-dark"
                  to="/register"
                  onClick={() => setOpen(false)}
                >
                  Get started
                </Link>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

function CustomerPreview() {
  const [selected, setSelected] = useState(0);
  const customer = customers[selected];
  const reduced = useReducedMotion();

  return (
    <div className="ff-mini-customer">
      <div className="ff-mini-list" aria-label="Sample customers">
        {customers.map((item, index) => (
          <button
            type="button"
            key={item.name}
            aria-pressed={selected === index}
            onClick={() => setSelected(index)}
          >
            <span className="ff-avatar" data-tone={index}>
              {item.initials}
            </span>
            <span>
              <strong>{item.name}</strong>
              <small>{item.service}</small>
            </span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          className="ff-customer-detail"
          key={customer.name}
          initial={reduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: reduced ? 0 : 0.18 }}
        >
          <div className="ff-customer-heading">
            <span className="ff-avatar" data-tone={selected}>
              {customer.initials}
            </span>
            <span>
              <strong>{customer.name}</strong>
              <small>{customer.contact}</small>
            </span>
            <span className="ff-status">{customer.status}</span>
          </div>
          <div className="ff-detail-grid">
            <span>
              Last service<strong>{customer.service}</strong>
            </span>
            <span>
              Service history<strong>{selected + 2} visits</strong>
            </span>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function RepairPreview() {
  const [stage, setStage] = useState(1);
  const stages = ["Intake", "Diagnosis", "Repair", "Ready"];
  const statuses = ["Awaiting intake", "Diagnosing", "In repair", "Ready"];

  return (
    <div className="ff-mini-repair">
      <div className="ff-concept-note">
        <span>Workflow preview</span>
        <strong>Planned feature</strong>
      </div>
      <div className="ff-repair-card">
        <div className="ff-repair-topline">
          <span className="ff-device-icon">
            <Laptop size={20} aria-hidden="true" />
          </span>
          <span>
            <small>Repair #FF-1842</small>
            <strong>MacBook Air · No power</strong>
          </span>
          <span className="ff-status">{statuses[stage]}</span>
        </div>
        <div
          className="ff-progress-line"
          aria-label={`Stage ${stage + 1} of 4`}
        >
          <span style={{ width: `${(stage / 3) * 100}%` }} />
        </div>
        <div className="ff-repair-stages">
          {stages.map((label, index) => (
            <button
              type="button"
              key={label}
              data-active={index <= stage || undefined}
              aria-pressed={stage === index}
              onClick={() => setStage(index)}
            >
              <span>{index < stage ? <Check size={12} /> : index + 1}</span>
              {label}
            </button>
          ))}
        </div>
        <div className="ff-assignment">
          <span className="ff-avatar" data-tone="1">
            MK
          </span>
          <span>
            Assigned to<strong>Mina Kalu</strong>
          </span>
          <small>Updated 12m ago</small>
        </div>
      </div>
    </div>
  );
}

function TeamPreview() {
  const [selected, setSelected] = useState(1);
  const member = team[selected];
  const reduced = useReducedMotion();

  return (
    <div className="ff-mini-team">
      <div className="ff-team-roster">
        {team.map((item, index) => (
          <button
            type="button"
            key={item.name}
            aria-pressed={selected === index}
            onClick={() => setSelected(index)}
          >
            <span className="ff-avatar" data-tone={index}>
              {item.initials}
            </span>
            <span>
              <strong>{item.name}</strong>
              <small>{item.role}</small>
            </span>
            <span className="ff-online-dot" aria-label="Available" />
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          className="ff-team-detail"
          key={member.name}
          initial={reduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduced ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: reduced ? 0 : 0.18 }}
        >
          <span className="ff-avatar ff-avatar-large" data-tone={selected}>
            {member.initials}
          </span>
          <strong>{member.name}</strong>
          <small>{member.role}</small>
          <div>
            <span>
              <b>{member.jobs}</b> active assignments
            </span>
            <span className="ff-status">Available</span>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function FeatureCards() {
  return (
    <div className="ff-feature-grid">
      <article className="ff-feature-card" data-ff-reveal>
        <div className="ff-feature-preview">
          <CustomerPreview />
        </div>
        <div className="ff-feature-copy">
          <h3>Know every customer.</h3>
          <p>
            Keep customer contacts and notes in one place. Service history is
            shown as a concept.
          </p>
        </div>
      </article>
      <article className="ff-feature-card" data-ff-reveal>
        <div className="ff-feature-preview">
          <RepairPreview />
        </div>
        <div className="ff-feature-copy">
          <h3>Keep every repair on track.</h3>
          <p>
            Preview how repair progress could move from intake to completion.
          </p>
        </div>
      </article>
      <article className="ff-feature-card" data-ff-reveal>
        <div className="ff-feature-preview">
          <TeamPreview />
        </div>
        <div className="ff-feature-copy">
          <h3>Keep your team connected.</h3>
          <p>
            Give your team a shared workspace with access based on their roles.
          </p>
        </div>
      </article>
    </div>
  );
}

function OnboardingPreview({
  view,
  advance,
}: {
  view: OnboardingView;
  advance: () => void;
}) {
  const reduced = useReducedMotion();
  const transition = { duration: reduced ? 0 : 0.22 };
  const initial = reduced ? false : { opacity: 0, y: 12 };
  const exit = reduced ? undefined : { opacity: 0, y: -6 };

  return (
    <div className="ff-onboarding-stage" aria-live="polite">
      <div className="ff-stage-glow" aria-hidden="true" />
      <AnimatePresence mode="wait" initial={false}>
        {view === "business" && (
          <motion.div
            className="ff-setup-card"
            key="business"
            initial={initial}
            animate={{ opacity: 1, y: 0 }}
            exit={exit}
            transition={transition}
          >
            <span className="ff-setup-icon">
              <Store size={22} />
            </span>
            <small>Step 1 of 3</small>
            <h3>Tell us about your business</h3>
            <div className="ff-setup-field">
              Business name<span>Northline Repairs</span>
            </div>
            <div className="ff-setup-field">
              Address <span>12 Workshop Lane</span>
            </div>
            <button type="button" onClick={advance}>
              Continue
            </button>
          </motion.div>
        )}
        {view === "people" && (
          <motion.div
            className="ff-setup-card ff-people-setup"
            key="people"
            initial={initial}
            animate={{ opacity: 1, y: 0 }}
            exit={exit}
            transition={transition}
          >
            <span className="ff-setup-icon">
              <Users size={22} />
            </span>
            <small>Step 2 of 3</small>
            <h3>Bring your people together</h3>
            <div className="ff-setup-people">
              <span className="ff-avatar" data-tone="0">
                AO
              </span>
              <span className="ff-avatar" data-tone="1">
                MK
              </span>
              <span className="ff-avatar" data-tone="2">
                JR
              </span>
              <span className="ff-avatar ff-avatar-add">+</span>
            </div>
            <p>3 team members · 24 customer records ready</p>
            <button type="button" onClick={advance}>
              Continue
            </button>
          </motion.div>
        )}
        {view === "operations" && (
          <motion.div
            className="ff-setup-card ff-operations-setup"
            key="operations"
            initial={initial}
            animate={{ opacity: 1, y: 0 }}
            exit={exit}
            transition={transition}
          >
            <span className="ff-setup-icon">
              <ClipboardCheck size={22} />
            </span>
            <small>Workspace ready</small>
            <h3>Your day, clearly organized</h3>
            <div className="ff-operation-list">
              <span>
                <CircleDot size={14} /> 24 customer records <b>Sample</b>
              </span>
              <span>
                <CircleDot size={14} /> 3 team members <b>Sample</b>
              </span>
              <span>
                <CircleDot size={14} /> 4 access levels <b>Sample</b>
              </span>
            </div>
            <a className="ff-setup-action" href="#product">
              Explore the workspace
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function HowItWorks() {
  const [active, setActive] = useState(0);
  const stepList = useRef<HTMLOListElement>(null);
  const current = onboardingSteps[active];

  function advancePreview() {
    const next = active + 1;
    setActive(next);
    stepList.current
      ?.querySelectorAll("button")
      [next]?.focus({ preventScroll: true });
  }

  return (
    <section
      className="ff-how ff-section ff-container"
      id="how-it-works"
      tabIndex={-1}
    >
      <div className="ff-how-copy" data-ff-reveal>
        <p className="ff-kicker">How it works</p>
        <h2>Get set up in minutes, not weeks.</h2>
        <p className="ff-section-description">
          Start with the essentials, invite your team, and shape a workspace
          that feels natural from the first day.
        </p>
        <ol className="ff-step-list" ref={stepList}>
          {onboardingSteps.map((step, index) => (
            <li key={step.title} data-active={active === index || undefined}>
              <button
                type="button"
                aria-pressed={active === index}
                onClick={() => setActive(index)}
                aria-controls="ff-onboarding-preview"
              >
                <span aria-hidden="true">{step.number}</span>
                <span>
                  <strong>{step.title}</strong>
                  <small>{step.body}</small>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div id="ff-onboarding-preview" data-ff-reveal>
        <OnboardingPreview view={current.view} advance={advancePreview} />
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section
      className="ff-cta ff-container"
      data-ff-reveal
      aria-labelledby="ff-cta-title"
    >
      <svg className="ff-cta-lines" viewBox="0 0 1200 430" aria-hidden="true">
        <path d="M-120 420C40 250 145 270 270 405S480 515 630 330 900 70 1090 180s230 30 300-70" />
        <path d="M-100 340C70 180 195 235 300 345s240 120 390-80 330-245 520-60 260 40 310-40" />
        <circle cx="1115" cy="65" r="155" />
      </svg>
      <div className="ff-cta-content">
        <h2 id="ff-cta-title">Ready to make repairs simpler?</h2>
        <p>Bring your business, customers and team together with FixFlow.</p>
        <div className="ff-cta-actions">
          <Link className="ff-button ff-button-light" to="/register">
            Get started
          </Link>
          <a className="ff-button ff-button-glass" href="#product">
            Explore FixFlow
          </a>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="ff-footer">
      <div className="ff-container ff-footer-grid">
        <div className="ff-footer-brand">
          <a href="#top" aria-label="FixFlow home">
            <LandingWordmark />
          </a>
          <p>
            A focused workspace for the people who keep repair businesses
            moving.
          </p>
        </div>
        <div>
          <h3>Product</h3>
          <a href="#product">Overview</a>
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
        </div>
        <div>
          <h3>Company</h3>
          <a href="#about">About</a>
          <span>
            Careers <small>Future</small>
          </span>
          <span>
            Contact <small>Future</small>
          </span>
        </div>
        <div>
          <h3>Resources</h3>
          <Link to="/login">Log in</Link>
          <Link to="/register">Create an account</Link>
          <span>
            Help centre <small>Future</small>
          </span>
        </div>
        <div>
          <h3>Legal</h3>
          <span>
            Privacy <small>Future</small>
          </span>
          <span>
            Terms <small>Future</small>
          </span>
        </div>
      </div>
      <div className="ff-container ff-footer-bottom">
        <span>© {new Date().getFullYear()} FixFlow. All rights reserved.</span>
        <span>Built for independent repair businesses.</span>
        <AppearancePicker compact />
      </div>
    </footer>
  );
}

export function LandingPage() {
  const page = useRef<HTMLDivElement>(null);
  useLandingMotion(page);

  return (
    <div className="ff-site" id="top" ref={page}>
      <a className="ff-skip-link" href="#main-content">
        Skip to content
      </a>
      <Navigation />
      <main id="main-content" tabIndex={-1}>
        <section
          className="ff-hero ff-container"
          aria-labelledby="ff-hero-title"
        >
          <div className="ff-hero-glow" aria-hidden="true" />
          <div className="ff-hero-copy">
            <p className="ff-announcement" data-ff-hero>
              <span>New</span>A calmer workspace for repair teams
            </p>
            <h1 id="ff-hero-title">
              <span data-ff-hero>Repair management,</span>
              <span data-ff-hero>
                refreshingly{" "}
                <em>
                  simple.
                  <i data-ff-underline />
                </em>
              </span>
            </h1>
            <p className="ff-hero-description" data-ff-hero>
              Manage your customers, repair jobs and team in one connected
              workspace — so you can spend less time organizing and more time
              growing your business.
            </p>
            <div className="ff-hero-actions" data-ff-hero>
              <Link className="ff-button ff-button-primary" to="/register">
                Get started
              </Link>
              <a className="ff-button ff-button-secondary" href="#product">
                Explore the product
              </a>
            </div>
          </div>
          <div
            className="ff-product-wrap"
            id="product"
            tabIndex={-1}
            data-ff-dashboard
          >
            <ProductDemo />
            <p className="ff-demo-disclaimer">
              Interactive product preview · Fictional sample data · Repair
              workflow planned
            </p>
          </div>
        </section>

        <section
          className="ff-category-strip"
          id="about"
          aria-label="Built for repair businesses"
        >
          <div className="ff-container">
            <p>One workspace, built around repair</p>
            <ul>
              {categories.map(({ label, icon: Icon }) => (
                <li key={label}>
                  <Icon size={17} aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          className="ff-features ff-section ff-container"
          id="features"
          tabIndex={-1}
        >
          <div className="ff-section-heading" data-ff-reveal>
            <p className="ff-kicker">Features</p>
            <h2>Everything you need to keep repairs moving.</h2>
            <p className="ff-section-description">
              One connected workspace for managing your customers, team and
              daily repair operations.
            </p>
          </div>
          <FeatureCards />
        </section>

        <HowItWorks />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
