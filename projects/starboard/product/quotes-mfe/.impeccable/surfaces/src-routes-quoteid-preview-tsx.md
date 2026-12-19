---
version: 1
slug: "src-routes-quoteid-preview-tsx"
primary_target: "src/routes/$quoteId_.preview.tsx"
related_targets: ["src/routes/$quoteId.tsx"]
---

# Quote PDF preview

Mode: Operate
Audience: freight operators on the quote desk
Job: open the current quote as an A4 document and print or save it
Proof: company document header on every page, live quote lanes and sell charges
Constraints: A4 portrait; letterhead repeats on each page; opens in a new tab from the quote topbar
Direction: print preview. Gray canvas, white A4 sheets, company letterhead, quote body.

## Direction contract

THESIS: The quote preview is a stack of A4 pages with the company letterhead on every sheet. It refuses a scrolling HTML article that ignores page breaks.

OWN-WORLD: Starboard quote desk around the canvas. Document pages stay white with black type, square letterhead, JetBrains Mono on quote numbers.

STORY: The operator opens PDF preview from the quote topbar, checks the letterhead and page breaks, then prints or saves the PDF.

FIRST VIEWPORT: Preview toolbar with Print / Save PDF, then the first A4 sheet with company header and quote identity.

FORM: A4 page stack. seed: none (pinned) "Keep the page size A4" and company document header on each page.
