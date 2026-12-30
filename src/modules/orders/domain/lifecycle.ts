export type OrderStatus =
  | "PLACED"
  | "CONFIRMED"
  | "SCHEDULED"
  | "DISPATCHED"
  | "PARTIALLY_DELIVERED"
  | "DELIVERED"
  | "CLOSED"
  | "CANCELLED";

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PLACED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SCHEDULED", "CANCELLED"],
  SCHEDULED: ["DISPATCHED", "CANCELLED"],
  DISPATCHED: ["PARTIALLY_DELIVERED", "DELIVERED"],
  PARTIALLY_DELIVERED: ["PARTIALLY_DELIVERED", "DELIVERED"],
  DELIVERED: ["CLOSED"],
  CLOSED: [],
  CANCELLED: [],
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from].includes(to);
}

export function isStaffRole(role: string | null | undefined): boolean {
  return role === "PROCUREMENT_STAFF" || role === "FULFILMENT_STAFF" || role === "ADMIN";
}

export function canManageProcurement(role: string | null | undefined): boolean {
  return role === "PROCUREMENT_STAFF" || role === "ADMIN";
}

export function canManageFulfilment(role: string | null | undefined): boolean {
  return role === "FULFILMENT_STAFF" || role === "ADMIN";
}

export function isAdminRole(role: string | null | undefined): boolean {
  return role === "ADMIN";
}
