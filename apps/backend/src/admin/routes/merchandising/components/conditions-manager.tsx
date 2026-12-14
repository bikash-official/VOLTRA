import {
  Badge,
  Button,
  Input,
  Label,
  Select,
  Table,
  Text,
  toast,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../../lib/client";
import type { AdminVariantOption, ConditionGradingDto } from "../types";

const GRADE_OPTIONS: Array<{
  value: ConditionGradingDto["grade"];
  label: string;
}> = [
  { value: "new", label: "Brand New" },
  { value: "open_box_grade_a", label: "Open Box — Grade A" },
  { value: "open_box_grade_b", label: "Open Box — Grade B" },
  { value: "open_box_grade_c", label: "Open Box — Grade C" },
  { value: "refurb_grade_a", label: "Refurbished — Grade A" },
  { value: "refurb_grade_b", label: "Refurbished — Grade B" },
];

export function ConditionsManager({
  variants,
}: {
  variants: AdminVariantOption[];
}) {
  const queryClient = useQueryClient();
  const [variantId, setVariantId] = useState(variants[0]?.id ?? "");
  const [grade, setGrade] =
    useState<ConditionGradingDto["grade"]>("open_box_grade_a");
  const [conditionNote, setConditionNote] = useState(
    "Inspected packaging; factory accessories complete."
  );
  const [warrantyMonths, setWarrantyMonths] = useState("12");

  const { data } = useQuery({
    queryKey: ["admin-merchandising-conditions"],
    queryFn: () =>
      sdk.client.fetch<{ gradings: ConditionGradingDto[]; count: number }>(
        "/admin/merchandising/conditions",
        { method: "GET" }
      ),
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      sdk.client.fetch("/admin/merchandising/conditions", {
        method: "POST",
        body: {
          product_variant_id: variantId || variants[0]?.id,
          grade,
          condition_note: conditionNote.trim() || null,
          warranty_months: Number(warrantyMonths) || 12,
        },
      }),
    onSuccess: () => {
      toast.success("Variant condition grade updated & synced to storefront.");
      queryClient.invalidateQueries({
        queryKey: ["admin-merchandising-conditions"],
      });
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to update condition grade.");
    },
  });

  const gradings = data?.gradings ?? [];
  const selectedVariantId = variantId || variants[0]?.id || "";

  return (
    <div className="flex flex-col gap-5" data-testid="conditions-manager">
      <div className="rounded-lg border border-ui-border-base bg-ui-bg-subtle p-4 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
        <div className="md:col-span-2 flex flex-col gap-1.5">
          <Label size="xsmall">Product Variant</Label>
          <Select value={selectedVariantId} onValueChange={setVariantId}>
            <Select.Trigger data-testid="condition-variant-select">
              <Select.Value placeholder="Choose variant" />
            </Select.Trigger>
            <Select.Content>
              {variants.map((v) => (
                <Select.Item key={v.id} value={v.id}>
                  {v.productTitle} — {v.title} ({v.sku || v.id})
                </Select.Item>
              ))}
            </Select.Content>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label size="xsmall">Condition Grade</Label>
          <Select
            value={grade}
            onValueChange={(v) => setGrade(v as ConditionGradingDto["grade"])}
          >
            <Select.Trigger data-testid="condition-grade-select">
              <Select.Value />
            </Select.Trigger>
            <Select.Content>
              {GRADE_OPTIONS.map((opt) => (
                <Select.Item key={opt.value} value={opt.value}>
                  {opt.label}
                </Select.Item>
              ))}
            </Select.Content>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label size="xsmall">Warranty (Months)</Label>
          <Input
            type="number"
            min={0}
            value={warrantyMonths}
            onChange={(e) => setWarrantyMonths(e.target.value)}
            data-testid="condition-warranty-input"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label size="xsmall">Condition Note</Label>
          <Input
            value={conditionNote}
            onChange={(e) => setConditionNote(e.target.value)}
            placeholder="Minor outer box scuff"
            data-testid="condition-note-input"
          />
        </div>

        <Button
          size="small"
          variant="primary"
          disabled={!selectedVariantId}
          isLoading={saveMutation.isPending}
          data-testid="save-condition-button"
          onClick={() => saveMutation.mutate()}
        >
          Apply Grade
        </Button>
      </div>

      <Table>
        <Table.Header>
          <Table.Row>
            <Table.HeaderCell>Variant ID</Table.HeaderCell>
            <Table.HeaderCell>Grade</Table.HeaderCell>
            <Table.HeaderCell>Warranty</Table.HeaderCell>
            <Table.HeaderCell>Condition Note</Table.HeaderCell>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {gradings.map((g) => (
            <Table.Row key={g.id}>
              <Table.Cell className="font-mono text-xs">
                {g.product_variant_id}
              </Table.Cell>
              <Table.Cell>
                <Badge size="2xsmall" color="orange">
                  {g.grade_label}
                </Badge>
              </Table.Cell>
              <Table.Cell className="font-mono text-xs tabular-nums">
                {g.warranty_months} months
              </Table.Cell>
              <Table.Cell className="text-xs text-ui-fg-subtle">
                {g.condition_note || "—"}
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
    </div>
  );
}
