import {
  AuthenticatedMedusaRequest,
  MedusaNextFunction,
  MedusaResponse,
} from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { ApprovalType } from "../../types/approval";

export type CustomerCompanyRole = "company_admin" | "employee";

/**
 * Pure helper keeping B2B customer company roles strictly isolated from the 12 internal staff roles.
 */
export function resolveCustomerCompanyRole(employee: {
  is_admin?: boolean | null;
} | null | undefined): CustomerCompanyRole | null {
  if (!employee) return null;
  return employee.is_admin ? "company_admin" : "employee";
}

async function resolveCallerCustomerEmployee(
  req: AuthenticatedMedusaRequest
): Promise<
  | { errorStatus: number; message: string }
  | { customerId: string; employee: any }
> {
  const authContext = req.auth_context;
  if (!authContext || authContext.actor_type !== "customer") {
    return { errorStatus: 403, message: "Forbidden: customer authentication required." };
  }

  const customerId =
    (authContext.app_metadata as { customer_id?: string } | undefined)
      ?.customer_id || authContext.actor_id;

  if (!customerId) {
    return { errorStatus: 403, message: "Forbidden: customer identity missing." };
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const {
    data: [customer],
  } = await query.graph({
    entity: "customer",
    fields: ["id", "employee.id", "employee.company_id", "employee.is_admin"],
    filters: { id: customerId },
  });

  return {
    customerId,
    employee: (customer as any)?.employee ?? null,
  };
}

/**
 * Guards `/store/companies/:id*` against cross-company BOLA and privilege escalation.
 * Verifies the authenticated customer's DB employee record belongs to the target company.
 */
export const ensureCompanyAccess = (
  options: { requireCompanyAdmin?: boolean } = {}
) => {
  return async (
    req: AuthenticatedMedusaRequest,
    res: MedusaResponse,
    next: MedusaNextFunction
  ) => {
    const companyId = req.params.id;
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

    const {
      data: [company],
    } = await query.graph({
      entity: "companies",
      fields: ["id", "employees.id"],
      filters: { id: companyId },
    });

    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }

    const caller = await resolveCallerCustomerEmployee(req);
    if ("errorStatus" in caller) {
      return res.status(caller.errorStatus).json({ message: caller.message });
    }

    // Bootstrap exception strictly during initial company creation before first employee is attached
    if ((company.employees?.length ?? 0) === 0 && !caller.employee) {
      return next();
    }

    if (!caller.employee || caller.employee.company_id !== companyId) {
      return res.status(403).json({
        message: "Forbidden: cross-company access is not permitted.",
      });
    }

    if (options.requireCompanyAdmin && !caller.employee.is_admin) {
      return res.status(403).json({
        message: "Forbidden: company_admin role required for this action.",
      });
    }

    // For employee-specific sub-routes, verify target employee belongs to the same company
    const targetEmployeeId = req.params.employeeId || req.params.employee_id;
    if (targetEmployeeId) {
      const {
        data: [targetEmployee],
      } = await query.graph({
        entity: "employee",
        fields: ["id", "company_id"],
        filters: { id: targetEmployeeId },
      });

      if (!targetEmployee) {
        return res.status(404).json({ message: "Employee not found" });
      }
      if (targetEmployee.company_id !== companyId) {
        return res.status(403).json({
          message: "Forbidden: employee does not belong to this company.",
        });
      }
    }

    return next();
  };
};

/**
 * Guards `/store/approvals/:id` where `:id` is an Approval ID (never a Company ID).
 * Resolves approval -> cart -> owning company, then verifies caller is company_admin of that company.
 */
export const ensureApprovalCompanyAdmin = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) => {
  const approvalId = req.params.id;
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const caller = await resolveCallerCustomerEmployee(req);
  if ("errorStatus" in caller) {
    return res.status(caller.errorStatus).json({ message: caller.message });
  }

  if (!caller.employee?.is_admin || !caller.employee?.company_id) {
    return res.status(403).json({
      message: "Forbidden: company_admin membership required.",
    });
  }

  if (!approvalId) {
    return next();
  }

  const {
    data: [approval],
  } = await query.graph({
    entity: "approval",
    fields: ["id", "type", "cart_id"],
    filters: { id: approvalId },
  });

  if (!approval) {
    return res.status(404).json({ message: "Approval not found" });
  }

  if (approval.type !== ApprovalType.ADMIN) {
    return res.status(403).json({ message: "Forbidden" });
  }

  const {
    data: [cart],
  } = await query.graph({
    entity: "cart",
    fields: ["id", "company.id"],
    filters: { id: approval.cart_id },
  });

  const owningCompanyId = (cart as any)?.company?.id ?? null;
  if (!owningCompanyId || owningCompanyId !== caller.employee.company_id) {
    return res.status(403).json({
      message: "Forbidden: approval does not belong to your company.",
    });
  }

  return next();
};

/**
 * Backwards-compatible wrapper used across store B2B routes.
 */
export const ensureRole = (role: CustomerCompanyRole) => {
  if (role === "company_admin") {
    return async (
      req: AuthenticatedMedusaRequest,
      res: MedusaResponse,
      next: MedusaNextFunction
    ) => {
      if (req.params?.id && req.originalUrl?.includes("/store/companies/")) {
        return ensureCompanyAccess({ requireCompanyAdmin: true })(
          req,
          res,
          next
        );
      }
      const caller = await resolveCallerCustomerEmployee(req);
      if ("errorStatus" in caller) {
        return res.status(caller.errorStatus).json({ message: caller.message });
      }
      if (!caller.employee?.is_admin) {
        return res.status(403).json({ message: "Forbidden" });
      }
      return next();
    };
  }

  return ensureCompanyAccess({ requireCompanyAdmin: false });
};

/**
 * Guards `/store/quotes/:id*` against cross-customer BOLA.
 * Verifies the authenticated customer owns `quote.customer_id`.
 */
export const ensureQuoteOwner = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) => {
  const quoteId = req.params.id;
  if (!quoteId) {
    return next();
  }

  const caller = await resolveCallerCustomerEmployee(req);
  if ("errorStatus" in caller) {
    return res.status(caller.errorStatus).json({ message: caller.message });
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const {
    data: [quote],
  } = await query.graph({
    entity: "quote",
    fields: ["id", "customer_id"],
    filters: { id: quoteId },
  });

  if (!quote) {
    return res.status(404).json({ message: `Quote ${quoteId} not found.` });
  }

  if (quote.customer_id !== caller.customerId) {
    return res.status(403).json({
      message: "Forbidden: quote does not belong to your customer account.",
    });
  }

  return next();
};

/**
 * Guards `/store/carts/:id/approvals` against cross-customer / cross-company cart BOLA.
 */
export const ensureCartOwnerOrCompanyMember = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) => {
  const cartId = req.params.id;
  if (!cartId) {
    return next();
  }

  const caller = await resolveCallerCustomerEmployee(req);
  if ("errorStatus" in caller) {
    return res.status(caller.errorStatus).json({ message: caller.message });
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const {
    data: [cart],
  } = await query.graph({
    entity: "cart",
    fields: ["id", "customer_id", "company.id"],
    filters: { id: cartId },
  });

  if (!cart) {
    return res.status(404).json({ message: `Cart ${cartId} not found.` });
  }

  const cartCompanyId = (cart as any)?.company?.id ?? null;
  const ownsCart = cart.customer_id === caller.customerId;
  const sameCompany =
    Boolean(cartCompanyId) && caller.employee?.company_id === cartCompanyId;

  if (!ownsCart && !sameCompany) {
    return res.status(403).json({
      message: "Forbidden: cart does not belong to your account or company.",
    });
  }

  return next();
};
