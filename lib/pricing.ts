export type PlanCode = "basic" | "maximum";
export type BillingPeriod = "month" | "quarter" | "year";

export interface PlanPricing {
  code: PlanCode;
  name: string;
  basePrice: number;
  includedStores: number;
  includedEmployees: number;
  includedLabel: string;
}

export const EXTRA_STORE_PRICE = 20;
export const EXTRA_EMPLOYEE_PRICE = 5;
/** Каждый магазин сверх включённых даёт столько сотрудников бесплатно. */
export const EMPLOYEES_PER_EXTRA_STORE = 1;
export const MAX_QUANTITY = 1000;

export const PLAN_PRICING: Record<PlanCode, PlanPricing> = {
  basic: {
    code: "basic",
    name: "Базовый",
    basePrice: 79,
    includedStores: 1,
    includedEmployees: 3,
    includedLabel: "1 магазин и 3 сотрудника",
  },
  maximum: {
    code: "maximum",
    name: "Максимум",
    basePrice: 240,
    includedStores: 10,
    includedEmployees: 30,
    includedLabel: "10 магазинов и 30 сотрудников",
  },
};

export const PERIODS: Record<BillingPeriod, { months: number; discountPercent: number }> = {
  month: { months: 1, discountPercent: 0 },
  quarter: { months: 3, discountPercent: 10 },
  year: { months: 12, discountPercent: 20 },
};

export interface Quote {
  plan: PlanCode;
  period: BillingPeriod;
  stores: number;
  employees: number;
  months: number;
  basePrice: number;
  extraStores: number;
  extraStoresAmount: number;
  /** Сотрудники в цене: включённые + по одному за каждый доп. магазин. */
  freeEmployees: number;
  extraEmployees: number;
  extraEmployeesAmount: number;
  monthlyTotal: number;
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  total: number;
  perMonth: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function clampQuantity(value: number, min: number): number {
  if (!Number.isFinite(value)) return min;

  return Math.min(MAX_QUANTITY, Math.max(min, Math.floor(value)));
}

export function freeEmployeesFor(planCode: PlanCode, stores: number): number {
  const plan = PLAN_PRICING[planCode];

  return plan.includedEmployees + EMPLOYEES_PER_EXTRA_STORE * Math.max(0, stores - plan.includedStores);
}

export function quote(
  planCode: PlanCode,
  storesWanted: number,
  employeesWanted: number,
  period: BillingPeriod,
): Quote {
  const plan = PLAN_PRICING[planCode];
  const { months, discountPercent } = PERIODS[period];
  const stores = Math.max(plan.includedStores, clampQuantity(storesWanted, 1));
  const freeEmployees = freeEmployeesFor(planCode, stores);
  // Меньше бесплатных выбрать нельзя: они всё равно ничего не стоят.
  const employees = Math.min(
    MAX_QUANTITY,
    Math.max(freeEmployees, clampQuantity(employeesWanted, 0)),
  );
  const extraStores = stores - plan.includedStores;
  const extraEmployees = Math.max(0, employees - freeEmployees);
  const extraStoresAmount = extraStores * EXTRA_STORE_PRICE;
  const extraEmployeesAmount = extraEmployees * EXTRA_EMPLOYEE_PRICE;
  const monthlyTotal = plan.basePrice + extraStoresAmount + extraEmployeesAmount;
  const subtotal = monthlyTotal * months;
  const total = round2(subtotal * (1 - discountPercent / 100));

  return {
    plan: planCode,
    period,
    stores,
    employees,
    months,
    basePrice: plan.basePrice,
    extraStores,
    extraStoresAmount,
    freeEmployees,
    extraEmployees,
    extraEmployeesAmount,
    monthlyTotal,
    subtotal,
    discountPercent,
    discountAmount: round2(subtotal - total),
    total,
    perMonth: round2(total / months),
  };
}

export function signUpQuery(q: Pick<Quote, "plan" | "stores" | "employees" | "period">): string {
  const params = new URLSearchParams({
    plan: q.plan,
    stores: String(q.stores),
    employees: String(q.employees),
    period: q.period,
  });

  return params.toString();
}
