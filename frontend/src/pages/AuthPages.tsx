import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, Mail } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { queryClient } from "../lib/query-client";
import { meKey } from "../features/auth/auth";
import { Button, Input } from "../components/ui";
import { AuthLayout } from "../layouts/AuthLayout";

const loginSchema = z.object({ email: z.string().trim().email("Enter a valid email"), password: z.string().min(1, "Password is required") });
const registerSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(50),
  lastName: z.string().trim().min(1, "Last name is required").max(50),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(10, "Use at least 10 characters").max(128),
}).superRefine(({ firstName, lastName }, ctx) => {
  const name = `${firstName.trim()} ${lastName.trim()}`;
  if (name.length < 2 || name.length > 100) ctx.addIssue({ code: "custom", message: "Your full name must be between 2 and 100 characters", path: ["firstName"] });
});
type Login = z.infer<typeof loginSchema>;
type Register = z.infer<typeof registerSchema>;

function Field({ label, htmlFor, error, children, action }: { label: string; htmlFor: string; error?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return <div><div className="mb-1 flex items-center justify-between gap-3"><label className="auth-label" htmlFor={htmlFor}>{label}</label>{action}</div>{children}{error && <p className="auth-field-error">{error}</p>}</div>;
}
function Password({ register, error, autoComplete, helper, strength, forgotPassword }: { register: ReturnType<typeof useForm<Login | Register>>["register"]; error?: string; autoComplete: string; helper?: string; strength?: number; forgotPassword?: boolean }) {
  const [show, setShow] = useState(false);
  return <Field label="Password" htmlFor="password" error={error} action={forgotPassword ? <span className="group relative inline-flex"><button type="button" disabled className="auth-forgot">Forgot password?</button><span className="tooltip right-0 top-full mt-1 whitespace-nowrap">Coming soon</span></span> : undefined}>
    <div className="relative"><Input id="password" type={show ? "text" : "password"} autoComplete={autoComplete} aria-invalid={Boolean(error)} {...register("password" as never)} /><button type="button" className="auth-password-toggle" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
    {helper && <span className="mt-1.5 block text-xs text-slate-300">{helper}</span>}
    {strength !== undefined && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-lime transition-[width]" style={{ width: `${strength}%` }} /></div>}
  </Field>;
}
function FormAlert({ children }: { children: React.ReactNode }) { return <div className="auth-alert" role="alert" aria-live="polite"><AlertCircle size={18} className="shrink-0" /><span>{children}</span></div>; }
function applyErrors(error: unknown, setError: (name: never, error: { message: string }) => void, setMessage: (message: string) => void) {
  if (error instanceof ApiError) { error.errors.forEach((issue) => { if (issue.field) setError((issue.field === "name" ? "firstName" : issue.field) as never, { message: issue.message }); }); setMessage(error.status === 429 ? "Too many attempts. Please wait a little and try again." : error.message); } else setMessage("Something went wrong. Please try again.");
}
function SubmitButton({ loading, children }: { loading: boolean; children: string }) { return <Button className="w-full" disabled={loading} aria-busy={loading}>{loading && <span className="auth-spinner" aria-hidden="true" />}{children}</Button>; }
function EmailField({ error, register }: { error?: string; register: ReturnType<typeof useForm<Login | Register>>["register"] }) { return <Field label="Email address" htmlFor="email" error={error}><div className="relative"><Mail className="auth-input-icon" size={18} aria-hidden="true" /><Input id="email" type="email" autoComplete="email" placeholder="you@example.com" aria-invalid={Boolean(error)} {...register("email" as never)} /></div></Field>; }

export function LoginPage() {
  const nav = useNavigate(); const [message, setMessage] = useState(""); const f = useForm<Login>({ resolver: zodResolver(loginSchema) });
  const submit = async (data: Login) => { setMessage(""); try { await api("/api/v1/auth/login", { method: "POST", body: JSON.stringify(data) }); const me = await queryClient.fetchQuery({ queryKey: meKey, queryFn: () => api<{ business: unknown }>("/api/v1/auth/me") }); nav(me.business ? "/" : "/waiting"); } catch (error) { applyErrors(error, f.setError, setMessage); } };
  return <AuthLayout mode="login" title="Welcome back" subtitle="Sign in to your FixFlow workspace." footer={<>New to FixFlow? <Link className="auth-link" to="/register">Create an account</Link></>}><form className="auth-form mt-8 space-y-5" onSubmit={f.handleSubmit(submit)}>{message && <FormAlert>{message}</FormAlert>}<EmailField error={f.formState.errors.email?.message} register={f.register} /><Password register={f.register} error={f.formState.errors.password?.message} autoComplete="current-password" forgotPassword /><SubmitButton loading={f.formState.isSubmitting}>{f.formState.isSubmitting ? "Signing in…" : "Sign in"}</SubmitButton></form></AuthLayout>;
}
export function RegisterPage() {
  const nav = useNavigate(); const [message, setMessage] = useState(""); const [accountExists, setAccountExists] = useState(false); const f = useForm<Register>({ resolver: zodResolver(registerSchema) });
  const submit = async (data: Register) => { setMessage(""); setAccountExists(false); try { const name = `${data.firstName.trim()} ${data.lastName.trim()}`; await api("/api/v1/auth/register", { method: "POST", body: JSON.stringify({ name, email: data.email, password: data.password }) }); await api("/api/v1/auth/login", { method: "POST", body: JSON.stringify({ email: data.email, password: data.password }) }); await queryClient.invalidateQueries({ queryKey: meKey }); nav("/onboarding/business"); } catch (error) { if (error instanceof ApiError && error.status === 409) { setMessage(error.message); setAccountExists(true); } else applyErrors(error, f.setError, setMessage); } };
  const password = f.watch("password");
  return <AuthLayout mode="register" title="Create an account" subtitle="Create your account to get started." footer={<>Already have an account? <Link className="auth-link" to="/login">Sign in</Link></>}><form className="auth-form mt-8 space-y-5" onSubmit={f.handleSubmit(submit)}>{message && <FormAlert>{message}{accountExists && <> If you already have an account, <Link className="auth-alert-link" to="/login">sign in</Link>.</>}</FormAlert>}<div className="grid grid-cols-2 gap-3 max-[420px]:grid-cols-1"><Field label="First name" htmlFor="firstName" error={f.formState.errors.firstName?.message}><Input id="firstName" autoComplete="given-name" placeholder="Ada" aria-invalid={Boolean(f.formState.errors.firstName)} {...f.register("firstName")} /></Field><Field label="Last name" htmlFor="lastName" error={f.formState.errors.lastName?.message}><Input id="lastName" autoComplete="family-name" placeholder="Lovelace" aria-invalid={Boolean(f.formState.errors.lastName)} {...f.register("lastName")} /></Field></div><EmailField error={f.formState.errors.email?.message} register={f.register} /><Password register={f.register} error={f.formState.errors.password?.message} autoComplete="new-password" helper="At least 10 characters" strength={password ? Math.min(100, Math.max(33, password.length * 6)) : 0} /><SubmitButton loading={f.formState.isSubmitting}>{f.formState.isSubmitting ? "Creating account…" : "Create account"}</SubmitButton></form></AuthLayout>;
}
