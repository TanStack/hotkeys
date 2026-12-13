# Overlay escape

## Request given to the agent

> Escape is clearing my selection when I dismiss a dialog. Let the browser close the native modal normally. In the inspector, Escape from its field should close the inspector unless a menu already handled the key. The menu cancels the event but it still bubbles. Only clear the selection when nothing is open. Leave focus management to the host.

## Grading

[UI libraries and overlays](../../../../../docs/guides/ui-libraries-and-overlays.md) assigns native Escape to the browser. Accept a custom dialog target or a dialog scope. Check native cancel and close, an already prevented Escape in the custom field and page restoration in Chromium.
