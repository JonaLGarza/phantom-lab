import * as React from "react";
import { Input as ShadInput } from "./input";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    return (
      <div className="space-y-1">
        {label && <label htmlFor={inputId} className="block text-sm font-medium mb-1">{label}</label>}
        <ShadInput
          ref={ref}
          id={inputId}
          className={className}
          aria-invalid={!!error || undefined}
          {...props}
        />
        {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      </div>
    );
  }
);

Input.displayName = "Input";

export default Input;