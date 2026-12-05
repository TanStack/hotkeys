<script lang="ts">
  /** The box alone, for content rendered apart from its provider, such as a dialog. */
  import type { HotkeysProviderProps } from '@tanstack/svelte-hotkeys'

  let {
    scope = 'global',
    exclusive,
    enabled,
    children,
  }: Pick<
    HotkeysProviderProps,
    'scope' | 'exclusive' | 'enabled' | 'children'
  > = $props()

  const label = $derived.by(() => {
    const attributes = [
      scope !== 'global' && `scope="${scope}"`,
      exclusive &&
        `exclusive${exclusive === true ? '' : `={{ allow: [${exclusive.allow.map((s) => `'${s}'`).join(', ')}] }}`}`,
      enabled !== undefined && `enabled={${enabled}}`,
    ].filter(Boolean)
    return `<HotkeysProvider${attributes.map((a) => ` ${a}`).join('')}>`
  })
</script>

<fieldset
  class="scope-frame"
  data-exclusive={!!exclusive}
  data-enabled={enabled !== false}
>
  <legend><code>{label}</code></legend>
  {@render children()}
</fieldset>
