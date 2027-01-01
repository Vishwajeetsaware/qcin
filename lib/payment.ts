// Manual payment details (UPI + bank transfer). Public values only — shown to paying customers.
// Fill these in Vercel / .env.local; unset values render a visible "[to be added]" placeholder.
const v = (x?: string) => x?.trim() || "";

export const PAYMENT = {
  payee: v(process.env.NEXT_PUBLIC_PAYEE_NAME) || "QCIN",
  upiId: v(process.env.NEXT_PUBLIC_UPI_ID),
  bank: {
    accountName: v(process.env.NEXT_PUBLIC_BANK_ACCOUNT_NAME),
    accountNumber: v(process.env.NEXT_PUBLIC_BANK_ACCOUNT_NUMBER),
    ifsc: v(process.env.NEXT_PUBLIC_BANK_IFSC),
    bankName: v(process.env.NEXT_PUBLIC_BANK_NAME),
  },
};

// Short, unambiguous reference (no 0/O/1/I) the customer puts in the UPI note / bank remarks
export function paymentReference() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return "QCN-" + Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

// Standard UPI deep link; any UPI app can scan it as a QR code
export const upiLink = (amount: number, reference: string) =>
  `upi://pay?${new URLSearchParams({ pa: PAYMENT.upiId, pn: PAYMENT.payee, am: amount.toFixed(2), cu: "INR", tn: `QCIN ${reference}` })}`;

export const PAYMENT_STATUS: Record<string, string> = {
  pending: "Awaiting payment", submitted: "Under verification", approved: "Approved", rejected: "Rejected",
};
