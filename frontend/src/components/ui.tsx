import type { InputHTMLAttributes } from "react";
export function Logo() {
  return (
    <span className="fixflow-wordmark">
      <span className="fixflow-mark" aria-hidden="true" />
      FixFlow
    </span>
  );
}
export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`ui-input ${className}`} />;
}
