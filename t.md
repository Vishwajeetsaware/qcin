# QCIN Website Improvements — Minimum AI Credits, No Existing UI Changes

Website: https://www.qcin.in/

## Main rule

Improve the existing QCIN website without redesigning its current UI.

**Only the Guidelines page may receive a significant visual redesign.** Keep the existing homepage, navbar, footer, pricing, dashboard, colors, typography, layouts, buttons, and other pages unchanged unless a specific bug fix requires a minimal change.

### 1. Save credits and inspect efficiently

- Start by inspecting the project structure and only the files relevant to these requested changes.
- Give me a short implementation plan before editing.
- Do not repeatedly scan the entire repository.
- Do not rewrite working code or recreate existing components.
- Reuse existing libraries, components, styles, translations, database tables, and utilities.
- Do not install new packages unless absolutely necessary.
- Avoid unnecessary explanations, repeated analysis, duplicate code, and unrelated improvements.
- Do not generate multiple alternative implementations.
- Work in small batches and keep a short record of completed work so you do not repeat it.
- Use targeted searches and commands rather than dumping large files or logs.
- Fix only issues related to this task.
- Do not modify payment systems, billing, subscription logic, or existing business logic.

## 2. Improve the Guidelines page

Redesign only the Guidelines page using the existing QCIN design system.

Create an attractive, responsive, animated curved timeline showing:

1. Discover QCIN.
2. Set up a workspace and plant.
3. Create inspection checklists.
4. Record inspections and identify defects.
5. Manage CAPA and 8D corrective actions.
6. Track KPIs and traceability.
7. Improve quality and prepare for audits.

Add lightweight scroll animations, milestone highlighting, progress indication, expandable instructions, useful links, and a final getting-started checklist.

Ensure mobile compatibility, accessibility, and reduced-motion support. Avoid heavy animation libraries.

## 3. Fix the profile dropdown

Keep the existing profile icon and its position.

When clicked or tapped, the dropdown must:
- Have a solid, less-transparent background and readable text.
- Scroll when the contents exceed the available height.
- Display above other elements without clipping.
- Work on desktop and mobile.
- Close when clicking outside or pressing Escape.
- Preserve existing login, logout, and account functionality.

Make only the smallest necessary changes to the existing component and styles.

## 4. Add multilingual support

Support English, Hindi, and Gujarati.

- First check whether localization already exists.
- Reuse the existing solution if available.
- Add a language selector consistent with the current UI.
- Translate the Guidelines page, navigation, onboarding, forms, messages, and relevant dashboard labels.
- Keep the selected language consistent between pages and reloads.
- Use English as a fallback for missing translations.
- Do not translate technical abbreviations or brand names incorrectly.
- Avoid adding a large library for a simple requirement.

Use separate indexable language routes, localized metadata, and hreflang only where appropriate to the current framework.

## 5. Add useful features for adoption and business growth

Implement the following using existing components wherever possible:

**A. Interactive QCIN demo**
- Use fictional sample data.
- Demonstrate an inspection, a defect, a corrective action, and a resulting KPI.
- Keep demo data separate from actual customer records.

**B. Guided onboarding**
- Provide a checklist that helps new users configure their workspace and begin using QCIN.
- Reuse the existing authentication and database patterns.

**C. Quality cost calculator**
- Allow users to enter scrap and rework costs.
- Show transparent calculations and estimated potential savings.
- Do not promise guaranteed savings.

**D. Quality Learning Centre**
- Provide practical guides on inspections, CAPA, 8D, SPC, FPY, PPM, Cpk, traceability, and audit preparation.
- Use relevant links to existing QCIN features.
- Avoid generating large amounts of repetitive SEO content.

**E. Business Starter Hub**
- Help individuals start quality consulting or manufacturing-related service businesses.
- Provide a startup roadmap, sample service packages, pricing worksheet, business-plan outline, client proposal template, and client acquisition guide.
- Make resources practical and easy to access.
- Do not build a public expert directory or community in this phase.

Do not create decorative buttons or fake features. Implement only functionality supported by the current project architecture.

## 6. Improve website speed

First identify the most likely bottlenecks, then fix only the relevant ones.

- Reduce unnecessary rerenders and duplicate requests.
- Optimize images and font loading.
- Lazy-load heavy, noncritical components.
- Reduce unnecessary JavaScript and expensive animations.
- Avoid unnecessary dependencies.
- Preserve the existing UI and functionality.
- Avoid large architectural changes.

Measure available performance indicators and report actual results instead of claiming improvements without evidence.

## 7. Improve SEO

Optimize the existing website for relevant searches without keyword stuffing.

- Correct canonical URLs to use https://www.qcin.in/.
- Ensure sitemap.xml uses valid production URLs, not Vercel preview URLs.
- Verify robots.txt and indexing directives.
- Add unique page titles, meta descriptions, and descriptive headings.
- Add accurate structured data where appropriate, including Organization, SoftwareApplication, BreadcrumbList, and Article.
- Improve internal linking, image alt text, and crawlable page content.
- Optimize existing product and industry pages before creating new ones.
- Target relevant terms naturally, such as manufacturing quality control software, inspection management software, CAPA management software, 8D problem solving, SPC, and manufacturing traceability.
- Ensure localized pages have appropriate URLs and language metadata.
- Keep private dashboards and authenticated pages out of search indexes.
- Never invent customer testimonials, reviews, certifications, statistics, or product capabilities.
- Do not promise first place on Google.

Focus on meaningful, technically correct SEO rather than creating hundreds of pages or repeating keywords.

## 8. Testing and final report

After making the changes:

- Run the available type checker, linter, tests, and production build.
- Test the modified Guidelines page and profile dropdown.
- Verify language switching and translation fallbacks.
- Check new calculators and demo workflows.
- Validate sitemap URLs, canonical tags, metadata, and structured data.
- Check that the existing homepage, login, pricing, and dashboard still work.
- Fix only relevant regressions.
- Report changed files, completed features, test results, and any remaining manual steps.

Do not claim tests or deployment succeeded unless verified.

## Execution instruction

Begin with a brief plan and targeted inspection. Then implement the changes in small, logical batches without repeatedly asking me for approval for routine decisions.

Prioritize:
1. Profile dropdown fix and performance.
2. Animated Guidelines page.
3. English, Hindi, and Gujarati support.
4. Interactive demo, onboarding, and calculator.
5. Learning Centre and Business Starter Hub.
6. Technical SEO and testing.

**Keep the scope controlled, reuse existing code, minimize token usage, and preserve the existing website UI.**