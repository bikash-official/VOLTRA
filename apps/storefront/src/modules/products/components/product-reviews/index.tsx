"use client"

import { useSession } from "@/lib/context/session-context"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { CheckCircleSolid, Spinner, StarSolid } from "@medusajs/icons"
import { FormEvent, useEffect, useState } from "react"

export interface StoreReviewItem {
  id: string
  product_id: string
  author_name: string
  rating: number
  title: string
  body: string
  verified_purchase: boolean
  created_at?: string
}

export interface ReviewBreakdownItem {
  stars: 5 | 4 | 3 | 2 | 1
  count: number
  percent: number
}

interface ReviewsApiResponse {
  reviews: StoreReviewItem[]
  count: number
  average_rating: number | null
  rating_breakdown: ReviewBreakdownItem[]
}

export default function ProductReviewsTab({
  productId,
}: {
  productId: string
}) {
  const { customer } = useSession()
  const [data, setData] = useState<ReviewsApiResponse | null>(null)
  const [loading, setLoading] = useState(true)

  const [rating, setRating] = useState<number>(5)
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    fetch(`/api/storefront/products/${encodeURIComponent(productId)}/reviews`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: ReviewsApiResponse | null) => {
        if (!active) return
        setData(
          json ?? {
            reviews: [],
            count: 0,
            average_rating: null,
            rating_breakdown: [],
          }
        )
        setLoading(false)
      })
      .catch(() => {
        if (!active) return
        setData({
          reviews: [],
          count: 0,
          average_rating: null,
          rating_breakdown: [],
        })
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

    if (title.trim().length < 3) {
      setSubmitError("Please enter a review title (at least 3 characters).")
      return
    }
    if (body.trim().length < 10) {
      setSubmitError("Please write at least 10 characters in your review.")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(
        `/api/storefront/products/${encodeURIComponent(productId)}/reviews`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rating,
            title: title.trim(),
            body: body.trim(),
          }),
        }
      )

      const json = (await res.json().catch(() => ({}))) as {
        message?: string
      }

      if (!res.ok) {
        setSubmitError(json.message || "Could not submit review.")
        return
      }

      setTitle("")
      setBody("")
      setRating(5)
      setSubmittedMessage(
        json.message || "Thanks — your review is awaiting moderation"
      )
    } catch {
      setSubmitError("Network error while submitting review.")
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-4" data-testid="reviews-loading">
        <div className="h-24 rounded-control bg-surface-subtle animate-pulse" />
        <div className="h-32 rounded-control bg-surface-subtle animate-pulse" />
      </div>
    )
  }

  const reviews = data?.reviews ?? []
  const count = data?.count ?? 0
  const average = data?.average_rating ?? null
  const breakdown = data?.rating_breakdown ?? []

  return (
    <div className="flex flex-col gap-8" data-testid="product-reviews-panel">
      {count === 0 ? (
        <div
          className="rounded-control border border-border-subtle bg-surface-subtle p-6 text-center"
          data-testid="reviews-empty-state"
        >
          <p className="text-sm font-semibold text-corewave-graphite">
            No reviews yet — be the first to review this product
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            Only genuine customer reviews approved by CoreWave moderation are
            published here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 small:grid-cols-12 gap-6 items-start">
          {/* Approved Rating Summary */}
          <div
            className="small:col-span-4 rounded-control border border-border-subtle bg-surface-subtle p-5 flex flex-col gap-4"
            data-testid="reviews-aggregate-summary"
          >
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-4xl font-bold text-corewave-graphite tabular-nums">
                {average !== null ? average.toFixed(1) : "—"}
              </span>
              <span className="font-mono text-sm text-neutral-500">/ 5.0</span>
            </div>
            <div
              className="flex items-center gap-1 text-status-supplier"
              aria-label={`Average rating ${average ?? 0} out of 5 stars from ${count} reviews`}
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <StarSolid
                  key={star}
                  className={
                    average !== null && star <= Math.round(average)
                      ? "text-status-supplier"
                      : "text-neutral-300"
                  }
                />
              ))}
              <span className="ml-2 font-mono text-xs text-neutral-600 tabular-nums">
                ({count} {count === 1 ? "review" : "reviews"})
              </span>
            </div>

            <div className="flex flex-col gap-2">
              {breakdown.map((row) => (
                <div
                  key={row.stars}
                  className="flex items-center gap-2 text-xs text-neutral-600"
                >
                  <span className="w-7 font-mono tabular-nums">{row.stars}★</span>
                  <div className="flex-1 h-2 rounded-full bg-surface-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-corewave-blue"
                      style={{ width: `${row.percent}%` }}
                    />
                  </div>
                  <span className="w-9 text-right font-mono tabular-nums text-neutral-500">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Approved Review Cards */}
          <div
            className="small:col-span-8 flex flex-col gap-3"
            data-testid="approved-reviews-list"
          >
            {reviews.map((review) => (
              <article
                key={review.id}
                data-testid={`review-card-${review.id}`}
                className="rounded-control border border-border-subtle bg-white p-4"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                  <div className="flex items-center gap-2">
                    <div
                      className="flex items-center gap-0.5 text-status-supplier"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <StarSolid
                          key={idx}
                          className={
                            idx < review.rating
                              ? "text-status-supplier"
                              : "text-neutral-300"
                          }
                        />
                      ))}
                    </div>
                    {review.verified_purchase && (
                      <span
                        data-testid="verified-purchase-badge"
                        className="inline-flex items-center gap-1 rounded-pill bg-status-stock-bg px-2 py-0.5 text-[11px] font-semibold text-status-stock"
                      >
                        <CheckCircleSolid className="w-3 h-3" />
                        <span>Verified Purchase</span>
                      </span>
                    )}
                  </div>
                  {review.created_at && (
                    <span className="font-mono text-[11px] text-neutral-600">
                      {new Date(review.created_at).toLocaleDateString("en-AU", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        timeZone: "Australia/Sydney",
                      })}
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-corewave-graphite">
                  {review.title}
                </p>
                <p className="mt-1 text-xs text-neutral-600 leading-relaxed">
                  {review.body}
                </p>
                <p className="mt-2 text-[11px] font-medium text-neutral-500">
                  {review.author_name}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Write a Review Section */}
      <div className="rounded-control border border-border-subtle bg-surface-subtle p-5">
        <h3 className="text-sm font-bold text-corewave-graphite">
          Write a review
        </h3>

        {!customer ? (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-text-secondary">
              Sign in with your CoreWave customer account to submit a verified
              or general review.
            </p>
            <LocalizedClientLink
              href="/account"
              className="inline-flex items-center rounded-control bg-corewave-blue px-4 py-2 text-xs font-semibold text-white hover:bg-corewave-blue-hover transition-colors"
            >
              Sign in to review
            </LocalizedClientLink>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-3" noValidate>
            <div>
              <span className="block text-xs font-medium text-corewave-graphite mb-1">
                Rating
              </span>
              <div className="inline-flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                    data-testid={`review-star-${star}`}
                    className="p-1 rounded hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                  >
                    <StarSolid
                      className={
                        star <= rating
                          ? "w-5 h-5 text-status-supplier"
                          : "w-5 h-5 text-neutral-300"
                      }
                    />
                  </button>
                ))}
                <span className="ml-2 font-mono text-xs text-neutral-600">
                  {rating}/5
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="review-title-input"
                className="block text-xs font-medium text-corewave-graphite mb-1"
              >
                Headline
              </label>
              <input
                id="review-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Summarise thermal, noise, or build experience"
                maxLength={120}
                required
                className="w-full rounded-control border border-border-subtle bg-white px-3 py-2 text-xs text-corewave-graphite focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              />
            </div>

            <div>
              <label
                htmlFor="review-body-input"
                className="block text-xs font-medium text-corewave-graphite mb-1"
              >
                Review
              </label>
              <textarea
                id="review-body-input"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Share real performance notes from your build (minimum 10 characters)"
                rows={3}
                maxLength={2000}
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
                data-testid="review-submitted-banner"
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
                data-testid="submit-review-button"
                className="inline-flex items-center gap-1.5 rounded-control bg-corewave-blue px-4 py-2 text-xs font-semibold text-white hover:bg-corewave-blue-hover disabled:opacity-60 transition-colors"
              >
                {submitting && <Spinner className="w-3.5 h-3.5 animate-spin" />}
                <span>Submit review</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
