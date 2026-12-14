export type LifecycleStatus =
  | "not_applicable"
  | "expired"
  | "expiring_soon"
  | "valid";

export function getDateStatus(
  date: string | Date | null,
  reminderDays = 30
): LifecycleStatus {
  if (!date) return "not_applicable";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const target = new Date(date);
  target.setHours(0, 0, 0, 0);

  const daysRemaining = Math.ceil(
    (target.getTime() - today.getTime()) /
      (1000 * 60 * 60 * 24)
  );

  if (daysRemaining < 0) return "expired";
  if (daysRemaining <= reminderDays) return "expiring_soon";

  return "valid";
}

export function calculateWarrantyEndDate(
  manufacturedAt: string | Date,
  warrantyMonths: number
): Date {
  const date = new Date(manufacturedAt);

  const originalDay = date.getDate();

  date.setDate(1);
  date.setMonth(date.getMonth() + warrantyMonths);

  const lastDay = new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0
  ).getDate();

  date.setDate(Math.min(originalDay, lastDay));

  return date;
}

export function getLifecycleDetails(product: {
  expiry_date?: string | Date | null;
  warranty_end_date?: string | Date | null;
}) {
  return {
    expiryStatus: getDateStatus(product.expiry_date ?? null),
    warrantyStatus: getDateStatus(
      product.warranty_end_date ?? null
    ),
  };
}