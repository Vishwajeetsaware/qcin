# QCIN monetization & unit economics (internal)

Prices live in `lib/pricing.ts` (single source for pricing page, JSON-LD and checkout). Everything below is a **model to fill with your real numbers** — no figures here are forecasts or promises.

## Plan architecture
| Plan | Monthly | Annual (10 × monthly) | Limits | Who it's for |
|---|---|---|---|---|
| Free trial | ₹0 for 14 days | — | 1 plant, 5 users, Starter features | Evaluation (everyone starts here) |
| Starter | ₹2,499 | ₹24,990 (saves ₹4,998) | 1 plant, 10 users, core QC modules | Small plants, first digital QMS |
| Professional | ₹6,999 | ₹69,990 (saves ₹13,998) | 3 plants, 30 users, + traceability, supplier, customer quality, portal, workflow rules | Growing plants with OEM customers |
| Enterprise | Custom | Contract | Custom limits, onboarding, invoice billing | Multi-plant groups |

Annual saving is exact: `12 × monthly − 10 × monthly = 2 × monthly`.

> Limits are displayed and stored (`subscriptions` table) but **not yet enforced in-app**. Before charging at scale, add checks on plant/user creation and module access using `subscriptions.plan` and `status`/`trial_ends_at`.

## Launch rules (enforced in `supabase/012_billing.sql`)
- Every new company starts on **Starter** (`subscriptions` row created by trigger), 14-day free trial.
- Companies registering before **10 Nov 2026 00:00 IST** get `status = launch_offer`, Starter free for 2 months (`free_until`). Change the date in both `launch_offer_active()` (SQL) and `LAUNCH_OFFER_ENDS` (`lib/pricing.ts`).
- Upgrades away from Starter are blocked for 14 days (`upgrade_locked_until`, enforced by the `subscriptions_guard` trigger).
- Plan changes are manual (Supabase SQL editor / service role) until online payments exist.

## Payments (not active)
Instamojo is shown as "verification pending" only; no checkout, webhook or payment code is deployed. When the merchant account is approved: create payment requests server-side with amounts from `lib/pricing.ts`, verify the webhook MAC with the private salt, re-fetch the payment from the Instamojo API before activating, and never trust the browser redirect. Keep secrets server-only.

## Core formulas
```
MRR                      = Σ active monthly subscriptions + Σ (annual price ÷ 12)
Revenue (monthly)        = active paid customers × ARPA (average revenue per account per month)
Payment fees             = revenue × gateway fee % (+ GST on fees)       ← use your Instamojo rate card
Variable infra/API cost  = customers × (Supabase/Vercel/email/storage cost per customer)
Gross contribution       = revenue − payment fees − variable infra/API costs
Contribution per customer= ARPA − (ARPA × fee %) − variable cost per customer
Break-even customers     = fixed monthly costs ÷ contribution per customer   (round up)
Trial conversion %       = trials converting to paid ÷ trials started (same cohort)
New customers / month    = trials started × trial conversion %
Logo churn %             = customers lost in month ÷ customers at start of month
Customer lifetime (months)≈ 1 ÷ monthly churn %
LTV                      = contribution per customer × customer lifetime
CAC                      = (marketing + sales spend in period) ÷ new customers in period
Payback (months)         = CAC ÷ contribution per customer   — aim ≤ 12
```

### Worked template (replace every input)
| Input | Your value |
|---|---|
| Fixed monthly costs (salaries, tools, base hosting, accounting, marketing retainer) | F |
| ARPA (mix of Starter/Professional, annual ÷ 12) | A |
| Gateway fee % | f |
| Variable cost per customer per month (DB rows, storage, email, AI/API calls) | v |

Contribution per customer `c = A × (1 − f) − v` → Break-even customers `= ⌈F ÷ c⌉`.

Example arithmetic only (illustrative, not a forecast): with A = ₹4,000, f = 3%, v = ₹300 → c = ₹3,580. If F = ₹1,50,000 → break-even = ⌈41.9⌉ = 42 paying customers.

## Growth levers
- **Acquisition:** SEO (solution/industry pages + guides), templates as lead magnets, LinkedIn content, association talks, consultant partners. Track signups by `utm_source`.
- **Trial conversion:** onboarding checklist (first template → first inspection → first NCR), day-3/day-10 emails, a demo call offer before trial end.
- **Annual plans:** default the billing page to annual; offer annual at renewal time.
- **Enterprise demos:** respond within 1 business day; scope plants/users; written quote with invoice billing.
- **Retention:** monthly KPI report email, quarterly review for Professional+, fast support. Track churn reasons.
- **Support cost:** keep guides/FAQ current to deflect tickets; budget support hours per 10 customers.
- **Costs to monitor monthly:** gateway fees, Supabase plan/egress, Vercel usage, SMTP volume, any AI/API usage, marketing spend.
