---
title: Track Held Keys and Modifier State in Vue
id: held-key-state-helpers
description: Track which keys are currently held down in Vue, distinguish left and right modifiers, and read held key state inside event handlers without extra updates.
redirect_from:
  - framework/vue/guides/key-state-tracking
---

Held-key composables let your UI react while the user holds keys down, such as swapping a button from "Move to trash" to "Delete permanently" while `Shift` is held, or rendering a live key display. To reveal shortcut badges while holding a modifier, see [Hotkey Hints](./hotkey-hints).

Each composable returns a readonly ref, which templates unwrap automatically.

## Show all held keys

`useHeldKeys()` returns every currently held key in press order (for example, `['Control', 'Shift', 'A']`):

```vue
<script setup lang="ts">
import { useHeldKeys } from '@tanstack/vue-hotkeys'

const heldKeys = useHeldKeys()
</script>

<template>
  <div>
    {{ heldKeys.length > 0 ? `Held: ${heldKeys.join(' + ')}` : 'No keys held' }}
  </div>
</template>
```

To format held keys with platform labels (`Shift` to `⇧` on macOS, `Escape` to `Esc`), wrap each raw key string as `{ key }` when passing it to `formatForDisplay`.

## React to a single key

When a component only cares about one key, call `useKeyHold(key)`. It returns a `ComputedRef<boolean>` that updates only when that key's state changes, and also accepts a ref or getter:

```vue
<script setup lang="ts">
import { useKeyHold } from '@tanstack/vue-hotkeys'

defineProps<{ file: File }>()
const isShiftHeld = useKeyHold('Shift')
</script>

<template>
  <div>
    <span>{{ file.name }}</span>
    <button v-if="isShiftHeld" @click="permanentlyDelete(file)">
      Delete permanently
    </button>
    <button v-else @click="moveToTrash(file)">Move to trash</button>
  </div>
</template>
```

Letters match case-insensitively (`'a'` and `'A'` are identical), while named keys are case-sensitive (`'Shift'`, `'Escape'`).

## Distinguish left and right modifiers

`useHeldKeyCodes()` maps each held key name to its physical `event.code`, letting you tell `ShiftLeft` apart from `ShiftRight`:

```vue
<script setup lang="ts">
import { useHeldKeyCodes } from '@tanstack/vue-hotkeys'

const heldCodes = useHeldKeyCodes() // e.g. { Shift: 'ShiftLeft', Control: 'ControlRight' }
</script>

<template>
  <p v-if="heldCodes.Shift === 'ShiftRight'">Right Shift is held</p>
</template>
```

## Read held keys without subscribing to updates

Inside click or canvas handlers where you only need to check key state at the moment of the event, read the shared tracker from `getKeyStateTracker()`:

```vue
<script setup lang="ts">
import { getKeyStateTracker } from '@tanstack/vue-hotkeys'

const tracker = getKeyStateTracker()

function onClick() {
  if (tracker.isKeyHeld('Space')) startPanning()
  else if (tracker.isAnyKeyHeld(['Shift', 'Control'])) addToSelection()
  else select()
}
</script>

<template>
  <canvas @click="onClick" />
</template>
```

Call `getKeyStateTracker()` during `setup` so it starts listening before the user holds a key. The tracker also provides `getHeldKeys()` and `areAllKeysHeld(keys)`. Never destroy the shared tracker on unmount, because all held-key composables share the same instance. For simple modifier checks in mouse or wheel events, the native event's `shiftKey`, `altKey`, `metaKey`, and `ctrlKey` properties are already available.

## Automatic stuck-key protection

Browsers frequently drop `keyup` events when focus leaves the page or when OS shortcuts run. TanStack Hotkeys guards against stuck held keys automatically:

- **Focus loss and context menus:** switching apps (`Command+Tab`) or hiding the tab clears held state. Opening a native context menu releases every held key except modifiers that are still down. Custom context menus that call `preventDefault()` on `contextmenu` keep held state intact.
- **macOS `Command` release:** releasing `Command` on macOS clears other held keys, because macOS swallows `keyup` events for keys released while `Command` is down.
- **Swallowed modifier keyups:** OS shortcuts that steal a `keyup` without blurring the window (such as macOS `Cmd+Shift+4` screenshots) resync on the next keyboard or mouse event.

## Need Caps Lock or Num Lock?

Lock keys toggle on and off rather than staying physically held, so `useKeyHold('CapsLock').value` is only `true` while the key is pressed down. To check whether Caps Lock, Num Lock, or Scroll Lock is active, see [Lock Keys](./key-lock-state).

See the [useHeldKeys example](../examples/useHeldKeys) and [useKeyHold example](../examples/useKeyhold).
