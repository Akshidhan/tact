"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";

type PasswordFieldProps = {
  id: string;
  name?: string;
  autoComplete: "current-password" | "new-password";
  enterKeyHint?: "done" | "next" | "go";
  minLength?: number;
  required?: boolean;
  describedBy?: string;
  invalid?: boolean;
  placeholder?: string;
};

export function PasswordField({
  id,
  name = "password",
  autoComplete,
  enterKeyHint = "done",
  minLength,
  required = true,
  describedBy,
  invalid = false,
  placeholder,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative flex items-center">
      <Input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        enterKeyHint={enterKeyHint}
        minLength={minLength}
        required={required}
        placeholder={placeholder}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        className="pr-12"
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-pressed={visible}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-1 inline-flex size-10 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {visible ? (
          <EyeOff className="size-4" aria-hidden="true" />
        ) : (
          <Eye className="size-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
