import { Monitor, Moon, Sun } from "lucide-react";
import { setAppearance, useAppearance } from "../design/appearance";

const options = [
  ["light", "Light", Sun],
  ["dark", "Dark", Moon],
  ["system", "System default", Monitor],
] as const;

export function AppearancePicker({ compact = false }: { compact?: boolean }) {
  const preference = useAppearance();
  return (
    <fieldset
      className={`appearance-picker${compact ? " appearance-compact" : ""}`}
    >
      <legend>Appearance</legend>
      <div>
        {options.map(([value, label, Icon]) => (
          <button
            key={value}
            type="button"
            aria-label={label}
            title={label}
            aria-pressed={preference === value}
            onClick={() => setAppearance(value)}
          >
            <Icon size={16} aria-hidden="true" />
            <span>{label === "System default" ? "System" : label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
