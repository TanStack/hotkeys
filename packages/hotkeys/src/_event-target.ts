import { codeToLogicalKey } from './_keyboard-event'
import { ownValue } from './_keys'
import { normalizeKeyName } from './constants'
import type { Target } from './hotkey.types'

// Bitmask flags for keys that focused controls use themselves.
const VERTICAL = 1
const HORIZONTAL = 2
const HOME_END = 4
const PAGE = 8
const ENTER = 16
const SPACE = 32
const TYPEAHEAD = 64

const ACTIVATION = ENTER | SPACE
const NAVIGATION = VERTICAL | HORIZONTAL | HOME_END | PAGE
const RADIO = VERTICAL | HORIZONTAL | SPACE
const CARET = HORIZONTAL | HOME_END
const MENU = VERTICAL | HORIZONTAL | HOME_END | ACTIVATION | TYPEAHEAD

const KEY_BITS: Record<string, number> = {
  ArrowUp: VERTICAL,
  ArrowDown: VERTICAL,
  ArrowLeft: HORIZONTAL,
  ArrowRight: HORIZONTAL,
  Home: HOME_END,
  End: HOME_END,
  PageUp: PAGE,
  PageDown: PAGE,
  Enter: ENTER,
  Space: SPACE,
}

/**
 * Input types that aren't text fields, with the key mask each one keeps.
 * Browsers report unknown types as `'text'`.
 */
const INPUT_KEYS: Record<string, number> = {
  button: ACTIVATION,
  submit: ACTIVATION,
  reset: ACTIVATION,
  image: ACTIVATION,
  color: ACTIVATION,
  file: ACTIVATION,
  checkbox: SPACE,
  radio: RADIO,
  range: NAVIGATION,
}

// Nodes and windows can come from another frame (a same-origin iframe or a
// popup window), whose DOM classes differ from this window's. These helpers
// check `nodeType`, `localName`, and properties instead of using `instanceof`,
// which is false for every object from another frame.

function isElement(node: unknown): node is Element {
  return (node as Node | null)?.nodeType === 1 // Node.ELEMENT_NODE
}

/** Whether a target is a document or window, which receive every key press in their document. */
export function isDocumentLevel(target: Target): target is Document | Window {
  return 'document' in target || target.nodeType === 9 // Node.DOCUMENT_NODE
}

/** Returns the document a listener target belongs to, in any frame. */
export function getTargetDocument(target: Target): Document {
  // A document has no owner document
  return 'document' in target
    ? target.document
    : (target.ownerDocument ?? target)
}

// Focus

/** The focused element, looking inside open shadow roots. */
function getDeepActiveElement(doc: Document): Element | null {
  let active = doc.activeElement
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement
  }
  return active
}

/** The next node a key event bubbles to: a slot, a shadow host, or the parent. */
function composedParent(node: Node): Node | null {
  return (
    (node as Element).assignedSlot ??
    node.parentNode ??
    // A shadow root has no parent node; continue from its host.
    ((node as Partial<ShadowRoot>).host || null)
  )
}

/** Whether `node` is `ancestor` or inside it, across slots and shadow roots. */
function isInside(node: Node | null, ancestor: Node): boolean {
  for (; node; node = composedParent(node)) if (node === ancestor) return true
  return false
}

/**
 * Whether key presses reach a listener on `target` right now. Document and
 * window listeners receive every key press in their document. An element
 * receives them only while focus is inside it, including inside a shadow
 * root it contains or on content slotted into it.
 */
export function targetHasFocus(target: Target): boolean {
  return (
    isDocumentLevel(target) ||
    isInside(getDeepActiveElement(target.ownerDocument), target)
  )
}

// What blocks a key

function getRole(element: Element): string | undefined {
  return element.getAttribute('role')?.trim().split(/\s+/)[0]
}

/**
 * Checks if an element is a text field that hotkeys should not type over:
 * - text-entry `<input>` types (text, number, date, and similar) that aren't read-only
 * - `<textarea>` elements that aren't read-only, and `<select>` elements
 * - elements with `role="textbox"` or `role="searchbox"`
 * - contenteditable elements
 *
 * Checkbox, radio, range, color, file, and button-type inputs are not text
 * fields. Hotkeys skip only the keys those controls use themselves.
 */
export function isInputElement(element: EventTarget | null): boolean {
  if (!isElement(element)) return false
  switch (element.localName) {
    case 'input': {
      const input = element as HTMLInputElement
      return !INPUT_KEYS[input.type] && !input.readOnly
    }
    case 'textarea':
      return !(element as HTMLTextAreaElement).readOnly
    case 'select':
      return true
  }
  const role = getRole(element)
  return (
    role === 'textbox' ||
    role === 'searchbox' ||
    // Includes "plaintext-only" and contenteditable inherited from an ancestor
    (element as HTMLElement).isContentEditable
  )
}

/**
 * Whether the focused custom element may be a text field whose contents can't
 * be seen from outside:
 * - a host with focus inside a closed shadow root. Without a `tabindex` it
 *   can't hold focus itself, and an open root would have shown the focused
 *   element inside it.
 * - a form-associated element without a `role` attribute naming another control
 */
function isHiddenTextField(element: Element): boolean {
  if (!element.localName.includes('-')) return false
  return (element.constructor as { formAssociated?: unknown })
    .formAssociated === true
    ? !element.hasAttribute('role')
    : !element.hasAttribute('tabindex')
}

/**
 * Returns the keys a control handles itself: activation for buttons and
 * links, and navigation for ARIA widgets, following the WAI-ARIA Authoring
 * Practices keyboard patterns (https://www.w3.org/WAI/ARIA/apg/patterns/).
 * Editable text fields never get here: they block every key that types text.
 */
function getOwnedKeyMask(element: Element): number {
  const orientation = element.getAttribute('aria-orientation')
  switch (getRole(element)) {
    case 'button':
    case 'tab':
    case 'option':
    case 'treeitem':
    case 'menuitem':
    case 'menuitemcheckbox':
    case 'menuitemradio':
      return ACTIVATION
    case 'link':
      return ENTER
    case 'checkbox':
    case 'switch':
    case 'radio':
      return SPACE
    case 'menu':
    case 'menubar':
    case 'tree':
      return MENU
    case 'listbox':
      return (
        (orientation === 'horizontal' ? HORIZONTAL : VERTICAL) |
        HOME_END |
        ACTIVATION |
        TYPEAHEAD
      )
    case 'combobox':
      return VERTICAL | HOME_END | ACTIVATION | TYPEAHEAD
    case 'tablist':
      return (
        (orientation === 'vertical' ? VERTICAL : HORIZONTAL) |
        HOME_END |
        ACTIVATION
      )
    case 'toolbar':
      return (orientation === 'vertical' ? VERTICAL : HORIZONTAL) | HOME_END
    case 'grid':
    case 'treegrid':
      return NAVIGATION | ACTIVATION
    case 'radiogroup':
      return RADIO
    case 'slider':
      return NAVIGATION
    case 'spinbutton':
      return VERTICAL | HOME_END | PAGE
  }

  switch (element.localName) {
    case 'button':
    case 'summary':
      return ACTIVATION
    case 'input':
      // Only read-only text inputs aren't listed
      return ownValue(INPUT_KEYS, (element as HTMLInputElement).type) ?? CARET
    case 'textarea':
      // Only read-only textareas
      return NAVIGATION
    case 'a':
    case 'area':
      return element.hasAttribute('href') ? ENTER : 0
  }
  return 0
}

/**
 * Whether a control handles this key itself. Ctrl, Meta, and Alt combinations
 * are never owned; Enter and Space are owned only without modifiers, while
 * navigation and typeahead keys allow Shift (for example, to extend a selection).
 */
function ownsKey(
  element: Element,
  event: KeyboardEvent,
  key: string,
  produced: string,
): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false
  const mask = getOwnedKeyMask(element)
  if (!mask) return false
  const bit = ownValue(KEY_BITS, key) ?? 0
  if (key === 'Enter' || key === 'Space') {
    return !event.shiftKey && !!(mask & bit)
  }
  return !!(mask & bit) || (!!(mask & TYPEAHEAD) && /^.$/u.test(produced))
}

// The walk

interface Blocker {
  /** The elements the event passes through, starting where it began. */
  elements: Array<Element>
  /** Index of the first element that blocks the key, or -1. */
  index: number
}

/**
 * Finds the first element on the event's way out that blocks it, walking out
 * from the focused element. A key event starts there in a browser. One sent
 * by a test may start at an ancestor of the focused element or at the
 * document, and the walk from focus passes through those too. Only an event
 * that starts where focus can't be seen, such as inside a closed shadow root,
 * uses its own path.
 */
function findBlocker(
  event: KeyboardEvent,
  doc: Document,
  test: (element: Element) => boolean,
): Blocker {
  const focused = getDeepActiveElement(doc)
  let elements: Array<Element> = []
  for (let node: Node | null = focused; node; node = composedParent(node)) {
    if (isElement(node)) elements.push(node)
  }
  // The path is empty once dispatch has finished.
  const path = event.composedPath()
  if (isElement(path[0]) && !elements.includes(path[0])) {
    elements = path.filter(isElement)
  }
  const index = elements.findIndex(
    (element) =>
      test(element) ||
      // Only the focused element itself: its ancestors are often custom elements too
      (element === focused && isHiddenTextField(element)),
  )
  return { elements, index }
}

/** Whether the blocking element is inside `target`. A target never blocks itself. */
function blocks({ elements, index }: Blocker, target: Target): boolean {
  return (
    index >= 0 && (isDocumentLevel(target) || index < elements.indexOf(target))
  )
}

// Escape layers

/** What one Escape press closes. */
interface EscapeLayers {
  /** Open dialogs and popovers that the browser closes on Escape. */
  native: ReadonlyArray<Element>
  /** The innermost element around focus that closes on Escape in the WAI-ARIA patterns. */
  aria: Element | null
}

const layerCache = /* @__PURE__ */ new WeakMap<KeyboardEvent, EscapeLayers>()

/**
 * Whether the browser closes an open dialog on Escape: a modal one, unless
 * `closedby="none"`, or a non-modal one with `closedby="any"` or
 * `"closerequest"`. `closedBy` reports the resolved value, and browsers
 * without it close modal dialogs only.
 */
function closesNatively(dialog: Element): boolean {
  const closedBy = (dialog as { closedBy?: string }).closedBy
  if (closedBy) return closedBy !== 'none'
  // Browsers without `:modal` reject the selector.
  try {
    return dialog.matches(':modal')
  } catch {
    return false
  }
}

/**
 * Whether an element around focus closes on Escape in the WAI-ARIA patterns:
 * dialogs and menus, and a combobox or a popup button whose popup is open,
 * which keep focus while it is. A `<dialog>` closes only as the browser
 * decides, whatever its role.
 */
function closesOnEscape(element: Element, focused: Element | null): boolean {
  if (element.localName === 'dialog') return false
  const role = getRole(element)
  if (role === 'dialog' || role === 'alertdialog' || role === 'menu') {
    return true
  }
  if (element.getAttribute('aria-expanded') !== 'true') return false
  const popup = element.getAttribute('aria-haspopup')
  return (
    role === 'combobox' ||
    (element === focused && popup !== null && popup !== 'false')
  )
}

/**
 * Finds what Escape closes for this event, once. The manager calls this from
 * a `window` capture listener as well, so the layers are read before a
 * listener on the page closes one.
 */
export function getEscapeLayers(
  event: KeyboardEvent,
  doc: Document,
): EscapeLayers {
  let layers = layerCache.get(event)
  if (layers) return layers
  const focused = getDeepActiveElement(doc)
  // A document search doesn't reach into shadow roots, where component
  // libraries keep their dialogs and menus. So also search every open shadow
  // root around focus, which the event passes through.
  const roots = [
    doc,
    ...event.composedPath().filter((node) => (node as Node).nodeType === 11),
  ] as Array<ParentNode>
  const query = (selector: string): Array<Element> => {
    // Browsers without popovers reject the selector.
    try {
      return roots.flatMap((root) => [...root.querySelectorAll(selector)])
    } catch {
      return []
    }
  }
  const dialogs = query('dialog[open]').filter(closesNatively)
  // Focus can't leave the topmost modal dialog. So while focus is inside a
  // dialog, the ones that don't contain it are underneath, and Escape
  // doesn't close them.
  const holding = dialogs.filter((dialog) => isInside(focused, dialog))
  let aria: Element | null = null
  for (let node: Node | null = focused; node && !aria;) {
    if (isElement(node) && closesOnEscape(node, focused)) aria = node
    node = composedParent(node)
  }
  layers = {
    native: [
      ...(holding.length ? holding : dialogs),
      ...query(':popover-open').filter(
        (layer) => (layer as HTMLElement).popover !== 'manual',
      ),
    ],
    aria,
  }
  layerCache.set(event, layers)
  return layers
}

/**
 * Whether a hotkey on `target` leaves an Escape keydown to a layer. A hotkey
 * keeps Escape when its target is inside every layer. For an ARIA layer, a
 * hotkey in a named scope keeps it from an ARIA dialog too: such a hotkey
 * usually closes the dialog it belongs to. A combobox or menu inside that
 * dialog still closes first.
 */
export function yieldsEscape(
  event: KeyboardEvent,
  target: Target,
  scoped: boolean,
): boolean {
  if (event.type !== 'keydown' || event.key !== 'Escape') return false
  const { native, aria } = getEscapeLayers(event, getTargetDocument(target))
  const outside = (layer: Element) =>
    isDocumentLevel(target) || !isInside(target, layer)
  const role = aria && getRole(aria)
  const owned = scoped && (role === 'dialog' || role === 'alertdialog')
  return native.some(outside) || (!!aria && !owned && outside(aria))
}

// Every registration the event reaches asks about the same event.
const ignoreCache = /* @__PURE__ */ new WeakMap<KeyboardEvent, Blocker>()

/**
 * Returns whether a hotkey on `target` should skip an event because a control
 * inside the target handles the key itself:
 * - text fields, including ARIA text roles and custom elements that hide one (typing)
 * - buttons, links, `<summary>`, and button-like inputs (Enter and Space activation)
 * - checkbox, radio, and range inputs, and ARIA widgets such as menus,
 *   listboxes, tabs, and grids (the keys they use)
 *
 * A hotkey targeted at a control receives that control's keys.
 */
export function shouldIgnoreInputEvent(
  event: KeyboardEvent,
  target: Target,
): boolean {
  let blocker = ignoreCache.get(event)
  if (!blocker) {
    // Read an Unidentified key from its position, as the matcher does. A
    // named code such as `Enter` or `ArrowDown` is also its key name.
    const produced =
      event.key === 'Unidentified'
        ? (codeToLogicalKey(event.code) ?? event.code)
        : event.key
    const key = normalizeKeyName(produced)
    blocker = findBlocker(
      event,
      getTargetDocument(target),
      (element) =>
        isInputElement(element) || ownsKey(element, event, key, produced),
    )
    ignoreCache.set(event, blocker)
  }
  return blocks(blocker, target)
}

/**
 * Returns whether an event comes from a text field inside `target`, as
 * `isInputElement` and hidden custom text fields define them. Buttons, links,
 * and other controls don't count.
 */
export function isTypingEvent(event: KeyboardEvent, target: Target): boolean {
  return blocks(
    findBlocker(event, getTargetDocument(target), isInputElement),
    target,
  )
}
