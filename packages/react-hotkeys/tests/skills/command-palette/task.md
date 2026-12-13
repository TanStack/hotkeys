# Command palette

## Request given to the agent

> The host already mounts the open palette inside a layer that pauses page shortcuts. Render the command buttons immediately, without another opener or close control. Fill in the Commands palette from the current page's shortcut list. Opening it pauses page shortcuts, but I should still be able to click a command and see its usage count go up once. Show a button with the command name for each available action. Skip unnamed or disabled actions. Group alternate keys for one action, but keep separate actions with the same name. Keep the list up to date while it's open.

## Grading

[Palette commands](../../../../../docs/framework/react/guides/cheat-sheet-ui-helpers.md#build-a-command-palette-with-trigger) and [alternate grouping](../../../../../docs/framework/react/guides/cheat-sheet-ui-helpers.md#deduplicating-alternates-in-a-list) recommend mounted registration views, excluding disabled entries and grouping by primary ID. Check actual callbacks and trigger counts while page shortcuts remain suspended.
