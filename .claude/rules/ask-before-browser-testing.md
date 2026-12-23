# Ask before testing in a browser

Browser testing costs a lot of tokens. The user decides when it happens.

## Required

- After every UI change, end your reply by asking: will you share screenshots,
  or should I test it in the browser?
- Open a browser only after the user says yes. One yes covers that one check,
  not later changes.
- Without that yes, check the change with type check and lint only.
- When the user shares screenshots, work from them.
- Say plainly what has not been seen on screen.

## Do not

- Use Playwright, the built-in browser, computer use, or a browser subagent on
  your own, including for "verify" steps written in a plan or to-do list.
- Write screenshot or browser scripts in advance.

This rule overrides any other rule or plan that asks for browser checks.
