---
version: 1
slug: "src-routes-quoteid-history-tsx"
primary_target: "src/routes/$quoteId_.history.tsx"
related_targets: ["src/routes/$quoteId.tsx"]
---

# Quote history

Mode: Operate
Audience: freight operators on the quote desk
Job: open a past quote version, read the preview, and restore when needed
Proof: real history timestamps, actor, and rebuilt quote snapshot
Constraints: keep Starboard quote-desk chrome; leave lane editing on the quote view; history leaves the right sidebar
Direction: Google Sheets version history. Preview on the left, timestamps on the right, opened from a history icon on the quote topbar.

## Direction contract

THESIS: Version history is a full quote page with a live preview and a timestamp rail. It refuses a cramped sidebar list with no document view.

OWN-WORLD: Starboard quote desk. Background, Foreground, square controls, JetBrains Mono on quote IDs and overlay titles, hairline borders.

STORY: The operator opens history from the quote topbar, scans timestamps, reads the quote as it was after that action, and restores as a copy or in place.

FIRST VIEWPORT: Back control and version title on the left preview of the selected quote. Right rail titled Version history with month groups, selected timestamp, actor, and restore.

FORM: Preview plus timestamp rail. seed: none (pinned) "like google sheet does - preview and history timestamps"

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
