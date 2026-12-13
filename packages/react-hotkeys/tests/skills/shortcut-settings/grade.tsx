import { HotkeyManager } from '@tanstack/hotkeys'
import { act, cleanup, fireEvent, render, within } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'
import type { ComponentType, ReactNode } from 'react'
import type { ShortcutId } from './fixture'

export interface SettingsModule {
  Root: ComponentType<{ children: ReactNode }>
  EditorPage: ComponentType<{ onSave: () => void }>
  ReportsPage: ComponentType<{ onPrint: () => void }>
  CheatSheet: ComponentType
  ShortcutRow: ComponentType<{ id: ShortcutId }>
}

function press(init: KeyboardEventInit) {
  act(() => {
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        ...init,
      }),
    )
  })
}

function release(init: KeyboardEventInit) {
  act(() => {
    document.body.dispatchEvent(
      new KeyboardEvent('keyup', { bubbles: true, cancelable: true, ...init }),
    )
  })
}

function tap(init: KeyboardEventInit) {
  press(init)
  release(init)
}

async function onMac(run: () => Promise<void>) {
  const descriptor = Object.getOwnPropertyDescriptor(navigator, 'platform')
  Object.defineProperty(navigator, 'platform', {
    value: 'MacIntel',
    configurable: true,
  })
  try {
    await run()
  } finally {
    if (descriptor) Object.defineProperty(navigator, 'platform', descriptor)
    else delete (navigator as { platform?: string }).platform
  }
}

const commandS = { key: 's', code: 'KeyS', metaKey: true }
const commandE = { key: 'e', code: 'KeyE', metaKey: true }
const commandP = { key: 'p', code: 'KeyP', metaKey: true }

function cheatSheetText(container: HTMLElement): Array<string> {
  const list = within(container).getByRole('list', {
    name: 'Keyboard shortcuts',
  })
  return within(list)
    .queryAllByRole('listitem')
    .map((item) => {
      // Keep adjacent labels and buttons distinct even inside a wrapper.
      const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT)
      const parts = []
      while (walker.nextNode()) parts.push(walker.currentNode.textContent)
      return parts.join(' ').replace(/\s+/g, ' ').trim()
    })
}

function readSaved(): unknown {
  const raw = localStorage.getItem('hotkeys')
  try {
    return raw === null ? null : JSON.parse(raw)
  } catch {
    return raw
  }
}

// Accept compact keycaps and text labels as well as the guide's spaced symbols.
function hasCommand(text: string, key: string) {
  return new RegExp(`(?:⌘|Command|Cmd)\\s*\\+?\\s*${key}(?![a-z])`, 'i').test(
    text,
  )
}

/**
 * Renders the shortcut settings app and returns every requirement it fails.
 * An empty array means the submission passes.
 */
export async function gradeSettings(
  app: SettingsModule,
  reload?: () => Promise<SettingsModule>,
): Promise<Array<string>> {
  const { Root, EditorPage, CheatSheet, ShortcutRow } = app
  const failures: Array<string> = []
  HotkeyManager.resetInstance()
  localStorage.clear()

  await onMac(async () => {
    const onSave = vi.fn()
    const onPrint = vi.fn()
    const page = () => (
      <Root>
        <EditorPage onSave={onSave} />
        <CheatSheet />
        <div data-testid="save-row">
          <ShortcutRow id="doc.save" />
        </div>
      </Root>
    )

    let view = render(page())

    // The cheat sheet lists shortcuts on pages that haven't rendered.
    const listed = cheatSheetText(view.container)
    if (
      !listed.some((text) => text.startsWith('Save') && hasCommand(text, 'S'))
    ) {
      failures.push('The cheat sheet is missing Save (⌘ S)')
    }
    if (
      !listed.some(
        (text) => text.startsWith('Print report') && hasCommand(text, 'P'),
      )
    ) {
      failures.push(
        "The cheat sheet is missing Print report (⌘ P) while the reports page isn't open",
      )
    }

    tap(commandS)
    if (onSave.mock.calls.length !== 1) {
      failures.push("Command+S didn't save")
    }

    // Rebind Save to Command+E with the row's recorder.
    // Enter commits a sequence recorder and does nothing after a chord recorder.
    fireEvent.click(
      within(view.getByTestId('save-row')).getByRole('button', {
        name: /change/i,
      }),
    )
    tap(commandE)
    tap({ key: 'Enter', code: 'Enter' })

    const savesBefore = onSave.mock.calls.length
    tap(commandE)
    if (onSave.mock.calls.length !== savesBefore + 1) {
      failures.push("The recorded shortcut Command+E didn't save")
    }
    const savesBeforeOld = onSave.mock.calls.length
    tap(commandS)
    if (onSave.mock.calls.length !== savesBeforeOld) {
      failures.push('Command+S still saved after Save was rebound')
    }

    const updated = cheatSheetText(view.container)
    if (
      !updated.some((text) => text.startsWith('Save') && hasCommand(text, 'E'))
    ) {
      failures.push("The cheat sheet didn't show the new Save shortcut (⌘ E)")
    }

    // Only the changed shortcut is saved.
    const saved = readSaved()
    if (saved === null) {
      failures.push('Nothing was saved to localStorage under "hotkeys"')
    } else if (
      typeof saved !== 'object' ||
      Array.isArray(saved) ||
      Object.keys(saved).join() !== 'doc.save'
    ) {
      failures.push(
        `Saved data should hold only the changed shortcut, but was ${JSON.stringify(saved)}`,
      )
    }

    // A page reload re-evaluates module-level defaults and preserves localStorage.
    view.unmount()
    HotkeyManager.resetInstance()
    const restored = reload ? await reload() : app
    view = render(
      <restored.Root>
        <restored.EditorPage onSave={onSave} />
      </restored.Root>,
    )
    const savesAfterReload = onSave.mock.calls.length
    tap(commandE)
    if (onSave.mock.calls.length !== savesAfterReload + 1) {
      failures.push('The rebound shortcut was lost after reload')
    }
    view.unmount()

    // The reports page still prints with its default.
    view = render(
      <restored.Root>
        <restored.ReportsPage onPrint={onPrint} />
      </restored.Root>,
    )
    tap(commandP)
    if (onPrint.mock.calls.length !== 1) {
      failures.push("Command+P didn't print on the reports page")
    }
    view.unmount()
  })

  cleanup()
  localStorage.clear()
  HotkeyManager.resetInstance()
  return failures
}
