import { login } from "@/lib/data/customer"
import { LOGIN_VIEW } from "@/modules/account/templates/login-template"
import ErrorMessage from "@/modules/checkout/components/error-message"
import { SubmitButton } from "@/modules/checkout/components/submit-button"
import Button from "@/modules/common/components/button"
import Input from "@/modules/common/components/input"
import { Checkbox, Text } from "@medusajs/ui"
import { useActionState, useEffect, useState } from "react"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
}

const Login = ({ setCurrentView }: Props) => {
  const [message, formAction] = useActionState(login, null)
  const [isQuoteRedirect, setIsQuoteRedirect] = useState(false)

  useEffect(() => {
    if (typeof window !== "undefined") {
      const reason = new URLSearchParams(window.location.search).get("reason")
      setIsQuoteRedirect(reason === "quote")
    }
  }, [])

  return (
    <div
      className="max-w-sm w-full h-full flex flex-col justify-center gap-6 my-auto"
      data-testid="login-page"
    >
      {isQuoteRedirect && (
        <div
          data-testid="quote-signin-notice"
          className="rounded-control border border-voltra-cyan-text/30 bg-voltra-cyan-soft px-3.5 py-2.5 text-xs font-medium text-voltra-dark"
        >
          Sign in to request a corporate quote — or register a VOLTRA B2B
          company account below.
        </div>
      )}
      <div className="mb-1">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-voltra-cyan-hover font-semibold mb-1.5">
          VOLTRA Australia
        </p>
        <Text className="text-3xl font-bold tracking-tight text-voltra-dark text-left">
          Welcome to VOLTRA
        </Text>
        <Text className="text-xs text-text-secondary mt-1">
          Sign in to access your VOLTRA retail and B2B account area.
        </Text>
      </div>
      <form className="w-full" action={formAction}>
        <div className="flex flex-col w-full gap-y-2">
          <Input
            label="Email"
            name="email"
            type="email"
            title="Enter a valid email address."
            autoComplete="email"
            required
            data-testid="email-input"
          />
          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            data-testid="password-input"
          />
          <div className="flex flex-col gap-2 w-full border-b border-neutral-200 my-6" />
          <div className="flex items-center gap-2">
            <Checkbox
              id="remember_me"
              name="remember_me"
              aria-label="Remember me"
              data-testid="remember-me-checkbox"
            />
            <label
              htmlFor="remember_me"
              className="text-neutral-950 text-base-regular cursor-pointer select-none"
            >
              Remember me
            </label>
          </div>
        </div>
        <ErrorMessage error={message} data-testid="login-error-message" />
        <div className="flex flex-col gap-2">
          <SubmitButton data-testid="sign-in-button" className="w-full mt-6">
            Log in
          </SubmitButton>
          <Button
            variant="secondary"
            onClick={() => setCurrentView(LOGIN_VIEW.REGISTER)}
            className="w-full h-10"
            data-testid="register-button"
          >
            Register
          </Button>
        </div>
      </form>
    </div>
  )
}

export default Login
