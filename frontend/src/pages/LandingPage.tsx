import { useState } from "react";
import { ClipboardList, Store, Users, Wrench } from "lucide-react";
import { Link } from "react-router-dom";
import { Logo } from "../components/ui";

const views = [
  { name: "Overview", icon: ClipboardList, title: "Workspace overview", detail: "See repair activity and the next steps for setting up your shop." },
  { name: "Customers", icon: Users, title: "Customer directory", detail: "Keep names and contact details together under your business." },
  { name: "Workspace", icon: Store, title: "Business workspace", detail: "Give your team a shared workspace with role-based access." },
] as const;

export function LandingPage() {
  const [selected, setSelected] = useState(0);
  const view = views[selected];
  const Icon = view.icon;
  return (
    <main className="product-page">
      <header className="product-nav">
        <Link to="/" aria-label="FixFlow home"><Logo /></Link>
        <nav aria-label="Product navigation">
          <a href="#workflow">How it works</a>
          <Link to="/login">Sign in</Link>
          <Link className="btn-primary" to="/register">Get started</Link>
        </nav>
      </header>
      <section className="product-hero">
        <div className="product-intro">
          <h1>Give your repair shop <em>a place to work.</em></h1>
          <p>Set up your business, organize customer information, and bring your team into one workspace.</p>
          <Link className="btn-primary" to="/register">Create your workspace</Link>
        </div>
        <section className="product-preview" aria-label="Interactive product preview">
          <div className="product-preview-heading"><Wrench size={18} aria-hidden="true" /> Product preview</div>
          <div className="product-preview-layout">
            <div className="product-view-buttons" aria-label="Preview views" role="group">
              {views.map(({ name, icon: ViewIcon }, index) => (
                <button key={name} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}>
                  <ViewIcon size={17} aria-hidden="true" />{name}
                </button>
              ))}
            </div>
            <div className="product-preview-body" aria-live="polite">
              <div className="product-preview-view" key={view.name}>
                <Icon size={28} aria-hidden="true" />
                <h2>{view.title}</h2>
                <p>{view.detail}</p>
                <div className="product-preview-lines" aria-hidden="true"><span /><span /><span /></div>
              </div>
            </div>
          </div>
        </section>
      </section>
      <section className="product-workflow" id="workflow">
        <h2>How FixFlow works</h2>
        <div className="product-features">
          <article><Store aria-hidden="true" /><h3>Set up your business</h3><p>Create a workspace for your shop with its name and contact details.</p></article>
          <article><Users aria-hidden="true" /><h3>Join your team</h3><p>Use your existing email address to join the workspace your business owner adds you to.</p></article>
          <article><ClipboardList aria-hidden="true" /><h3>Get oriented</h3><p>Use the workspace dashboard to see your setup checklist and available tools.</p></article>
        </div>
      </section>
      <section className="product-end">
        <h2>Ready to set up your shop?</h2>
        <Link className="btn-primary" to="/register">Create an account</Link>
      </section>
      <footer className="product-nav"><Logo /><Link to="/login">Sign in to FixFlow</Link></footer>
    </main>
  );
}
