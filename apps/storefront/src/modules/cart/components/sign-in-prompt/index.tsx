"use client"

import Button from "@/modules/common/components/button"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import LogoIcon from "@/modules/common/icons/logo"
import { Container, Text } from "@medusajs/ui"

const SignInPrompt = () => {
  return (
    <Container className="relative flex justify-between self-stretch w-full min-h-[112px] p-0 overflow-hidden rounded-card border border-white/10 bg-gradient-to-r from-corewave-navy via-corewave-graphite to-corewave-slate shadow-card-rest">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(148,163,184,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.2) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-corewave-cyan/20 blur-2xl"
      />

      <div className="relative z-10 flex flex-col mobile:flex-row justify-between items-start mobile:items-center gap-4 w-full px-5 py-4">
        <div className="flex items-center gap-3">
          <LogoIcon className="w-8 h-8 shrink-0 hidden mobile:block" />
          <div className="text-left">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-corewave-cyan font-semibold">
              CoreWave Account
            </p>
            <Text className="small:text-xl text-base font-semibold text-white">
              Log in for faster checkout &amp; B2B approvals.
            </Text>
          </div>
        </div>

        <div className="flex small:flex-row flex-wrap gap-2.5 shrink-0">
          <LocalizedClientLink href="/account?view=register">
            <Button
              variant="secondary"
              className="h-9 px-5 rounded-control border border-white/20 bg-white/10 text-white hover:bg-white/20"
              data-testid="register-button"
            >
              Register
            </Button>
          </LocalizedClientLink>
          <LocalizedClientLink href="/account?view=log-in">
            <Button
              variant="primary"
              className="h-9 px-5 rounded-control bg-corewave-cyan hover:bg-corewave-cyan-hover text-slate-950 font-semibold border-none"
              data-testid="sign-in-button"
            >
              Log in
            </Button>
          </LocalizedClientLink>
        </div>
      </div>
    </Container>
  )
}

export default SignInPrompt
