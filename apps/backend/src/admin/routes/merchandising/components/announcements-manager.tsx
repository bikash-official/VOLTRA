import { Plus, Trash } from "@medusajs/icons";
import {
  Button,
  Input,
  Label,
  Switch,
  Table,
  Text,
  toast,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../../lib/client";
import type { AnnouncementDto } from "../types";

export function AnnouncementsManager() {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");
  const [ctaLabel, setCtaLabel] = useState("View details");
  const [linkHref, setLinkHref] = useState("/deals");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-merchandising-announcements"],
    queryFn: () =>
      sdk.client.fetch<{ announcements: AnnouncementDto[]; count: number }>(
        "/admin/merchandising/announcements",
        { method: "GET" }
      ),
  });

  const announcements = [...(data?.announcements ?? [])].sort(
    (a, b) => a.position - b.position
  );

  const createMutation = useMutation({
    mutationFn: () =>
      sdk.client.fetch("/admin/merchandising/announcements", {
        method: "POST",
        body: {
          message: message.trim(),
          cta_label: ctaLabel.trim() || null,
          link_href: linkHref.trim() || null,
          enabled: true,
          position: announcements.length,
        },
      }),
    onSuccess: () => {
      toast.success("Announcement slide added.");
      setMessage("");
      queryClient.invalidateQueries({
        queryKey: ["admin-merchandising-announcements"],
      });
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to add announcement.");
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      sdk.client.fetch(`/admin/merchandising/announcements/${id}`, {
        method: "POST",
        body: { enabled },
      }),
    onSuccess: () => {
      toast.success("Announcement updated.");
      queryClient.invalidateQueries({
        queryKey: ["admin-merchandising-announcements"],
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      sdk.client.fetch(`/admin/merchandising/announcements/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      toast.success("Announcement removed.");
      queryClient.invalidateQueries({
        queryKey: ["admin-merchandising-announcements"],
      });
    },
  });

  return (
    <div className="flex flex-col gap-5" data-testid="announcements-manager">
      <div className="rounded-lg border border-ui-border-base bg-ui-bg-subtle p-4 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
        <div className="md:col-span-3 flex flex-col gap-1.5">
          <Label size="xsmall">Announcement Message</Label>
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Weekend Flash Dispatch: Orders before 3PM ship today"
            data-testid="announcement-message-input"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label size="xsmall">CTA Label</Label>
          <Input
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            placeholder="Shop Deals"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label size="xsmall">Link Href</Label>
          <Input
            value={linkHref}
            onChange={(e) => setLinkHref(e.target.value)}
            placeholder="/deals"
            data-testid="announcement-href-input"
          />
        </div>
        <Button
          size="small"
          variant="primary"
          disabled={message.trim().length < 2}
          isLoading={createMutation.isPending}
          data-testid="add-announcement-button"
          onClick={() => createMutation.mutate()}
        >
          <Plus />
          Add Slide
        </Button>
      </div>

      {isLoading ? (
        <Text size="small" className="text-ui-fg-subtle">
          Loading announcements...
        </Text>
      ) : (
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell>Pos</Table.HeaderCell>
              <Table.HeaderCell>Message</Table.HeaderCell>
              <Table.HeaderCell>Link</Table.HeaderCell>
              <Table.HeaderCell>Enabled</Table.HeaderCell>
              <Table.HeaderCell className="text-right">Actions</Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {announcements.map((a) => (
              <Table.Row key={a.id}>
                <Table.Cell className="font-mono text-xs tabular-nums">
                  {a.position + 1}
                </Table.Cell>
                <Table.Cell className="text-xs font-medium">
                  {a.message}
                </Table.Cell>
                <Table.Cell className="font-mono text-xs text-ui-fg-subtle">
                  {a.cta_label ? `${a.cta_label} (${a.link_href})` : a.link_href}
                </Table.Cell>
                <Table.Cell>
                  <Switch
                    checked={a.enabled}
                    aria-label={`Toggle announcement ${a.message}`}
                    onCheckedChange={(checked) =>
                      toggleMutation.mutate({ id: a.id, enabled: checked })
                    }
                  />
                </Table.Cell>
                <Table.Cell className="text-right">
                  <Button
                    size="small"
                    variant="secondary"
                    aria-label={`Delete announcement ${a.message}`}
                    onClick={() => deleteMutation.mutate(a.id)}
                  >
                    <Trash />
                  </Button>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      )}
    </div>
  );
}
