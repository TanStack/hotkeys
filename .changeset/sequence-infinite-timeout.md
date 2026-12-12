---
'@tanstack/hotkeys': patch
---

Stop a sequence with `timeout: Infinity`, or any timeout too long for a browser timer, from setting timers in a loop while it waits for the next key. Stop a recorder with `idleTimeoutMs: Infinity` from committing right after the first step.
