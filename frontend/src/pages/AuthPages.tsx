import { useState } from "react";
import { useForm } from "react-hook-form";
import type {
  FieldPath,
  FieldValues,
  UseFormRegisterReturn,
  UseFormSetError,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { Check, Eye, EyeOff, Mail } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { queryClient } from "../lib/query-client";
import { getMe, meKey } from "../features/auth/auth";
import { Input } from "../components/ui";
import { Action, FieldControl, Notice } from "../components/workspace-ui";
import { AuthLayout } from "../layouts/AuthLayout";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});
const registerSchema = z
  .object({
    firstName: z.string().trim().min(1, "First name is required").max(50),
    lastName: z.string().trim().min(1, "Last name is required").max(50),
    email: z.string().trim().email("Enter a valid email"),
    password: z.string().min(10, "Use at least 10 characters").max(128),
  })
  .superRefine(({ firstName, lastName }, ctx) => {
    const name = `${firstName.trim()} ${lastName.trim()}`;
    if (name.length < 2 || name.length > 100)
      ctx.addIssue({
        code: "custom",
        message: "Your full name must be between 2 and 100 characters",
        path: ["firstName"],
      });
  });
type Login = z.infer<typeof loginSchema>;
type Register = z.infer<typeof registerSchema>;

function Password({
  register,
  error,
  autoComplete,
  helper,
  requirementMet,
}: {
  register: UseFormRegisterReturn<"password">;
  error?: string;
  autoComplete: string;
  helper?: string;
  requirementMet?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <FieldControl label="Password" id="password" error={error}>
      <div className="relative">
        <Input
          id="password"
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          className="auth-password-input"
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? "password-help" : helper ? "password-hint" : undefined
          }
          {...register}
        />
        <button
          type="button"
          className="auth-password-toggle"
          aria-pressed={show}
          aria-label={show ? "Hide password" : "Show password"}
          onClick={() => setShow(!show)}
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {helper && (
        <span
          id="password-hint"
          className="auth-password-hint"
          data-met={requirementMet || undefined}
        >
          {requirementMet && <Check size={14} aria-hidden="true" />}
          {helper}
        </span>
      )}
    </FieldControl>
  );
}
function FormAlert({ children }: { children: React.ReactNode }) {
  return <Notice>{children}</Notice>;
}
function applyErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  setMessage: (message: string) => void,
  fields: readonly FieldPath<T>[],
) {
  if (error instanceof ApiError) {
    error.errors.forEach((issue) => {
      const field = fields.find(
        (name) => name === (issue.field === "name" ? "firstName" : issue.field),
      );
      if (field) setError(field, { message: issue.message });
    });
    setMessage(error.message);
  } else setMessage("Something went wrong. Please try again.");
}
function SubmitButton({
  loading,
  children,
}: {
  loading: boolean;
  children: string;
}) {
  return (
    <Action type="submit" className="w-full" busy={loading}>
      {children}
    </Action>
  );
}
function EmailField({
  error,
  register,
}: {
  error?: string;
  register: UseFormRegisterReturn<"email">;
}) {
  return (
    <FieldControl label="Email address" id="email" error={error}>
      <div className="relative">
        <Mail className="auth-input-icon" size={18} aria-hidden="true" />
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "email-help" : undefined}
          {...register}
        />
      </div>
    </FieldControl>
  );
}

export function LoginPage() {
  const nav = useNavigate();
  const [message, setMessage] = useState("");
  const f = useForm<Login>({ resolver: zodResolver(loginSchema) });
  const submit = async (data: Login) => {
    setMessage("");
    try {
      await api("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify(data),
      });
      const me = await queryClient.fetchQuery({
        queryKey: meKey,
        queryFn: getMe,
      });
      nav(me.business ? "/" : "/waiting");
    } catch (error) {
      applyErrors(error, f.setError, setMessage, ["email", "password"]);
    }
  };
  return (
    <AuthLayout
      mode="login"
      title="Welcome back"
      subtitle="Sign in to your FixFlow workspace."
      footer={
        <>
          New to FixFlow?{" "}
          <Link className="auth-link" to="/register">
            Create an account
          </Link>
        </>
      }
    >
      <form className="auth-form" noValidate onSubmit={f.handleSubmit(submit)}>
        {message && <FormAlert>{message}</FormAlert>}
        <EmailField
          error={f.formState.errors.email?.message}
          register={f.register("email")}
        />
        <Password
          register={f.register("password")}
          error={f.formState.errors.password?.message}
          autoComplete="current-password"
        />
        <SubmitButton loading={f.formState.isSubmitting}>
          {f.formState.isSubmitting ? "Signing in…" : "Sign in"}
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}
export function RegisterPage() {
  const nav = useNavigate();
  const [message, setMessage] = useState("");
  const [accountExists, setAccountExists] = useState(false);
  const f = useForm<Register>({ resolver: zodResolver(registerSchema) });
  const submit = async (data: Register) => {
    setMessage("");
    setAccountExists(false);
    try {
      const name = `${data.firstName.trim()} ${data.lastName.trim()}`;
      await api("/api/v1/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name,
          email: data.email,
          password: data.password,
        }),
      });
      await api("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: data.email, password: data.password }),
      });
      const current = await getMe();
      queryClient.setQueryData(meKey, current);
      nav(current.business ? "/" : "/onboarding/business", {
        replace: true,
        flushSync: true,
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setMessage(error.message);
        setAccountExists(true);
      } else
        applyErrors(error, f.setError, setMessage, [
          "firstName",
          "lastName",
          "email",
          "password",
        ]);
    }
  };
  const password = f.watch("password");
  return (
    <AuthLayout
      mode="register"
      title="Create an account"
      subtitle="Set up your own repair business or join your team’s workspace."
      footer={
        <>
          Already have an account?{" "}
          <Link className="auth-link" to="/login">
            Sign in
          </Link>
        </>
      }
    >
      <form className="auth-form" noValidate onSubmit={f.handleSubmit(submit)}>
        {message && (
          <FormAlert>
            {message}
            {accountExists && (
              <>
                {" "}
                If you already have an account,{" "}
                <Link className="auth-alert-link" to="/login">
                  sign in
                </Link>
                .
              </>
            )}
          </FormAlert>
        )}
        <div className="auth-name-fields">
          <FieldControl
            label="First name"
            id="firstName"
            error={f.formState.errors.firstName?.message}
          >
            <Input
              id="firstName"
              autoComplete="given-name"
              placeholder="Ada"
              aria-invalid={Boolean(f.formState.errors.firstName)}
              aria-describedby={
                f.formState.errors.firstName ? "firstName-help" : undefined
              }
              {...f.register("firstName")}
            />
          </FieldControl>
          <FieldControl
            label="Last name"
            id="lastName"
            error={f.formState.errors.lastName?.message}
          >
            <Input
              id="lastName"
              autoComplete="family-name"
              placeholder="Lovelace"
              aria-invalid={Boolean(f.formState.errors.lastName)}
              aria-describedby={
                f.formState.errors.lastName ? "lastName-help" : undefined
              }
              {...f.register("lastName")}
            />
          </FieldControl>
        </div>
        <EmailField
          error={f.formState.errors.email?.message}
          register={f.register("email")}
        />
        <Password
          register={f.register("password")}
          error={f.formState.errors.password?.message}
          autoComplete="new-password"
          helper="Use 10 to 128 characters."
          requirementMet={Boolean(
            password && password.length >= 10 && password.length <= 128,
          )}
        />
        <SubmitButton loading={f.formState.isSubmitting}>
          {f.formState.isSubmitting ? "Creating account…" : "Create account"}
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}
