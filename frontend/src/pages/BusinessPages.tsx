import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { Copy, Check } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { queryClient } from "../lib/query-client";
import { meKey, useMe } from "../features/auth/auth";
import { Alert, Button, Field, Input, Logo } from "../components/ui";
const schema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(255).optional(),
});
type Form = z.infer<typeof schema>;
export function BusinessOnboarding() {
  const nav = useNavigate();
  const [message, setMessage] = useState("");
  const f = useForm<Form>({ resolver: zodResolver(schema) });
  const submit = async (data: Form) => {
    try {
      await api("/api/v1/businesses", {
        method: "POST",
        body: JSON.stringify(data),
      });
      await queryClient.invalidateQueries({ queryKey: meKey });
      nav("/");
    } catch (e) {
      setMessage(
        e instanceof ApiError
          ? e.message
          : "Something went wrong. Please try again.",
      );
    }
  };
  const signOut = async () => {
    await api("/api/v1/auth/logout", { method: "POST" });
    queryClient.clear();
    nav("/login");
  };
  return (
    <main className="workspace-stage grid min-h-screen place-items-center p-6">
      <section className="w-full max-w-lg">
        <Logo />
        <div className="card mt-10 p-7">
          <p className="text-xs font-bold text-slate">STEP 1 OF 2</p>
          <div className="mt-2 flex gap-1">
            <div className="h-1 flex-1 rounded bg-lime" />
            <div className="h-1 flex-1 rounded bg-border" />
          </div>
          <h1 className="mt-7 font-heading text-3xl font-extrabold">
            Create your business
          </h1>
          <p className="mt-2 text-sm text-slate">
            This is the workspace your team will share.
          </p>
          <p className="mt-2 text-sm text-slate">
            You'll be the owner and can invite your team later.
          </p>
          <form className="mt-7 space-y-5" onSubmit={f.handleSubmit(submit)}>
            {message && <Alert>{message}</Alert>}
            <Field
              label="Business name"
              error={f.formState.errors.name?.message}
            >
              <Input
                placeholder="e.g. Njoku Repairs"
                autoComplete="organization"
                {...f.register("name")}
              />
            </Field>
            <Field
              label="Phone (Optional)"
              error={f.formState.errors.phone?.message}
            >
              <Input
                placeholder="0801 234 5678"
                type="tel"
                autoComplete="tel"
                {...f.register("phone")}
              />
            </Field>
            <Field
              label="Address (Optional)"
              error={f.formState.errors.address?.message}
            >
              <Input
                placeholder="Street, area, city"
                autoComplete="street-address"
                {...f.register("address")}
              />
            </Field>
            <Button className="w-full" disabled={f.formState.isSubmitting}>
              {f.formState.isSubmitting
                ? "Creating workspace…"
                : "Create business"}
            </Button>
            <button
              type="button"
              className="w-full text-sm text-slate underline"
              onClick={signOut}
            >
              Sign out
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
export function WaitingPage() {
  const nav = useNavigate();
  const { data } = useMe();
  const [copied, setCopied] = useState(false);
  const email = data?.user.email ?? "your email";
  const refresh = async () => {
    const me = await queryClient.fetchQuery({
      queryKey: meKey,
      queryFn: () => api<{ business: unknown }>("/api/v1/auth/me"),
    });
    if (me.business) nav("/");
  };
  const logout = async () => {
    await api("/api/v1/auth/logout", { method: "POST" });
    queryClient.clear();
    nav("/login");
  };
  return (
    <main className="workspace-stage grid min-h-screen place-items-center p-6">
      <section className="card w-full max-w-xl p-8 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-lime font-heading font-extrabold">
          ✓
        </div>
        <h1 className="mt-5 font-heading text-3xl font-extrabold">
          Awaiting an invitation
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-slate">
          Ask your business owner or manager to add you using this email
          address:
        </p>
        <button
          className="mx-auto mt-6 flex items-center gap-2 rounded-md border border-border bg-canvas px-3 py-2 text-sm"
          onClick={() => {
            navigator.clipboard.writeText(email);
            setCopied(true);
          }}
        >
          {email}
          {copied ? <Check size={15} /> : <Copy size={15} />}
        </button>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Button onClick={refresh}>Check for invitation</Button>
          <Link
            className="btn border border-border bg-white"
            to="/onboarding/business"
          >
            Create your business
          </Link>
        </div>
        <div className="mt-6 rounded-md border border-border bg-canvas p-3 text-left text-sm text-slate">
          <strong className="text-graphite">Awaiting invitation?</strong>
          <p className="mt-1">
            Once you're added to a business, check again to get access.
          </p>
        </div>
        <p className="mt-6 text-sm text-slate">
          Logged in as {data?.user.name ?? ""} ·{" "}
          <button className="underline" onClick={logout}>
            Sign out
          </button>
        </p>
        <p className="mt-8 text-xs text-slate">
          © FixFlow {new Date().getFullYear()}
        </p>
      </section>
    </main>
  );
}
