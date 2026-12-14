import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { AdminProduct, DetailWidgetProps } from "@medusajs/framework/types";
import {
  Badge,
  Button,
  Container,
  Heading,
  Input,
  Label,
  Select,
  Text,
  toast,
} from "@medusajs/ui";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { sdk } from "../lib/client";

type GradeValue =
  | "new"
  | "open_box_grade_a"
  | "open_box_grade_b"
  | "open_box_grade_c"
  | "refurb_grade_a"
  | "refurb_grade_b";

const VariantConditionGradingWidget = ({
  data: product,
}: DetailWidgetProps<AdminProduct>) => {
  const variants = product.variants ?? [];
  const [selectedVariantId, setSelectedVariantId] = useState(
    variants[0]?.id ?? ""
  );
  const selectedVariant =
    variants.find((v) => v.id === selectedVariantId) ?? variants[0];

  const meta = (selectedVariant?.metadata ?? {}) as Record<string, unknown>;
  const [grade, setGrade] = useState<GradeValue>(
    (typeof meta.condition_grade === "string"
      ? meta.condition_grade
      : "new") as GradeValue
  );
  const [note, setNote] = useState(
    typeof meta.condition_note === "string" ? meta.condition_note : ""
  );
  const [warrantyMonths, setWarrantyMonths] = useState(
    String(meta.warranty_months ?? 12)
  );

  useEffect(() => {
    const m = (selectedVariant?.metadata ?? {}) as Record<string, unknown>;
    setGrade(
      (typeof m.condition_grade === "string"
        ? m.condition_grade
        : "new") as GradeValue
    );
    setNote(typeof m.condition_note === "string" ? m.condition_note : "");
    setWarrantyMonths(String(m.warranty_months ?? 12));
  }, [selectedVariant?.id, selectedVariant?.metadata]);

  const mutation = useMutation({
    mutationFn: () =>
      sdk.client.fetch("/admin/merchandising/conditions", {
        method: "POST",
        body: {
          product_variant_id: selectedVariantId || variants[0]?.id,
          grade,
          condition_note: note.trim() || null,
          warranty_months: Number(warrantyMonths) || 12,
        },
      }),
    onSuccess: () => {
      toast.success("Variant condition grade saved.");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to save condition grade.");
    },
  });

  if (!variants.length) return null;

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Heading level="h2">CoreWave Condition Grading</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Assign Open Box or Refurbished grade &amp; warranty coverage per
            variant.
          </Text>
        </div>
        {typeof meta.condition_label === "string" && meta.condition_label && (
          <Badge size="small" color="orange">
            {meta.condition_label}
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 px-6 py-4 items-end">
        <div className="flex flex-col gap-1">
          <Label size="xsmall">Variant</Label>
          <Select value={selectedVariantId} onValueChange={setSelectedVariantId}>
            <Select.Trigger>
              <Select.Value />
            </Select.Trigger>
            <Select.Content>
              {variants.map((v) => (
                <Select.Item key={v.id} value={v.id}>
                  {v.title} ({v.sku || v.id})
                </Select.Item>
              ))}
            </Select.Content>
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <Label size="xsmall">Grade</Label>
          <Select
            value={grade}
            onValueChange={(v) => setGrade(v as GradeValue)}
          >
            <Select.Trigger>
              <Select.Value />
            </Select.Trigger>
            <Select.Content>
              <Select.Item value="new">Brand New</Select.Item>
              <Select.Item value="open_box_grade_a">
                Open Box — Grade A
              </Select.Item>
              <Select.Item value="open_box_grade_b">
                Open Box — Grade B
              </Select.Item>
              <Select.Item value="open_box_grade_c">
                Open Box — Grade C
              </Select.Item>
              <Select.Item value="refurb_grade_a">
                Refurbished — Grade A
              </Select.Item>
              <Select.Item value="refurb_grade_b">
                Refurbished — Grade B
              </Select.Item>
            </Select.Content>
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <Label size="xsmall">Warranty (Months)</Label>
          <Input
            type="number"
            min={0}
            value={warrantyMonths}
            onChange={(e) => setWarrantyMonths(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1">
          <Label size="xsmall">Condition Note</Label>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Minor outer box scuff"
          />
        </div>
      </div>

      <div className="flex justify-end px-6 py-3">
        <Button
          size="small"
          variant="secondary"
          isLoading={mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          Save Condition Grade
        </Button>
      </div>
    </Container>
  );
};

export const config = defineWidgetConfig({
  zone: "product.details.after",
});

export default VariantConditionGradingWidget;
