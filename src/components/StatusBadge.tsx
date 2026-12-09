import { STATUS_LABEL } from "@/lib/constants";

const STYLES: Record<string, string> = {
  confirmed: "bg-brand-soft text-brand-dark",
  completed: "bg-emerald-100 text-emerald-900",
  pending_payment: "bg-amber-100 text-amber-900",
  refund_pending: "bg-amber-100 text-amber-900",
  refunded: "bg-gray-100 text-gray-800",
  cancelled: "bg-gray-100 text-gray-800",
  expired: "bg-gray-100 text-gray-800",
  no_show: "bg-red-100 text-red-900",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STYLES[status] ?? "bg-gray-100 text-gray-800"}`}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}
