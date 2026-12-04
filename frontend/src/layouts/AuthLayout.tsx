import type { ReactNode } from "react";
import { LayoutDashboard, Store, Users } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import { Logo } from "../components/ui";
import { AppearancePicker } from "../components/AppearancePicker";
import { Avatar, Status } from "../components/workspace-ui";

function ProductIllustration() {
  const reduced = useReducedMotion();
  return (
    <aside className="auth-visual">
      <div className="auth-visual-inner">
        <div className="auth-visual-copy">
          <h2>Keep the front desk and the bench in sync.</h2>
          <p>
            One workspace for your customer records, business details, and team.
          </p>
        </div>
        <motion.div
          className="auth-product"
          aria-hidden="true"
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0 : 0.52 }}
        >
          <div className="auth-product-window">
            <aside>
              <Logo />
              <div>
                <Store size={14} /> Northline Repairs
              </div>
              <div>
                <LayoutDashboard size={14} /> Overview
              </div>
              <div className="auth-product-active">
                <Users size={14} /> Customers
              </div>
            </aside>
            <div className="auth-product-body">
              <header>
                <div>
                  <small>Workspace / Customers</small>
                  <strong>Customers</strong>
                </div>
                <Status>Sample workspace</Status>
              </header>
              <div className="auth-product-list">
                {[
                  ["Amara Okafor", "amara@example.com"],
                  ["Ethan Bello", "ethan@example.com"],
                  ["Mira Ibrahim", "mira@example.com"],
                ].map(([name, email]) => (
                  <div key={email}>
                    <Avatar name={name} />
                    <span>
                      <b>{name}</b>
                      <small>{email}</small>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="auth-product-profile">
            <Avatar name="Amara Okafor" />
            <div>
              <strong>Amara Okafor</strong>
              <small>Customer profile</small>
            </div>
            <Status>Contact on file</Status>
          </div>
        </motion.div>
      </div>
    </aside>
  );
}

export function AuthLayout({
  children,
  title,
  subtitle,
  mode,
  footer,
}: {
  children: ReactNode;
  title: string;
  subtitle: string;
  mode: "login" | "register";
  footer: ReactNode;
}) {
  return (
    <main className="app-surface auth-layout">
      <section className="auth-form-side">
        <header className="auth-brand-bar">
          <Link to="/" aria-label="FixFlow home">
            <Logo />
          </Link>
          <AppearancePicker compact />
        </header>
        <div className="auth-form-wrap">
          <nav className="auth-toggle" aria-label="Authentication pages">
            <Link
              to="/login"
              aria-current={mode === "login" ? "page" : undefined}
            >
              Sign in
            </Link>
            <Link
              to="/register"
              aria-current={mode === "register" ? "page" : undefined}
            >
              Sign up
            </Link>
          </nav>
          <div className="auth-form-enter" key={mode}>
            <h1>{title}</h1>
            <p className="auth-subtitle">{subtitle}</p>
            {children}
            <div className="auth-footer">{footer}</div>
          </div>
        </div>
        <footer className="auth-copyright">
          © {new Date().getFullYear()} FixFlow
        </footer>
      </section>
      <ProductIllustration />
    </main>
  );
}
