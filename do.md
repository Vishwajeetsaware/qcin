# QCIN Business Helper — Low-Credit Implementation Prompt

Website: https://www.qcin.in/

## Main objective

Add a new revenue-generating section called **Business Helper** to QCIN. It should help people across India access free business tools, purchase digital products, and request paid digital services.

All these features must be accessible through a beautiful, elegant, animated circular floating button positioned at the **bottom-left corner of the website**.

**The existing website UI must remain unchanged everywhere except the new Business Helper page and the minimum changes required for the floating button. Preserve the existing two-month free offer exactly as it is.**

## 1. STRICT AI CREDIT-SAVING RULES

This is a critical requirement.

- Use the minimum possible Claude Code credits and tokens.
- First inspect the project structure and only the files relevant to this task.
- Search for the existing UPI ID, QR image, payment details, and uploaded assets before asking me for them.
- If my UPI ID or QR is already available in the project or accessible uploaded files, reuse the actual verified details.
- Never invent a UPI ID, payment recipient, or QR code.
- Give me a brief plan and then implement the changes.
- Do not repeatedly scan the entire repository.
- Do not reread large files unnecessarily.
- Reuse existing components, libraries, styles, database, authentication, and email infrastructure.
- Do not install new packages unless essential.
- Do not create duplicate components or duplicate database tables.
- Avoid unrelated refactoring, redesigns, and feature additions.
- Do not generate multiple alternative designs.
- Use concise progress notes and targeted terminal commands.
- Run targeted checks while working and perform the necessary final tests once.
- Do not repeatedly run full builds after every minor edit.
- Keep the implementation simple, maintainable, secure, and inexpensive to host.

If the UPI details cannot be found, complete the rest of the implementation using one clearly documented configuration placeholder and tell me exactly where to enter my actual UPI ID and QR asset.

## 2. Create an attractive circular floating button

Add a floating button fixed to the **bottom-left corner** of the website.

This button is the main entry point for the new Business Helper section.

### Visual requirements

- Use an elegant circular design with a polished gradient or colors that complement the existing QCIN branding.
- Include a recognizable icon representing business tools, earning opportunities, or a business assistant.
- Add a subtle rotating outer ring or circular animated border.
- Use a smooth, attractive glow or pulse animation that draws attention without distracting visitors.
- Include a small label such as "Business Hub" or "Earn & Grow" so visitors understand what the button does.
- On hover, display a tooltip such as "Explore free tools, business templates and services".
- Add a subtle hover effect and smooth opening animation.
- Make the button visually attractive, professional, and trustworthy rather than childish or overly flashy.
- Ensure the label is readable and does not cover page content.
- Respect mobile safe areas and avoid covering important controls.
- Support keyboard focus, accessible naming, and reduced-motion preferences.
- Use lightweight CSS animations instead of adding a heavy animation library.

### Interaction requirements

When clicked, open an elegant, responsive Business Helper panel or dedicated Business Helper page.

Prefer a small floating panel with a clear heading, concise introduction, and attractive navigation cards. If the available space is insufficient on mobile, open a dedicated responsive page.

The panel must contain links to:

1. Free Business Tools.
2. Digital Products.
3. Website and Digital Services.
4. Business Templates.
5. How Payments Work.
6. My Orders or Order Status, if supported by the existing authentication and data model.

Make the panel easy to close and prevent background scrolling only when appropriate.

Keep the floating button available across appropriate public website pages, but do not let it interfere with authentication screens, existing dashboard controls, or other critical interactions.

Do not redesign the existing navbar, footer, homepage, pricing page, or dashboard.

## 3. Create the Business Helper page

Create a dedicated route consistent with the existing framework, preferably `/business-helper`.

The page should look more elegant and attractive than a basic list of links.

Use:

- A polished hero section.
- Clear typography and generous spacing.
- Attractive cards with subtle shadows and rounded corners.
- Simple illustrations or lightweight icons.
- Small, purposeful animations.
- Clear prices and calls to action.
- Responsive mobile layouts.
- Consistent colors and components from the existing QCIN design system.

Explain that this is an independent service for individuals, students, freelancers, entrepreneurs, and small businesses.

Do not change the positioning of QCIN's existing manufacturing quality-control product.

## 4. Free business tools

Implement three functional tools:

**A. Profit and selling-price calculator**
- Enter cost, expenses, and selling price.
- Calculate profit and profit margin.
- Explain the calculations.

**B. Invoice and quotation generator**
- Allow users to enter business details, customer details, items, quantities, and prices.
- Generate a printable or downloadable invoice or quotation.
- Clearly distinguish ordinary invoices from legally compliant tax invoices; do not claim GST compliance unless correctly implemented.

**C. Business expense calculator**
- Enter expenses and revenue.
- Calculate totals and net results.
- Provide a simple printable summary.

Prefer lightweight client-side calculations and avoid requiring account registration for basic use.

## 5. Sell digital products

Create a simple catalogue containing:

- Invoice and quotation templates — ₹49.
- Business expense and profit spreadsheet — ₹99.
- Business starter bundle with a plan, proposal, and templates — ₹199.

Allow prices to be maintained in one simple configuration file or existing product system.

Use original or properly licensed materials.

Do not create fake testimonials, fabricated customer numbers, or claims that products are already popular.

## 6. Offer paid services

Add a service catalogue with indicative starting prices:

- Basic landing page — ₹999.
- Professional small-business website — ₹2,499.
- Digital setup assistance — ₹299.

Clearly explain deliverables, limitations, expected delivery times, and any separately charged domain or hosting costs.

Include a service enquiry form with validation and a clear contact method.

Use existing email or enquiry functionality wherever possible. Do not introduce another provider or paid infrastructure unless necessary.

## 7. Use my actual UPI details

**Before implementation, search the available project files and accessible uploaded assets for my existing UPI ID and UPI QR code. Reuse them if they are actually available.**

Do not guess the UPI ID based on my email address or website name.

### Manual payment process

1. Customer selects a product or service.
2. The system creates a unique order reference.
3. The page displays the correct item, amount, recipient details, and QR code.
4. The customer pays using their UPI app.
5. The customer submits the transaction reference and optionally a payment screenshot.
6. The order is saved as `pending_verification`.
7. An authorized administrator checks the actual bank or merchant transaction record.
8. The administrator confirms or rejects the payment.
9. Only after verified confirmation is the order marked `paid`.
10. Paid downloads become accessible, or the requested service moves to fulfillment.

Clearly explain that QR payments are manually verified and are not automatically detected.

### Payment security

- Never mark an order paid merely because a screenshot was submitted.
- Never trust a customer-provided transaction reference without checking the actual payment.
- Never trust prices supplied by the browser.
- Validate product IDs and amounts on the server.
- Protect admin actions with server-side authentication and authorization.
- Keep customer orders and payment evidence private.
- Restrict paid downloads until verification.
- Never request a UPI PIN, OTP, bank password, or card details.
- Do not invent payment credentials or use a fabricated QR.
- Do not implement an automatic payment gateway.

If the existing architecture cannot support secure order verification, explain the limitation and implement only the parts that can be made secure.

## 8. Customer policies

Reuse existing policy pages where suitable, and provide clear links for:

- Terms and conditions.
- Privacy policy.
- Refund and cancellation policy.
- Contact and support.
- Product delivery and service timelines.

Do not invent legal business information or guarantee outcomes.

## 9. SEO

Optimize the new public pages for relevant searches without keyword stuffing.

Potential terms include:

- Free invoice generator.
- Business profit calculator.
- Invoice templates for small businesses in India.
- Business proposal templates.
- Affordable website creation services.

Implement unique titles, meta descriptions, descriptive headings, canonical URLs, internal links, and correct sitemap entries.

Keep private admin and order pages out of search indexes.

Preserve existing SEO metadata wherever possible. Do not promise first-place rankings.

## 10. Preserve existing QCIN functionality

- Do not change the existing two-month free offer.
- Do not change subscription or payment logic for the manufacturing product.
- Do not redesign the existing UI.
- Do not remove existing features or routes.
- Preserve authentication, permissions, and database security.
- Reuse the existing framework and design system.
- Keep the new Business Helper independent of existing manufacturing workflows.

## 11. Final testing

Perform targeted tests for:

- Floating button positioning, animation, keyboard access, and mobile behavior.
- Business Helper navigation.
- All three free tools.
- Product pricing and order creation.
- UPI QR display and recipient information.
- Pending, rejected, and verified payment states.
- Administrator authorization and paid-download access.
- Existing homepage, pricing, authentication, dashboard, and two-month free offer.
- SEO metadata, canonical URLs, and sitemap entries.
- Available type checking, linting, and production build.

Report only the files changed, features implemented, required configuration, tests actually performed, and any remaining manual steps.

### Final execution instruction

Start with a short plan and targeted inspection. Then implement the complete feasible MVP in the fewest logical batches.

**Prioritize minimal credit usage, an attractive animated circular Business Helper button, secure manual UPI payments, useful free tools, and a working path to revenue. Do not waste credits on unrelated changes or a site-wide redesign.**