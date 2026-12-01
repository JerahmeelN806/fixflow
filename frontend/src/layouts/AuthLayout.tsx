import { Link } from "react-router-dom";

import { Logo } from "../components/ui";

export function AuthLayout({ children, title, subtitle, mode, footer }: {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  mode: "login" | "register";
  footer: React.ReactNode;
}) {
  const isRegister = mode === "register";
  return (
    <main className="auth-layout min-h-screen lg:grid lg:grid-cols-2">
      <aside className="auth-panel relative hidden overflow-hidden bg-graphite p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-lime/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 opacity-[.07] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:18px_18px]" />
        <Link to="/" className="relative w-fit" aria-label="FixFlow home"><Logo /></Link>
        <div>
          <span className="rounded-full bg-lime/15 px-3 py-1 text-xs font-semibold text-lime">REPAIR MANAGEMENT, SIMPLIFIED</span>
          <h2 className="mt-6 max-w-md font-heading text-[48px] font-semibold leading-tight tracking-[-0.02em]">Keep every repair moving.</h2>
          <p className="mt-5 max-w-sm text-slate-300">FixFlow gives your team one calm, clear place to manage customers and repair work.</p>
        </div>
        <div aria-hidden="true" className="auth-ticket rounded-xl border border-white/10 bg-white/5 p-5 text-sm text-slate-300 backdrop-blur">
          <p className="text-[11px] font-medium tracking-wider text-slate-400">PREVIEW</p>
          <div className="mt-3 flex justify-between"><div><p className="font-semibold text-white">#RF-1048</p><p className="mt-1">MacBook Pro 14</p></div><span className="inline-flex h-fit rounded-full bg-amber/15 px-2.5 py-1 text-xs text-amber">In progress</span></div>
          <div className="mt-5 flex justify-between text-xs"><span>Received</span><span>Diagnosed</span><span>In progress</span><span>Ready</span></div>
          <div className="mt-2 h-1 rounded bg-white/10"><div className="auth-ticket-progress h-full w-3/4 rounded bg-lime" /></div>
          <div className="mt-5 flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-full bg-lime text-xs font-semibold text-graphite">JN</span><span>Technician assigned</span></div>
        </div>
        <p className="text-sm text-slate-400">© FixFlow 2026</p>
      </aside>
      <section className="auth-stage relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-10 text-white sm:p-8">
        <div className="auth-stage-glow auth-stage-glow-lime" />
        <div className="auth-stage-glow auth-stage-glow-blue" />
        <div className="relative z-10 w-full max-w-[440px]">
          <div className="mb-8 flex justify-center lg:hidden"><Link to="/" aria-label="FixFlow home"><Logo /></Link></div>
          <div className="auth-card">
            <nav className="auth-toggle" aria-label="Authentication pages">
              <Link to="/register" aria-current={isRegister ? "page" : undefined} className={isRegister ? "auth-toggle-active" : ""}>Sign up</Link>
              <Link to="/login" aria-current={!isRegister ? "page" : undefined} className={!isRegister ? "auth-toggle-active" : ""}>Sign in</Link>
            </nav>
            <header className="mt-8"><h1 className="font-heading text-[28px] font-semibold leading-tight tracking-[-0.02em]">{title}</h1><p className="mt-2 text-sm text-slate-300">{subtitle}</p></header>
            {children}
          </div>
          <div className="mt-6 text-center text-sm text-slate-300">{footer}</div>
        </div>
      </section>
    </main>
  );
}
