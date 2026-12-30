# AI Credit Checker 2.1.9

## Fly.io no longer mistakes a loading page for `$0.00`

The app could read Fly.io's billing page before the real balance had loaded and save the placeholder zero. Balances must now hold steady before they are saved. A zero must hold for 8 seconds and appear again on a freshly loaded page. If your previous balance was positive, the next check must also agree, so a genuine drop to zero can take one extra check to appear.

If your saved Fly.io balance is one of those false zeros, the app falls back to your latest positive reading until the next check.

## Saved balances and automatic retry

- When a check fails or is overdue, the last verified balance stays visible for up to 7 days instead of `∞`. It is dimmed with a “Saved balance” badge on the dashboard and marked `~` in the menu bar.
- A failed check retries once in the background. It does not retry when a sign-in is needed, or reload an account window you have open.

## Update

Use **Preferences → Check for updates → Download & restart**, or replace the app with the one from `AI-Credit-Checker-2.1.9-macOS-arm64.zip`. Sessions, preferences and history are retained.

This remains an Apple Silicon, ad-hoc-signed build, not Developer ID signed or notarized.

## Validation

20 unit tests and the full Electron suite pass using synthetic pages. Reading your live Fly.io account remains the acceptance test.
