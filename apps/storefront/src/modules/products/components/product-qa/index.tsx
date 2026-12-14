"use client"

import { useSession } from "@/lib/context/session-context"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { CheckCircleSolid, Spinner } from "@medusajs/icons"
import { FormEvent, useEffect, useState } from "react"

export interface StoreProductQuestionItem {
  id: string
  product_id: string
  author_name: string
  question: string
  answer: string | null
  answered_by: string | null
  answered_at: string | null
  created_at?: string
}

interface QuestionsApiResponse {
  questions: StoreProductQuestionItem[]
  count: number
}

export default function ProductQaTab({ productId }: { productId: string }) {
  const { customer } = useSession()
  const [data, setData] = useState<QuestionsApiResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [questionText, setQuestionText] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    fetch(
      `/api/storefront/products/${encodeURIComponent(productId)}/questions`,
      { cache: "no-store" }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json: QuestionsApiResponse | null) => {
        if (!active) return
        setData(json ?? { questions: [], count: 0 })
        setLoading(false)
      })
      .catch(() => {
        if (!active) return
        setData({ questions: [], count: 0 })
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [productId])

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitError(null)
    setSubmittedMessage(null)

    if (questionText.trim().length < 10) {
      setSubmitError("Please enter at least 10 characters for your question.")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(
        `/api/storefront/products/${encodeURIComponent(productId)}/questions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: questionText.trim() }),
        }
      )

      const json = (await res.json().catch(() => ({}))) as {
        message?: string
      }

      if (!res.ok) {
        setSubmitError(json.message || "Could not submit your question.")
        return
      }

      setQuestionText("")
      setSubmittedMessage(
        json.message ||
          "Thanks — your question is awaiting staff response and moderation."
      )
    } catch {
      setSubmitError("Network error while submitting your question.")
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-3" data-testid="qa-loading">
        <div className="h-20 rounded-control bg-surface-subtle animate-pulse" />
        <div className="h-24 rounded-control bg-surface-subtle animate-pulse" />
      </div>
    )
  }

  const questions = data?.questions ?? []

  return (
    <div className="flex flex-col gap-6" data-testid="product-qa-panel">
      {questions.length === 0 ? (
        <div
          className="rounded-control border border-border-subtle bg-surface-subtle p-6 text-center"
          data-testid="qa-empty-state"
        >
          <p className="text-sm font-semibold text-corewave-graphite">
            No answered questions yet — ask our Sydney hardware team
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            Check socket compatibility, radiator clearances, warranty cover, or
            included cables before you order.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3" data-testid="approved-qa-list">
          {questions.map((item) => (
            <article
              key={item.id}
              data-testid={`qa-card-${item.id}`}
              className="rounded-control border border-border-subtle bg-white p-4 flex flex-col gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-corewave-blue">
                    Question · {item.author_name}
                  </span>
                  {item.created_at && (
                    <span className="font-mono text-[11px] text-neutral-500">
                      {new Date(item.created_at).toLocaleDateString("en-AU", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        timeZone: "Australia/Sydney",
                      })}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm font-semibold text-corewave-graphite">
                  {item.question}
                </p>
              </div>

              {item.answer && (
                <div className="rounded-control border border-corewave-cyan/30 bg-surface-subtle p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="inline-flex items-center rounded-full bg-corewave-navy px-2 py-0.5 font-mono text-[10px] font-semibold text-corewave-cyan">
                      CoreWave Staff Answer
                    </span>
                    {item.answered_by && (
                      <span className="text-[11px] text-neutral-500">
                        {item.answered_by}
                      </span>
                    )}
                  </div>
                  <p className="text-xs small:text-sm text-neutral-700 leading-relaxed">
                    {item.answer}
                  </p>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Ask a Question Form */}
      <div className="rounded-control border border-border-subtle bg-surface-subtle p-5">
        <h3 className="text-sm font-bold text-corewave-graphite">
          Ask a technical question
        </h3>
        {!customer ? (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-text-secondary">
              Sign in with your CoreWave customer account to submit a product
              question to our Sydney specialists.
            </p>
            <LocalizedClientLink
              href="/account"
              className="inline-flex items-center rounded-control bg-corewave-blue px-4 py-2 text-xs font-semibold text-white hover:bg-corewave-blue-hover transition-colors"
            >
              Sign in to ask
            </LocalizedClientLink>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-3" noValidate>
            <div>
              <label
                htmlFor="product-question-input"
                className="block text-xs font-medium text-corewave-graphite mb-1"
              >
                Your question
              </label>
              <textarea
                id="product-question-input"
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="Ask about compatibility, dimensions, power connectors, or warranty (minimum 10 characters)"
                rows={3}
                maxLength={1000}
                required
                className="w-full rounded-control border border-border-subtle bg-white px-3 py-2 text-xs text-corewave-graphite focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              />
            </div>

            {submitError && (
              <p role="alert" className="text-xs font-medium text-rose-600">
                {submitError}
              </p>
            )}

            {submittedMessage && (
              <p
                role="status"
                data-testid="qa-submitted-banner"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-status-stock"
              >
                <CheckCircleSolid className="w-4 h-4 shrink-0" />
                <span>{submittedMessage}</span>
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                data-testid="submit-question-button"
                className="inline-flex items-center gap-1.5 rounded-control bg-corewave-blue px-4 py-2 text-xs font-semibold text-white hover:bg-corewave-blue-hover disabled:opacity-60 transition-colors"
              >
                {submitting && <Spinner className="w-3.5 h-3.5 animate-spin" />}
                <span>Submit question</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
