import * as React from "react";
import { CircleAlert, CircleCheck } from "lucide-react";

import { cn } from "@/lib/utils";
import { Label } from "./label";

type ControlProps = {
  id?: string;
  className?: string;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
  "aria-describedby"?: string;
  "aria-required"?: React.AriaAttributes["aria-required"];
  "data-valid"?: boolean;
};

interface FieldProps {
  htmlFor: string;
  label: React.ReactNode;
  required?: boolean;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  valid?: boolean;
  className?: string;
  children: React.ReactElement<ControlProps>;
}

/**
 * Form field from the design system: label with a Mandatory/Optional marker,
 * the control, and helper or error text under it. Wires `id`,
 * `aria-describedby`, `aria-invalid` and `aria-required` onto the single child
 * control and shows the trailing error or success icon.
 *
 * @param htmlFor id given to the child control and used by the label
 * @param error user-safe message; when set the field renders its error state
 * @param valid shows the success state when there is no error
 */
function Field({
  htmlFor,
  label,
  required = false,
  hint,
  error,
  valid = false,
  className,
  children,
}: FieldProps) {
  const hintId = hint ? `${htmlFor}-hint` : undefined;
  const errorId = error ? `${htmlFor}-error` : undefined;
  const describedBy =
    [children.props["aria-describedby"], errorId, hintId]
      .filter(Boolean)
      .join(" ") || undefined;
  const showValid = valid && !error;
  const StateIcon = error ? CircleAlert : showValid ? CircleCheck : null;

  const control = React.cloneElement(children, {
    id: children.props.id ?? htmlFor,
    "aria-describedby": describedBy,
    "aria-invalid": error ? true : children.props["aria-invalid"],
    "aria-required": required || children.props["aria-required"],
    "data-valid": showValid || undefined,
    className: cn(children.props.className, StateIcon && "pr-10"),
  });

  return (
    <div data-slot="field" className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={htmlFor}>{label}</Label>
        <span className="text-p2 text-muted-foreground">
          {required ? "Mandatory" : "Optional"}
        </span>
      </div>
      <div className="relative">
        {control}
        {StateIcon && (
          <StateIcon
            aria-hidden
            className={cn(
              "pointer-events-none absolute top-3.5 right-3.5 size-4",
              error ? "text-destructive" : "text-status-success"
            )}
          />
        )}
      </div>
      {error && (
        <p id={errorId} className="text-p2 text-destructive">
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="text-p2 text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

export { Field };
export type { FieldProps };
