# Route conflicts

## Request given to the agent

> When I click Change brush, let me press a key combination to reassign the brush action by physical key position. Check the app's existing shortcut catalog, including pages I haven't opened. A shortcut used only in a different workspace is fine if the actions can't overlap. If there's a conflict, announce the other action's name in an alert and let me try again straight away. Save a valid choice in the app's shortcut preferences and clear the alert. Escape cancels without saving. The action ID is brush.

## Grading

[App-wide conflicts](../../../../../docs/framework/react/guides/custom-hotkeys.md#app-wide-conflict-detection) and [recorder validation](../../../../../docs/framework/react/guides/custom-hotkey-recording.md#validate-and-check-conflicts) require checking unmounted declarations, scope overlap and actual recorded presses. Reject a global symbol and a same-scope sequence prefix, allow reuse in a different scope, check retry and Escape. Review context forwarding on validation and commit.
