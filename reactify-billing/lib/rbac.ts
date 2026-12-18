import { UserError } from "@/lib/errors";

// Server-side plan limit checks. The UI hides buttons, this is the real gate.
// A limit of -1 means unlimited.

export const UNLIMITED = -1;

type PlanLimits = {
  maxStaff: number;
  maxProducts: number;
  maxCustomers: number;
  maxInvoicesPerMonth: number;
  allowBilling: boolean;
  allowEcommerce: boolean;
};

export class PlanLimitError extends UserError {
  constructor(message: string) {
    super(message);
    this.name = "PlanLimitError";
  }
}

export function assertBilling(plan: PlanLimits | null) {
  if (plan && !plan.allowBilling) {
    throw new PlanLimitError("Your plan does not include billing.");
  }
}

export function assertEcommerce(plan: PlanLimits | null) {
  if (plan && !plan.allowEcommerce) {
    throw new PlanLimitError("Your plan does not include e-commerce.");
  }
}

export function isUnlimited(limit: number | null | undefined) {
  return typeof limit === "number" && limit < 0;
}

export function assertWithinLimit(
  plan: PlanLimits | null,
  key: "maxStaff" | "maxProducts" | "maxCustomers" | "maxInvoicesPerMonth",
  currentCount: number,
  label: string,
) {
  if (!plan) return;
  if (isUnlimited(plan[key])) return;
  if (currentCount >= plan[key]) {
    throw new PlanLimitError(
      `Plan limit reached: ${label} (${plan[key]}). Upgrade your plan.`,
    );
  }
}
