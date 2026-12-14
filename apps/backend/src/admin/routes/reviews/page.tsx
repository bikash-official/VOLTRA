import { defineRouteConfig } from "@medusajs/admin-sdk";
import { CheckCircleSolid, Star, XCircleSolid } from "@medusajs/icons";
import {
  Badge,
  Button,
  Container,
  Heading,
  Table,
  Text,
  Textarea,
  toast,
  Toaster,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../lib/client";

interface AdminReviewRow {
  id: string;
  product_id: string;
  product_title: string;
  product_handle: string | null;
  customer_id: string | null;
  order_id: string | null;
  verified_purchase: boolean;
  author_name: string;
  rating: number;
  title: string;
  body: string;
  status: "pending" | "approved" | "rejected";
  created_at?: string;
}

interface AdminQuestionRow {
  id: string;
  product_id: string;
  product_title: string;
  product_handle: string | null;
  author_name: string;
  question: string;
  answer: string | null;
  answered_by: string | null;
  status: "pending" | "approved" | "rejected";
  created_at?: string;
}

const STATUS_BADGE_COLORS: Record<
  "pending" | "approved" | "rejected",
  "orange" | "green" | "red"
> = {
  pending: "orange",
  approved: "green",
  rejected: "red",
};

const ReviewsAdminPage = () => {
  const [queueMode, setQueueMode] = useState<"reviews" | "questions">("reviews");
  const [statusFilter, setStatusFilter] = useState<
    "pending" | "approved" | "rejected" | "all"
  >("pending");
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});
  const queryClient = useQueryClient();

  const { data: reviewData, isLoading: reviewsLoading } = useQuery({
    queryKey: ["admin-product-reviews", statusFilter],
    enabled: queueMode === "reviews",
    queryFn: () =>
      sdk.client.fetch<{ reviews: AdminReviewRow[]; count: number }>(
        `/admin/reviews?status=${encodeURIComponent(statusFilter)}`,
        { method: "GET" }
      ),
  });

  const { data: questionData, isLoading: questionsLoading } = useQuery({
    queryKey: ["admin-product-questions", statusFilter],
    enabled: queueMode === "questions",
    queryFn: () =>
      sdk.client.fetch<{ questions: AdminQuestionRow[]; count: number }>(
        `/admin/questions?status=${encodeURIComponent(statusFilter)}`,
        { method: "GET" }
      ),
  });

  const moderateReviewMutation = useMutation({
    mutationFn: ({
      reviewId,
      status,
    }: {
      reviewId: string;
      status: "approved" | "rejected";
    }) =>
      sdk.client.fetch<{ review: AdminReviewRow }>(
        `/admin/reviews/${reviewId}`,
        {
          method: "POST",
          body: { status },
        }
      ),
    onSuccess: (_res, vars) => {
      toast.success(
        vars.status === "approved"
          ? "Review approved and published to the storefront."
          : "Review rejected and hidden from the storefront."
      );
      queryClient.invalidateQueries({ queryKey: ["admin-product-reviews"] });
    },
    onError: (err: any) => {
      toast.error(err?.message || "Could not update review status.");
    },
  });

  const moderateQuestionMutation = useMutation({
    mutationFn: ({
      questionId,
      status,
      answer,
    }: {
      questionId: string;
      status: "approved" | "rejected";
      answer?: string;
    }) =>
      sdk.client.fetch<{ question: AdminQuestionRow }>(
        `/admin/questions/${questionId}`,
        {
          method: "POST",
          body: { status, ...(answer !== undefined ? { answer } : {}) },
        }
      ),
    onSuccess: (_res, vars) => {
      toast.success(
        vars.status === "approved"
          ? "Question approved and published to the product Q&A tab."
          : "Question rejected and hidden from the storefront."
      );
      queryClient.invalidateQueries({ queryKey: ["admin-product-questions"] });
    },
    onError: (err: any) => {
      toast.error(err?.message || "Could not update product question.");
    },
  });

  const reviews = reviewData?.reviews ?? [];
  const questions = questionData?.questions ?? [];

  return (
    <>
      <Container className="flex flex-col p-0 overflow-hidden">
        <div
          className="p-6 text-white flex items-center justify-between gap-4 flex-wrap border-b"
          style={{
            background:
              "linear-gradient(135deg, #0F172A 0%, #111827 60%, #1E293B 100%)",
            borderColor: "rgba(6, 182, 212, 0.3)",
          }}
        >
          <div>
            <p
              className="font-mono text-[11px] uppercase tracking-[0.16em] font-semibold mb-1"
              style={{ color: "#22D3EE" }}
            >
              CoreWave Trust &amp; Moderation
            </p>
            <Heading className="font-sans font-bold text-white h1-core">
              Customer Reviews &amp; Product Q&amp;A
            </Heading>
            <Text size="small" style={{ color: "#CBD5E1" }}>
              ACL-compliant moderation queue: only staff-approved reviews and
              answered hardware questions publish to the storefront.
            </Text>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <Button
                size="small"
                variant={queueMode === "reviews" ? "primary" : "secondary"}
                onClick={() => setQueueMode("reviews")}
                data-testid="moderation-tab-reviews"
              >
                Reviews
              </Button>
              <Button
                size="small"
                variant={queueMode === "questions" ? "primary" : "secondary"}
                onClick={() => setQueueMode("questions")}
                data-testid="moderation-tab-questions"
              >
                Product Q&amp;A
              </Button>
            </div>
            <div className="flex items-center gap-2">
              {(["pending", "approved", "rejected", "all"] as const).map(
                (tab) => (
                  <Button
                    key={tab}
                    size="small"
                    variant={statusFilter === tab ? "primary" : "secondary"}
                    onClick={() => setStatusFilter(tab)}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </Button>
                )
              )}
            </div>
          </div>
        </div>

        <div className="p-6">
          {queueMode === "reviews" ? (
            reviewsLoading ? (
              <Text size="small" className="text-ui-fg-subtle">
                Loading customer reviews...
              </Text>
            ) : reviews.length === 0 ? (
              <Text size="small" className="text-ui-fg-subtle">
                No customer reviews in &ldquo;{statusFilter}&rdquo; status.
              </Text>
            ) : (
              <Table>
                <Table.Header>
                  <Table.Row>
                    <Table.HeaderCell>Product</Table.HeaderCell>
                    <Table.HeaderCell>Rating</Table.HeaderCell>
                    <Table.HeaderCell>Review</Table.HeaderCell>
                    <Table.HeaderCell>Author</Table.HeaderCell>
                    <Table.HeaderCell>Status</Table.HeaderCell>
                    <Table.HeaderCell className="text-right">
                      Actions
                    </Table.HeaderCell>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {reviews.map((rev) => (
                    <Table.Row key={rev.id} data-testid={`admin-review-${rev.id}`}>
                      <Table.Cell className="font-medium text-xs max-w-[180px]">
                        <div className="truncate">{rev.product_title}</div>
                        <div className="font-mono text-[11px] text-ui-fg-subtle truncate">
                          {rev.product_id}
                        </div>
                      </Table.Cell>
                      <Table.Cell className="font-mono text-xs tabular-nums">
                        {rev.rating} / 5 ★
                      </Table.Cell>
                      <Table.Cell className="text-xs max-w-[320px]">
                        <div className="font-semibold text-ui-fg-base">
                          {rev.title}
                        </div>
                        <div className="text-ui-fg-subtle line-clamp-2 mt-0.5">
                          {rev.body}
                        </div>
                      </Table.Cell>
                      <Table.Cell className="text-xs">
                        <div>{rev.author_name}</div>
                        {rev.verified_purchase ? (
                          <Badge size="2xsmall" color="green" className="mt-1">
                            Verified Purchase
                          </Badge>
                        ) : (
                          <Text size="xsmall" className="text-ui-fg-muted">
                            Unverified
                          </Text>
                        )}
                      </Table.Cell>
                      <Table.Cell>
                        <Badge
                          size="2xsmall"
                          color={STATUS_BADGE_COLORS[rev.status]}
                        >
                          {rev.status.toUpperCase()}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell className="text-right">
                        <div className="inline-flex items-center gap-2">
                          {rev.status !== "approved" && (
                            <Button
                              size="small"
                              variant="primary"
                              disabled={moderateReviewMutation.isPending}
                              onClick={() =>
                                moderateReviewMutation.mutate({
                                  reviewId: rev.id,
                                  status: "approved",
                                })
                              }
                              data-testid={`approve-review-${rev.id}`}
                            >
                              <CheckCircleSolid />
                              Approve
                            </Button>
                          )}
                          {rev.status !== "rejected" && (
                            <Button
                              size="small"
                              variant="secondary"
                              disabled={moderateReviewMutation.isPending}
                              onClick={() =>
                                moderateReviewMutation.mutate({
                                  reviewId: rev.id,
                                  status: "rejected",
                                })
                              }
                              data-testid={`reject-review-${rev.id}`}
                            >
                              <XCircleSolid />
                              Reject
                            </Button>
                          )}
                        </div>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table>
            )
          ) : questionsLoading ? (
            <Text size="small" className="text-ui-fg-subtle">
              Loading product questions...
            </Text>
          ) : questions.length === 0 ? (
            <Text size="small" className="text-ui-fg-subtle">
              No product questions in &ldquo;{statusFilter}&rdquo; status.
            </Text>
          ) : (
            <Table>
              <Table.Header>
                <Table.Row>
                  <Table.HeaderCell>Product</Table.HeaderCell>
                  <Table.HeaderCell>Customer Question</Table.HeaderCell>
                  <Table.HeaderCell>CoreWave Staff Answer</Table.HeaderCell>
                  <Table.HeaderCell>Status</Table.HeaderCell>
                  <Table.HeaderCell className="text-right">
                    Actions
                  </Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {questions.map((q) => {
                  const draft =
                    answerDrafts[q.id] !== undefined
                      ? answerDrafts[q.id]
                      : q.answer || "";
                  return (
                    <Table.Row key={q.id} data-testid={`admin-question-${q.id}`}>
                      <Table.Cell className="font-medium text-xs max-w-[170px]">
                        <div className="truncate">{q.product_title}</div>
                        <div className="font-mono text-[11px] text-ui-fg-subtle truncate">
                          {q.author_name}
                        </div>
                      </Table.Cell>
                      <Table.Cell className="text-xs max-w-[260px]">
                        <div className="text-ui-fg-base leading-relaxed">
                          {q.question}
                        </div>
                      </Table.Cell>
                      <Table.Cell className="min-w-[260px] py-2">
                        <Textarea
                          rows={2}
                          value={draft}
                          placeholder="Write an official Sydney hardware support answer..."
                          onChange={(e) =>
                            setAnswerDrafts((prev) => ({
                              ...prev,
                              [q.id]: e.target.value,
                            }))
                          }
                        />
                      </Table.Cell>
                      <Table.Cell>
                        <Badge
                          size="2xsmall"
                          color={STATUS_BADGE_COLORS[q.status]}
                        >
                          {q.status.toUpperCase()}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell className="text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            size="small"
                            variant="primary"
                            disabled={moderateQuestionMutation.isPending}
                            onClick={() =>
                              moderateQuestionMutation.mutate({
                                questionId: q.id,
                                status: "approved",
                                answer: draft,
                              })
                            }
                            data-testid={`approve-question-${q.id}`}
                          >
                            <CheckCircleSolid />
                            Approve &amp; Save
                          </Button>
                          {q.status !== "rejected" && (
                            <Button
                              size="small"
                              variant="secondary"
                              disabled={moderateQuestionMutation.isPending}
                              onClick={() =>
                                moderateQuestionMutation.mutate({
                                  questionId: q.id,
                                  status: "rejected",
                                  answer: draft,
                                })
                              }
                              data-testid={`reject-question-${q.id}`}
                            >
                              <XCircleSolid />
                              Reject
                            </Button>
                          )}
                        </div>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table>
          )}
        </div>
      </Container>
      <Toaster />
    </>
  );
};

export const config = defineRouteConfig({
  label: "Reviews & Q&A",
  icon: Star,
});

export default ReviewsAdminPage;
