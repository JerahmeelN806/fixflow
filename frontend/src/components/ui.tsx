import type { ButtonHTMLAttributes, InputHTMLAttributes } from "react";
import { AlertCircle, Wrench } from "lucide-react";
export function Logo({ size = "default" }: { size?: "default" | "sidebar" }) {
  const isSidebar = size === "sidebar";
  return (
    <div
      className={`flex items-center gap-3 font-heading font-extrabold ${isSidebar ? "text-[22px]" : "text-xl"}`}
    >
      <span
        className={`grid place-items-center bg-lime ${isSidebar ? "h-12 w-12 rounded-xl" : "h-8 w-8 rounded-md"}`}
      >
        <Wrench size={isSidebar ? 22 : 18} strokeWidth={1.75} />
      </span>
      FixFlow
    </div>
  );
}
export function Button({
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={`btn-primary ${className}`} {...props} />;
}
export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className="input" {...props} />;
}
export function Alert({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="alert flex gap-2 border-red/30 bg-red/10 text-graphite"
      role="alert"
      aria-live="polite"
    >
      <AlertCircle size={18} className="shrink-0 text-red" />
      <span>{children}</span>
    </div>
  );
}
export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-red">{error}</span>}
    </label>
  );
}
