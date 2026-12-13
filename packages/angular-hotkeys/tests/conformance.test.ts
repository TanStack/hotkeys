import {
  ChangeDetectionStrategy,
  Component,
  InjectionToken,
  Input,
  ViewChild,
  computed,
  inject,
  input,
  provideZonelessChangeDetection,
  signal,
  viewChild,
} from '@angular/core'
import { TestBed } from '@angular/core/testing'
import {
  entryKeys,
  runConformanceSuite,
} from '@tanstack/hotkeys-test-utils/conformance'
import { vitestRunner } from '@tanstack/hotkeys-test-utils/conformance/vitest'
import { provideHotkeys } from '../src/hotkeys-provider'
import { injectFormatForAria } from '../src/injectFormatForAria'
import { injectFormatForDisplay } from '../src/injectFormatForDisplay'
import { injectHeldKeyCodes } from '../src/injectHeldKeyCodes'
import { injectHeldKeys } from '../src/injectHeldKeys'
import { injectHotkey } from '../src/injectHotkey'
import { injectHotkeyHint } from '../src/injectHotkeyHint'
import { injectHotkeyHintMode } from '../src/injectHotkeyHintMode'
import { injectHotkeyHints } from '../src/injectHotkeyHints'
import { injectHotkeyRecorder } from '../src/injectHotkeyRecorder'
import { injectHotkeyRegistrations } from '../src/injectHotkeyRegistrations'
import { injectHotkeys } from '../src/injectHotkeys'
import { injectKeyHold } from '../src/injectKeyHold'
import { injectKeyLockState } from '../src/injectKeyLockState'
import { injectSuspendCharacterKeys } from '../src/injectSuspendCharacterKeys'
import type { ElementRef, Provider, Signal, Type } from '@angular/core'
import type { ComponentFixture } from '@angular/core/testing'
import type {
  HotkeyHintMode,
  IndividualKey,
  LockKey,
  RegisterableHotkey,
  formatForAria,
  formatForDisplay,
} from '@tanstack/hotkeys'
import type {
  ConformanceHarness,
  ConformanceHotkey,
  ConformanceProvider,
  HotkeysSpec,
} from '@tanstack/hotkeys-test-utils/conformance'
import type { AngularHotkeyRecorder } from '../src/injectHotkeyRecorder'
import type { InjectHotkeyDefinition } from '../src/injectHotkeys'

interface HotkeysHost {
  spec: Signal<HotkeysSpec>
  target: Signal<ElementRef<HTMLElement> | undefined>
}
const HOST = new InjectionToken<HotkeysHost>('conformance host')

/** Passes `target` only when the spec sets it, so other hotkeys use the document. */
function options(entry: ConformanceHotkey, host: HotkeysHost) {
  if (!entry.options || !('target' in entry.options)) return entry.options ?? {}
  return { ...entry.options, target: host.target() }
}

class HotkeyOne {
  readonly entry = input.required<ConformanceHotkey>()
  constructor() {
    const host = inject(HOST)
    // Keyed by callback, so an entry's callback never changes.
    injectHotkey(
      () => this.entry().hotkey as RegisterableHotkey,
      (event, context) => this.entry().callback(event, context),
      () => options(this.entry(), host),
    )
  }
}
Input({ isSignal: true, alias: 'entry', required: true } as never)(
  HotkeyOne.prototype,
  'entry',
)
Component({ selector: 'conformance-one', template: '' })(HotkeyOne)

class HotkeyList {
  constructor() {
    const host = inject(HOST)
    injectHotkeys(
      () =>
        host.spec().hotkeys.map((entry) => ({
          hotkey: entry.hotkey,
          callback: entry.callback,
          options: options(entry, host),
        })) as Array<InjectHotkeyDefinition>,
    )
  }
}
Component({ selector: 'conformance-list', template: '' })(HotkeyList)

/** `provideHotkeys` for a spec's provider, read through getters so it updates. */
function hotkeysProvider(
  initial: ConformanceProvider | undefined,
  provider: () => ConformanceProvider | undefined,
): Array<Provider> {
  if (!initial) return []
  return [
    provideHotkeys({
      appHotkeys: initial.appHotkeys,
      scope: () => provider()?.scope,
      enabled: () => provider()?.enabled,
      exclusive: () => provider()?.exclusive,
      hotkeyHintMode: () => provider()?.hotkeyHintMode,
      onHotkeyHintModeChange: (mode) =>
        provider()?.onHotkeyHintModeChange?.(mode),
      suspendCharacterKeys: () => provider()?.suspendCharacterKeys,
      onSuspendCharacterKeysChange: (suspended) =>
        provider()?.onSuspendCharacterKeysChange?.(suspended),
      customHotkeys: () => provider()?.customHotkeys as never,
      defaultOptions: () => ({
        platform: provider()?.platform,
        hotkey: provider()?.hotkey,
        hotkeyHint: provider()?.hotkeyHint,
        formatForDisplay: provider()?.formatForDisplay,
      }),
    }),
  ]
}

const fixtures: Array<ComponentFixture<unknown>> = []

/** Creates an OnPush component, renders it, and waits for it to settle. */
function create<T>(
  type: Type<T>,
  metadata: {
    template: string
    providers?: Array<Provider>
    imports?: Array<Type<unknown>>
  },
): ComponentFixture<T> {
  Component({
    selector: 'conformance-view',
    changeDetection: ChangeDetectionStrategy.OnPush,
    ...metadata,
  })(type)
  const fixture = TestBed.createComponent(type)
  fixtures.push(fixture as ComponentFixture<unknown>)
  // TestBed detaches earlier roots when it creates one; keep every view in
  // the document, as an app would, so focus works.
  for (const each of fixtures) {
    const root = each.nativeElement as HTMLElement
    if (!root.isConnected) document.body.append(root)
  }
  fixture.autoDetectChanges()
  TestBed.tick()
  return fixture
}

function text(fixture: ComponentFixture<unknown>, id: string) {
  const element = fixture.nativeElement as HTMLElement
  return element.querySelector(`[data-testid="${id}"]`)?.textContent ?? ''
}

function destroy(fixture: ComponentFixture<unknown>) {
  return () => {
    fixture.destroy()
    TestBed.tick()
  }
}

const tick = (change: () => unknown) => {
  change()
  TestBed.tick()
}

const harness: ConformanceHarness = {
  name: 'Angular',
  unsupported: {
    'callback-identity':
      'injectHotkey keeps its first callback; callbacks read signals instead',
    'late-app-hotkeys':
      'provideHotkeys reads appHotkeys once, when its injector is created',
  },
  act: tick,
  setup() {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    })
  },
  cleanup() {
    fixtures.length = 0
    TestBed.resetTestingModule()
  },

  mountHeldKeys(initial) {
    class HeldKeysView {
      readonly watch = signal<IndividualKey>(initial)
      readonly keys = injectHeldKeys()
      readonly codes = injectHeldKeyCodes()
      readonly held = injectKeyHold(() => this.watch())
      readonly keysText = computed(() => JSON.stringify(this.keys()))
      readonly codesText = computed(() => JSON.stringify(this.codes()))
    }
    const fixture = create(HeldKeysView, {
      template: `
        <output data-testid="keys">{{ keysText() }}</output>
        <output data-testid="codes">{{ codesText() }}</output>
        <output data-testid="held">{{ held() }}</output>
      `,
    })
    return {
      keys: () => JSON.parse(text(fixture, 'keys')),
      codes: () => JSON.parse(text(fixture, 'codes')),
      held: () => text(fixture, 'held') === 'true',
      setKey: (key) => tick(() => fixture.componentInstance.watch.set(key)),
      unmount: destroy(fixture),
    }
  },

  mountKeyLockState(initial) {
    class KeyLockStateView {
      readonly watch = signal<LockKey>(initial)
      readonly lock = injectKeyLockState(() => this.watch())
      readonly lockText = computed(() => JSON.stringify(this.lock()))
    }
    const fixture = create(KeyLockStateView, {
      template: `<output data-testid="lock">{{ lockText() }}</output>`,
    })
    return {
      value: () => JSON.parse(text(fixture, 'lock')),
      setKey: (key) => tick(() => fixture.componentInstance.watch.set(key)),
      unmount: destroy(fixture),
    }
  },

  mountRegistrations() {
    class RegistrationsView {
      readonly registrations = injectHotkeyRegistrations()
    }
    const fixture = create(RegistrationsView, {
      template: `<output data-testid="count">{{ registrations().length }}</output>`,
    })
    return {
      list: () => fixture.componentInstance.registrations(),
      rendered: () => Number(text(fixture, 'count')),
      unmount: destroy(fixture),
    }
  },

  mountHotkeys(initial) {
    class HotkeysView implements HotkeysHost {
      readonly spec = signal(initial)
      readonly target = viewChild<ElementRef<HTMLElement>>('target')
      // One component per callback, so changing an entry updates it in place.
      readonly keys = computed(() => entryKeys(this.spec().hotkeys))
      entryFor(key: string) {
        return this.spec().hotkeys[this.keys().indexOf(key)]!
      }
    }
    ViewChild('target', { isSignal: true } as never)(
      HotkeysView.prototype,
      'target',
    )
    const fixture = create(HotkeysView, {
      imports: [HotkeyOne, HotkeyList],
      providers: [
        { provide: HOST, useExisting: HotkeysView },
        ...hotkeysProvider(
          initial.provider,
          () => inject(HotkeysView).spec().provider,
        ),
      ],
      template: `
        <div tabindex="0" #target></div>
        @if (spec().form === 'list') {
          <conformance-list />
        } @else {
          @for (key of keys(); track key) {
            <conformance-one [entry]="entryFor(key)" />
          }
        }
      `,
    })
    const view = fixture.componentInstance
    return {
      update: (next) =>
        tick(() => view.spec.update((spec) => ({ ...spec, ...next }))),
      element: () => view.target()!.nativeElement,
      unmount: destroy(fixture),
    }
  },

  mountRecorder({ options: recorderOptions, provider }) {
    class RecorderView {
      readonly recorder: AngularHotkeyRecorder = injectHotkeyRecorder(
        recorderOptions as never,
      )
    }
    const fixture = create(RecorderView, {
      template: '',
      providers: hotkeysProvider(provider, () => provider),
    })
    const recorder = fixture.componentInstance.recorder
    return {
      state: () => ({
        isRecording: recorder.isRecording(),
        steps: recorder.steps(),
        recordedHotkey: recorder.recordedHotkey(),
      }),
      start: () => tick(() => recorder.startRecording()),
      stop: () => tick(() => recorder.stopRecording()),
      cancel: () => tick(() => recorder.cancelRecording()),
      commit: () => tick(() => recorder.commitRecording()),
      unmount: destroy(fixture),
    }
  },

  mountHint(initial) {
    const provider = signal(initial.provider)
    class HintView {
      readonly hotkey = signal(initial.hotkey)
      readonly hint = injectHotkeyHint(() => this.hotkey(), initial.options)
      readonly hints = injectHotkeyHints(initial.options)
      readonly hintsText = computed(() =>
        JSON.stringify(this.hints().map((item) => item.hotkey)),
      )
      readonly mode = injectHotkeyHintMode()
      readonly suspended = injectSuspendCharacterKeys()
    }
    const fixture = create(HintView, {
      providers: hotkeysProvider(initial.provider, provider),
      template: `
        <output data-testid="hint">{{ hint() }}</output>
        <output data-testid="hints">{{ hintsText() }}</output>
        <output data-testid="mode">{{ mode() }}</output>
        <output data-testid="suspended">{{ suspended() }}</output>
      `,
    })
    const view = fixture.componentInstance
    return {
      value: () => text(fixture, 'hint') === 'true',
      hints: () => JSON.parse(text(fixture, 'hints')),
      mode: () => text(fixture, 'mode') as HotkeyHintMode,
      setMode: (mode) => tick(() => view.mode.set(mode)),
      suspended: () => text(fixture, 'suspended') === 'true',
      setSuspended: (next) => tick(() => view.suspended.set(next)),
      setHotkey: (hotkey) => tick(() => view.hotkey.set(hotkey)),
      setProvider: (next) => tick(() => provider.set(next)),
      unmount: destroy(fixture),
    }
  },

  mountFormat({ platform, formatForDisplay: displayDefaults }) {
    class FormatView {
      readonly format: typeof formatForDisplay = injectFormatForDisplay()
      readonly formatAria: typeof formatForAria = injectFormatForAria()
    }
    const provider =
      platform || displayDefaults
        ? { platform, formatForDisplay: displayDefaults }
        : undefined
    const fixture = create(FormatView, {
      template: '',
      providers: hotkeysProvider(provider, () => provider),
    })
    return {
      format: (hotkey, formatOptions) =>
        fixture.componentInstance.format(hotkey, formatOptions),
      formatAria: (hotkey, options) =>
        fixture.componentInstance.formatAria(hotkey, options),
      unmount: destroy(fixture),
    }
  },
}

runConformanceSuite(vitestRunner(), harness)
