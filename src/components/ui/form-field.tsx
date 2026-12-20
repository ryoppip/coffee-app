import type { ComponentProps } from "react";

type BaseProps = {
  label: string;
  name: string;
  error?: string;
  hint?: string;
};

const CONTROL =
  "w-full rounded-lg border bg-paper px-4 py-3 text-[0.95rem] text-ink placeholder:text-ink-muted/60 transition-colors duration-300 focus:border-coffee focus:outline-none focus-visible:outline-none";

function describedBy(name: string, error?: string, hint?: string): string | undefined {
  const ids = [hint ? `${name}-hint` : null, error ? `${name}-error` : null].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

function FieldShell({ label, name, error, hint, required, children }: BaseProps & { required?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={name} className="text-sm tracking-[0.08em] text-ink">
        {label}
        {required ? <span className="ml-2 text-xs text-olive">必須</span> : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${name}-hint`} className="text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${name}-error`} className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type TextFieldProps = BaseProps & Omit<ComponentProps<"input">, "name" | "id">;

export function TextField({ label, name, error, hint, required, className = "", ...props }: TextFieldProps) {
  return (
    <FieldShell label={label} name={name} error={error} hint={hint} required={required}>
      <input
        id={name}
        name={name}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, error, hint)}
        className={`${CONTROL} ${error ? "border-danger" : "border-line"} ${className}`}
        {...props}
      />
    </FieldShell>
  );
}

type TextAreaFieldProps = BaseProps & Omit<ComponentProps<"textarea">, "name" | "id">;

export function TextAreaField({ label, name, error, hint, required, className = "", ...props }: TextAreaFieldProps) {
  return (
    <FieldShell label={label} name={name} error={error} hint={hint} required={required}>
      <textarea
        id={name}
        name={name}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, error, hint)}
        className={`${CONTROL} min-h-32 leading-relaxed ${error ? "border-danger" : "border-line"} ${className}`}
        {...props}
      />
    </FieldShell>
  );
}
