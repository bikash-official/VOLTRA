import { clx, Label } from "@medusajs/ui"
import React, { useEffect, useImperativeHandle, useState } from "react"

import Eye from "@/modules/common/icons/eye"
import EyeOff from "@/modules/common/icons/eye-off"

type InputProps = Omit<
  Omit<React.InputHTMLAttributes<HTMLInputElement>, "size">,
  "placeholder"
> & {
  label: string
  errors?: Record<string, unknown>
  touched?: Record<string, unknown>
  error?: string
  name: string
  topLabel?: string
  colSpan?: 1 | 2
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      type,
      name,
      label,
      touched,
      error,
      required,
      topLabel,
      colSpan = 1,
      className,
      id,
      ...props
    },
    ref
  ) => {
    const inputRef = React.useRef<HTMLInputElement>(null)
    const [showPassword, setShowPassword] = useState(false)
    const [inputType, setInputType] = useState(type)
    const inputId = id || name
    const errorId = `${inputId}-error`

    useEffect(() => {
      if (type === "password" && showPassword) {
        setInputType("text")
      }

      if (type === "password" && !showPassword) {
        setInputType("password")
      }
    }, [type, showPassword])

    useImperativeHandle(ref, () => inputRef.current!)

    return (
      <div className={`flex flex-col w-full`}>
        {topLabel && (
          <Label className="mb-2 txt-compact-medium-plus">{topLabel}</Label>
        )}
        <div className="flex relative z-0 w-full txt-compact-medium">
          <input
            id={inputId}
            type={inputType}
            name={name}
            placeholder=" "
            required={required}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            className={clx(
              "pt-4 pb-1 block w-full h-10 px-3.5 mt-0 bg-ui-bg-field rounded-control appearance-none border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
              error
                ? "border-status-oos focus:border-status-oos"
                : "border-border-subtle hover:border-border-strong focus:border-voltra-cyan-text",
              className
            )}
            {...props}
            ref={inputRef}
          />
          <label
            htmlFor={inputId}
            onClick={() => inputRef.current?.focus()}
            className="flex items-center justify-center mx-3 px-1 transition-all absolute duration-200 top-2.5 -z-1 origin-0 text-text-muted"
          >
            {label}
            {required && <span className="text-status-oos ml-0.5">*</span>}
          </label>
          {type === "password" && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="text-ui-fg-subtle inline-flex min-h-[28px] min-w-[36px] items-center justify-center px-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded-control transition-all duration-150 focus:text-ui-fg-base absolute right-1 top-1.5"
            >
              {showPassword ? <Eye /> : <EyeOff />}
            </button>
          )}
        </div>
        {error && (
          <p
            id={errorId}
            role="alert"
            className="text-xs font-medium text-status-oos mt-1 pl-1"
          >
            {error}
          </p>
        )}
      </div>
    )
  }
)

Input.displayName = "Input"

export default Input
