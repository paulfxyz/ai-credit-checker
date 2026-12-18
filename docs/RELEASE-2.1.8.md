# AI Credit Checker 2.1.8

## Cmd+W closes the window

A new **File → Close Window** menu item, with the **Cmd+W** shortcut, closes the dashboard or whichever account window is in front. Before, the shortcut did nothing because macOS's standard Window menu has no Close item.

Closing works like the red button: the window hides, and your sessions, scheduled checks and menu bar item keep running. Reopen the dashboard from the menu bar icon or **AI Credit Checker → Open dashboard**.

## Update

Use **Preferences → Check for updates → Download & restart**, or replace the app with the one from `AI-Credit-Checker-2.1.8-macOS-arm64.zip`. Sessions, preferences and history are retained.

This remains an Apple Silicon, ad-hoc-signed build, not Developer ID signed or notarized.

## Validation

17 unit tests and the full Electron suite pass, including a check that Close Window hides an account window without destroying it.
