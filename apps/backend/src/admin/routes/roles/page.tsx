import { defineRouteConfig } from "@medusajs/admin-sdk";
import { ShieldCheck } from "@medusajs/icons";
import {
  Badge,
  Button,
  Container,
  Heading,
  Table,
  Text,
  toast,
  Toaster,
} from "@medusajs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sdk } from "../../lib/client";

interface RoleDefinitionRow {
  role: string;
  label: string;
  description: string;
  portalSummary: string;
  route_groups: string[];
}

interface StaffUserRow {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  role: string | null;
  raw_role: string | null;
  created_at: string | null;
}

interface RolesApiResponse {
  roles: RoleDefinitionRow[];
  route_groups: string[];
  users: StaffUserRow[];
}

const RolesAdminPage = () => {
  const queryClient = useQueryClient();
  const [draftRoles, setDraftRoles] = useState<Record<string, string>>({});

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-rbac-roles"],
    retry: false,
    queryFn: () =>
      sdk.client.fetch<RolesApiResponse>("/admin/roles", {
        method: "GET",
      }),
  });

  const assignMutation = useMutation({
    mutationFn: ({ user_id, role }: { user_id: string; role: string }) =>
      sdk.client.fetch<{
        user: StaffUserRow;
        previous_role: string | null;
        role: string;
      }>("/admin/roles/assign", {
        method: "POST",
        body: { user_id, role },
      }),
    onSuccess: (res) => {
      toast.success(
        `Assigned '${res.role}' to ${res.user.email} (was '${res.previous_role ?? "unset"}')`
      );
      queryClient.invalidateQueries({ queryKey: ["admin-rbac-roles"] });
      queryClient.invalidateQueries({ queryKey: ["admin-me-permissions"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit-log"] });
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to assign role.");
    },
  });

  const isForbidden =
    (error as any)?.status === 403 ||
    String((error as any)?.message || "")
      .toLowerCase()
      .includes("forbidden");

  if (isForbidden) {
    return (
      <Container className="p-6" data-testid="roles-access-denied">
        <Heading className="font-sans font-semibold text-red-600 mb-2">
          Access Restricted (403 Forbidden)
        </Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Staff role management is restricted to <code>super_admin</code>{" "}
          accounts under the CoreWave 12-Role Governance Matrix.
        </Text>
      </Container>
    );
  }

  const roles = data?.roles ?? [];
  const routeGroups = data?.route_groups ?? [];
  const users = data?.users ?? [];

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
              CoreWave Governance Backbone
            </p>
            <Heading className="font-sans font-bold text-white h1-core">
              12-Role RBAC Matrix &amp; Staff Assignment
            </Heading>
            <Text size="small" style={{ color: "#CBD5E1" }}>
              Single source of truth for administrative permissions across
              store operations, workshop QC, finance, and merchandising.
            </Text>
          </div>
          <Badge color="green" className="font-mono">
            {roles.length || 12} Canonical Roles
          </Badge>
        </div>

        <div className="p-6 space-y-8">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <Heading level="h2" className="font-sans font-semibold">
                  Staff Accounts &amp; Role Assignment
                </Heading>
                <Text size="small" className="text-ui-fg-subtle">
                  Changes apply immediately via user metadata and emit an
                  immutable <code>staff.role.changed</code> audit entry.
                </Text>
              </div>
            </div>

            {isLoading ? (
              <div className="py-8 text-sm text-ui-fg-subtle">
                Loading staff accounts and permission matrix...
              </div>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-label="Staff accounts table"
                className="rounded-lg border border-ui-border-base overflow-x-auto focus:outline-none focus:ring-2 focus:ring-ui-border-interactive"
              >
                <Table>
                  <Table.Header>
                    <Table.Row>
                      <Table.HeaderCell>Staff Email</Table.HeaderCell>
                      <Table.HeaderCell>Name</Table.HeaderCell>
                      <Table.HeaderCell>Current Role</Table.HeaderCell>
                      <Table.HeaderCell>Assign New Role</Table.HeaderCell>
                      <Table.HeaderCell className="text-right">
                        Action
                      </Table.HeaderCell>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {users.map((u) => {
                      const currentRole = u.role || "super_admin";
                      const selectedRole = draftRoles[u.id] ?? currentRole;
                      const fullName =
                        [u.first_name, u.last_name]
                          .filter(Boolean)
                          .join(" ")
                          .trim() || "—";

                      return (
                        <Table.Row
                          key={u.id}
                          data-testid={`staff-row-${u.email}`}
                        >
                          <Table.Cell className="font-mono text-xs">
                            {u.email}
                          </Table.Cell>
                          <Table.Cell>{fullName}</Table.Cell>
                          <Table.Cell>
                            <Badge
                              color={
                                currentRole === "super_admin" ? "purple" : "blue"
                              }
                              className="font-mono"
                            >
                              {currentRole}
                            </Badge>
                          </Table.Cell>
                          <Table.Cell>
                            <select
                              aria-label={`Select role for ${u.email}`}
                              value={selectedRole}
                              onChange={(e) =>
                                setDraftRoles((prev) => ({
                                  ...prev,
                                  [u.id]: e.target.value,
                                }))
                              }
                              className="rounded-md border border-ui-border-base bg-ui-bg-field px-2.5 py-1.5 font-mono text-xs"
                            >
                              {roles.map((r) => (
                                <option key={r.role} value={r.role}>
                                  {r.role} — {r.label}
                                </option>
                              ))}
                            </select>
                          </Table.Cell>
                          <Table.Cell className="text-right">
                            <Button
                              size="small"
                              variant="secondary"
                              disabled={
                                assignMutation.isPending ||
                                selectedRole === currentRole
                              }
                              onClick={() =>
                                assignMutation.mutate({
                                  user_id: u.id,
                                  role: selectedRole,
                                })
                              }
                              data-testid={`assign-role-btn-${u.email}`}
                            >
                              Assign Role
                            </Button>
                          </Table.Cell>
                        </Table.Row>
                      );
                    })}
                  </Table.Body>
                </Table>
              </div>
            )}
          </section>

          <section>
            <div className="mb-3">
              <Heading level="h2" className="font-sans font-semibold">
                Permission Matrix ({roles.length} Roles × {routeGroups.length}{" "}
                Route Groups)
              </Heading>
              <Text size="small" className="text-ui-fg-subtle">
                Read-only reference matrix enforced server-side via{" "}
                <code>authorizeRoles()</code> on all <code>/admin/*</code>{" "}
                routes.
              </Text>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="Role permission matrix table"
              className="rounded-lg border border-ui-border-base overflow-x-auto focus:outline-none focus:ring-2 focus:ring-ui-border-interactive"
            >
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-ui-bg-subtle border-b border-ui-border-base">
                    <th className="sticky left-0 z-10 bg-ui-bg-subtle px-3 py-2.5 font-semibold border-r border-ui-border-base min-w-[200px]">
                      Role
                    </th>
                    {routeGroups.map((group) => (
                      <th
                        key={group}
                        className="px-2 py-2.5 font-mono text-[11px] font-medium whitespace-nowrap text-center"
                      >
                        {group}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {roles.map((roleDef, idx) => {
                    const groupSet = new Set(roleDef.route_groups);
                    return (
                      <tr
                        key={roleDef.role}
                        className={
                          idx % 2 === 0 ? "bg-ui-bg-base" : "bg-ui-bg-subtle/40"
                        }
                      >
                        <td className="sticky left-0 z-10 bg-inherit px-3 py-2 border-r border-ui-border-base">
                          <div className="font-mono font-semibold text-ui-fg-base">
                            {roleDef.role}
                          </div>
                          <div className="text-[11px] text-ui-fg-subtle">
                            {roleDef.portalSummary}
                          </div>
                        </td>
                        {routeGroups.map((group) => {
                          const allowed = groupSet.has(group);
                          return (
                            <td
                              key={group}
                              className="px-2 py-2 text-center font-mono"
                              title={`${roleDef.role}: ${group} (${allowed ? "Allowed" : "Denied"})`}
                            >
                              {allowed ? (
                                <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
                              ) : (
                                <span className="text-ui-fg-muted">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </Container>
      <Toaster />
    </>
  );
};

export const config = defineRouteConfig({
  label: "Roles & RBAC",
  icon: ShieldCheck,
});

export default RolesAdminPage;
