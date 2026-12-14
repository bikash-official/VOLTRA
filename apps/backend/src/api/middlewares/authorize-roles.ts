import {
  authenticate,
  authorize,
  AuthenticatedMedusaRequest,
  MedusaNextFunction,
  MedusaResponse,
} from "@medusajs/framework";
import type { PolicyAction } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { RequestHandler } from "express";
import { updateAuditRequestContext } from "../../lib/audit-context";
import {
  AdminRouteGroup,
  normalizeStaffRole,
  resolveAllowedRoles,
  StaffRole,
} from "../../lib/rbac";

export interface StaffActor {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
}

export interface AuthorizeRolesOptions {
  /**
   * Optional Medusa RBAC PolicyAction(s) passed through to Medusa's native authorize().
   * Active whenever Modules.RBAC is registered, otherwise native authorize() is a safe no-op.
   */
  policies?: PolicyAction | PolicyAction[];
  /**
   * Optional path suffixes where any valid authenticated staff user is permitted (e.g. /admin/users/me).
   */
  allowSelfPaths?: string[];
  /**
   * Optional skip predicate; when true, role gate passes after user authentication.
   */
  allowAllStaffWhen?: (req: AuthenticatedMedusaRequest) => boolean;
}

export function authorizeRoles(
  allowedRolesOrGroups: ReadonlyArray<StaffRole | AdminRouteGroup>,
  options: AuthorizeRolesOptions = {}
): RequestHandler[] {
  const allowedRoles = resolveAllowedRoles(allowedRolesOrGroups);
  const allowedSet = new Set<StaffRole>(allowedRoles);

  const policyActions: PolicyAction | PolicyAction[] =
    options.policies ?? [];
  const nativeAuthorize = authorize(policyActions);

  const roleGuard: RequestHandler = async (
    req: AuthenticatedMedusaRequest,
    res: MedusaResponse,
    next: MedusaNextFunction
  ) => {
    const authContext = req.auth_context;

    if (
      !authContext ||
      authContext.actor_type !== "user" ||
      !authContext.actor_id
    ) {
      return res.status(401).json({
        message: "Unauthorized: internal staff authentication required.",
      });
    }

    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
    const {
      data: [user],
    } = await query.graph({
      entity: "user",
      fields: ["id", "email", "first_name", "last_name", "metadata"],
      filters: { id: authContext.actor_id },
    });

    if (!user) {
      return res.status(403).json({
        message: "Forbidden: staff user record not found.",
      });
    }

    const effectiveRole = normalizeStaffRole(user.metadata?.role, {
      allowUnsetSuperAdmin: true,
    });

    if (!effectiveRole) {
      return res.status(403).json({
        message: "Forbidden: invalid or unrecognized staff role assignment.",
      });
    }

    const displayName =
      [user.first_name, user.last_name].filter(Boolean).join(" ").trim() ||
      user.email ||
      user.id;

    const actor: StaffActor = {
      id: user.id,
      email: user.email || user.id,
      name: displayName,
      role: effectiveRole,
    };

    (req as any).staffActor = actor;
    (req as any).workshopActor = actor;

    updateAuditRequestContext({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
    });

    const path = (req.originalUrl || req.path || "").split("?")[0];
    if (
      options.allowSelfPaths?.some((p) => path === p || path.endsWith(p)) ||
      options.allowAllStaffWhen?.(req)
    ) {
      return next();
    }

    if (!allowedSet.has(effectiveRole)) {
      return res.status(403).json({
        message: `Forbidden: requires role ${allowedRoles.join(", ")}. Your role '${effectiveRole}' is not permitted.`,
      });
    }

    return next();
  };

  return [
    nativeAuthorize as unknown as RequestHandler,
    roleGuard,
  ];
}

/**
 * Convenience helper composing Medusa native authenticate("user", ["session", "bearer"])
 * with authorizeRoles(...) in a single middleware chain.
 */
export function authenticateAndAuthorizeRoles(
  allowedRolesOrGroups: ReadonlyArray<StaffRole | AdminRouteGroup>,
  options: AuthorizeRolesOptions = {}
): RequestHandler[] {
  return [
    authenticate("user", ["session", "bearer"]),
    ...authorizeRoles(allowedRolesOrGroups, options),
  ];
}
