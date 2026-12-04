import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { Check, Copy, Mail, Store } from "lucide-react";
import { api } from "../lib/api";
import { queryClient } from "../lib/query-client";
import { getMe, meKey, useMe } from "../features/auth/auth";
import { SignOutDialog } from "../features/auth/SignOutDialog";
import { Input, Logo } from "../components/ui";
import { AppearancePicker } from "../components/AppearancePicker";
import {
  Action,
  FieldControl,
  Notice,
  Panel,
} from "../components/workspace-ui";
import { errorMessage } from "../features/workspace/data";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your business name.").max(100),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(255).optional(),
});
type Form = z.infer<typeof schema>;

function SetupLayout({
  step,
  children,
}: {
  step: 1 | 2;
  children: React.ReactNode;
}) {
  const [signOut, setSignOut] = useState(false);
  return (
    <main className="app-surface setup-layout">
      <header className="setup-top">
        <Logo />
        <div className="setup-top-actions">
          <AppearancePicker compact />
          <Action tone="quiet" onClick={() => setSignOut(true)}>
            Sign out
          </Action>
        </div>
      </header>
      <div className="setup-content">
        <div className="setup-progress-wrap">
          <svg
            className="setup-connector"
            viewBox="0 0 300 22"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M2 19 C45 19 61 3 112 3 S162 19 205 19 S252 3 298 3"
              pathLength="1"
            />
          </svg>
          <ol className="setup-progress" aria-label="Workspace setup progress">
            <li aria-current={step === 1 ? "step" : undefined}>
              <span>
                <Check size={15} />
              </span>{" "}
              Account created
            </li>
            <li aria-current={step === 2 ? "step" : undefined}>
              <span>2</span> Workspace setup
            </li>
          </ol>
        </div>
        <Panel className="setup-panel">{children}</Panel>
      </div>
      {signOut && <SignOutDialog onClose={() => setSignOut(false)} />}
    </main>
  );
}

export function BusinessOnboarding() {
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [created, setCreated] = useState(false);
  const f = useForm<Form>({ resolver: zodResolver(schema) });
  async function submit(data: Form) {
    setMessage("");
    try {
      await api("/api/v1/businesses", {
        method: "POST",
        body: JSON.stringify(data),
      });
      setCreated(true);
      await queryClient.invalidateQueries({ queryKey: meKey });
    } catch (failure) {
      setMessage(errorMessage(failure));
    }
  }
  return (
    <SetupLayout step={2}>
      <span className="ui-icon setup-icon">
        {created ? <Check size={23} /> : <Store size={23} />}
      </span>
      {created ? (
        <>
          <h1>Your workspace is ready</h1>
          <p className="setup-description">
            You’re the owner. You can add customers and give your team access
            from your new workspace.
          </p>
          <Action
            className="setup-full"
            onClick={() => navigate("/", { replace: true })}
          >
            Open workspace
          </Action>
        </>
      ) : (
        <>
          <h1>Create your business</h1>
          <p className="setup-description">
            Start with your business name. You can update the other details
            later.
          </p>
          <form
            className="ui-form"
            noValidate
            onSubmit={f.handleSubmit(submit)}
          >
            {message && <Notice>{message}</Notice>}
            {(
              [
                {
                  name: "name",
                  label: "Business name",
                  placeholder: "e.g. Northline Repairs",
                  autocomplete: "organization",
                },
                {
                  name: "phone",
                  label: "Phone (optional)",
                  placeholder: "Your shop’s phone number",
                  autocomplete: "tel",
                },
                {
                  name: "address",
                  label: "Address (optional)",
                  placeholder: "Street, area, city",
                  autocomplete: "street-address",
                },
              ] as const
            ).map(({ name, label, placeholder, autocomplete }) => {
              const error = f.formState.errors[name]?.message;
              return (
                <FieldControl key={name} id={name} label={label} error={error}>
                  <Input
                    id={name}
                    placeholder={placeholder}
                    autoComplete={autocomplete}
                    type={name === "phone" ? "tel" : "text"}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${name}-help` : undefined}
                    {...f.register(name)}
                  />
                </FieldControl>
              );
            })}
            <Action type="submit" busy={f.formState.isSubmitting}>
              {f.formState.isSubmitting
                ? "Creating workspace…"
                : "Create business"}
            </Action>
          </form>
          <p className="setup-alternate">
            Joining a team? <Link to="/waiting">Check for your invitation</Link>
          </p>
        </>
      )}
    </SetupLayout>
  );
}

export function WaitingPage() {
  const navigate = useNavigate();
  const { data } = useMe();
  const [copied, setCopied] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checked, setChecked] = useState(false);
  const [message, setMessage] = useState("");
  const email = data?.user.email ?? "";
  async function refresh() {
    setMessage("");
    setChecking(true);
    try {
      const current = await queryClient.fetchQuery({
        queryKey: meKey,
        queryFn: getMe,
        staleTime: 0,
      });
      if (current.business) navigate("/", { replace: true });
      else setChecked(true);
    } catch (failure) {
      setMessage(errorMessage(failure));
    } finally {
      setChecking(false);
    }
  }
  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch {
      setMessage(
        "Couldn’t copy your email. You can select and copy it directly.",
      );
    }
  }
  return (
    <SetupLayout step={2}>
      <span className="ui-icon setup-icon">
        <Mail size={23} />
      </span>
      <h1>Join your workspace</h1>
      <p className="setup-description">
        Ask your business owner or manager to add you using the email address
        below.
      </p>
      <div className="setup-email">
        <span>{email}</span>
        <Action
          tone="quiet"
          onClick={copyEmail}
          aria-label="Copy email address"
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </Action>
      </div>
      {copied && (
        <p role="status" className="ui-help">
          Email copied.
        </p>
      )}
      <div className="ui-form">
        {message && <Notice>{message}</Notice>}
        {checked && !message && (
          <p className="ui-help" role="status">
            Your invitation hasn’t arrived yet. Check again after your manager
            adds you.
          </p>
        )}
        <Action onClick={refresh} busy={checking}>
          {checking ? "Checking…" : "Check for invitation"}
        </Action>
      </div>
      <p className="setup-alternate">
        Running your own shop?{" "}
        <Link to="/onboarding/business">Create your business</Link>
      </p>
    </SetupLayout>
  );
}
