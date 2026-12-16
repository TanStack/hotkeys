import { createTheme } from '@tanstack/devtools-ui'
import * as goober from 'goober'
import { createMemo } from 'solid-js'
import { tokens } from './tokens'
import type { HotkeysDevtoolsTheme } from '../types'

const stylesFactory = (theme: HotkeysDevtoolsTheme) => {
  const { colors, font, size, alpha, border } = tokens
  const { fontFamily, size: fontSize } = font
  const css = goober.css
  const t = (light: string, dark: string) => (theme === 'light' ? light : dark)

  return {
    /** Full-height flex child so MainPanel gets a bounded height from the portal */
    shellRoot: css`
      display: flex;
      flex-direction: column;
      min-height: 0;
      height: 100%;
      flex: 1;
      overflow: hidden;
    `,
    /** Overrides devtools-ui MainPanel (overflow-y: auto) so inner columns scroll independently */
    mainPanelShell: css`
      display: flex;
      flex-direction: column;
      flex: 1 1 0%;
      min-height: 0;
      height: auto;
      overflow: hidden !important;
    `,
    mainContainer: css`
      display: flex;
      flex-direction: column;
      flex: 1 1 0%;
      min-height: 0;
      overflow: hidden;
      padding: ${size[2]};
      padding-top: 0;
      margin-top: -8px;
    `,
    heldKeysBar: css`
      background: ${t(colors.gray[100], colors.darkGray[800])};
      border-radius: ${border.radius.lg};
      border: 1px solid ${t(colors.gray[200], colors.darkGray[700])};
      display: flex;
      align-items: center;
      /* The held keys, locks, and layout chip wrap to new rows when narrow. */
      flex-wrap: wrap;
      row-gap: ${size[2]};
      gap: ${size[3]};
      padding: ${size[3]} ${size[3]};
      flex-shrink: 0;
      min-height: 72px;
      margin-bottom: ${size[2]};
    `,
    heldKeysBarHeader: css`
      font-size: ${fontSize.sm};
      font-weight: ${font.weight.bold};
      color: ${t(colors.gray[600], colors.gray[400])};
      text-transform: uppercase;
      letter-spacing: 0.05em;
      flex-shrink: 0;
    `,
    heldKeysBarList: css`
      display: flex;
      align-items: center;
      gap: ${size[1.5]};
      flex-wrap: wrap;
      flex: 1 1 120px;
      min-width: 0;
    `,
    panelsContainer: css`
      display: flex;
      flex: 1 1 0%;
      min-height: 0;
      overflow: hidden;
      align-items: stretch;
    `,
    dragHandle: css`
      width: 8px;
      background: ${t(colors.gray[300], colors.darkGray[600])};
      cursor: col-resize;
      position: relative;
      transition: all 0.2s ease;
      user-select: none;
      pointer-events: all;
      margin: 0 ${size[1]};
      border-radius: 2px;

      &:hover {
        background: ${t(colors.blue[600], colors.blue[500])};
        margin: 0 ${size[1]};
      }

      &.dragging {
        background: ${t(colors.blue[700], colors.blue[600])};
        margin: 0 ${size[1]};
      }

      &::after {
        content: '';
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 2px;
        height: 20px;
        background: ${t(colors.gray[400], colors.darkGray[400])};
        border-radius: 1px;
        pointer-events: none;
      }

      &:hover::after,
      &.dragging::after {
        background: ${t(colors.blue[500], colors.blue[300])};
      }
    `,
    keyCap: css`
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-width: 36px;
      padding: ${size[1]} ${size[2]};
      font-family: ${fontFamily.mono};
      font-size: ${fontSize.sm};
      font-weight: ${font.weight.bold};
      color: ${t(colors.gray[800], colors.gray[100])};
      background: ${t(colors.white, colors.darkGray[600])};
      border: 1px solid ${t(colors.gray[300], colors.darkGray[400])};
      border-bottom-width: 2px;
      border-radius: ${border.radius.sm};
      box-shadow: ${tokens.shadow.xs()};
      text-transform: capitalize;
      white-space: nowrap;
      line-height: 1.2;
    `,
    keyCapCode: css`
      font-size: ${fontSize['2xs']};
      font-weight: ${font.weight.normal};
      color: ${t(colors.gray[500], colors.gray[400])};
      text-transform: none;
      line-height: 1;
      margin-top: 2px;
    `,
    lockGroup: css`
      display: flex;
      align-items: center;
      gap: ${size[1.5]};
      flex-shrink: 0;
      flex-wrap: wrap;
    `,
    lockChip: css`
      display: inline-flex;
      align-items: baseline;
      gap: ${size[1]};
      padding: ${size[0.5]} ${size[2]};
      border: 1px solid ${t(colors.gray[300], colors.darkGray[600])};
      border-radius: ${border.radius.full};
      background: ${t(colors.white, colors.darkGray[700])};
      color: ${t(colors.gray[600], colors.gray[400])};
      font-size: ${fontSize.xs};
      white-space: nowrap;
    `,
    lockChipValue: css`
      font-weight: ${font.weight.bold};
    `,
    lockChipOn: css`
      border-color: ${t(colors.blue[600], colors.blue[500])};
      background: ${t(colors.blue[600], colors.blue[500])};
      color: ${colors.white};
    `,
    lockChipUnknown: css`
      border-style: dashed;
    `,
    lockChipUnavailable: css`
      opacity: 0.55;
    `,
    layoutChip: css`
      /* !important: host page button styles outrank one class */
      display: inline-flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 2px;
      flex-shrink: 0;
      margin: 0 !important;
      padding: ${size[1]} ${size[2]} !important;
      border: 1px solid ${t(colors.gray[300], colors.darkGray[600])} !important;
      border-radius: ${border.radius.md} !important;
      background: ${t(colors.white, colors.darkGray[700])} !important;
      color: ${t(colors.gray[800], colors.gray[100])} !important;
      font-family: inherit;
      font-size: ${fontSize.xs} !important;
      cursor: pointer;

      &:hover {
        border-color: ${t(colors.blue[600], colors.blue[500])} !important;
      }
    `,
    layoutChipSelected: css`
      border-color: ${t(colors.blue[600], colors.blue[500])} !important;
      background: ${t(colors.blue[100], colors.blue[900] + alpha[20])} !important;
    `,
    layoutChipLabel: css`
      font-size: ${fontSize['2xs']};
      font-weight: ${font.weight.bold};
      color: ${t(colors.gray[600], colors.gray[400])};
      text-transform: uppercase;
      letter-spacing: 0.05em;
    `,
    layoutRows: css`
      display: flex;
      flex-direction: column;
      gap: ${size[1]};
      overflow-x: auto;
    `,
    layoutRow: css`
      display: flex;
      gap: ${size[1]};
    `,
    layoutKeyChanged: css`
      border-color: ${t(colors.blue[600], colors.blue[500])};
      background: ${t(colors.blue[100], colors.blue[900] + alpha[20])};
    `,
    layoutNote: css`
      font-size: ${fontSize.xs};
      color: ${t(colors.gray[600], colors.gray[400])};
      line-height: 1.5;
      margin-top: ${size[1]};
    `,
    noKeysHeld: css`
      font-size: ${fontSize.sm};
      color: ${t(colors.gray[400], colors.gray[600])};
      font-style: italic;
      text-align: center;
      padding: ${size[1]};
    `,
    leftPanel: css`
      background: ${t(colors.gray[100], colors.darkGray[800])};
      border-radius: ${border.radius.lg};
      border: 1px solid ${t(colors.gray[200], colors.darkGray[700])};
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      min-height: 0;
      min-width: 0;
    `,
    leftPanelScroll: css`
      flex: 1;
      min-height: 0;
      overflow-x: hidden;
      overflow-y: auto;
    `,
    rightPanel: css`
      background: ${t(colors.gray[100], colors.darkGray[800])};
      border-radius: ${border.radius.lg};
      border: 1px solid ${t(colors.gray[200], colors.darkGray[700])};
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      min-width: 0;
      overflow: hidden;
    `,
    searchContainer: css`
      position: relative;
      padding: ${size[2]};
      padding-bottom: 0;
      flex-shrink: 0;
    `,
    searchInput: css`
      /* !important: host page input and button styles outrank one class */
      margin: 0 !important;
      width: 100%;
      padding: ${size[1.5]} ${size[2]} !important;
      padding-right: ${size[7]} !important;
      font-size: ${fontSize.xs};
      font-family: ${fontFamily.sans};
      color: ${t(colors.gray[900], colors.gray[100])} !important;
      background: ${t(colors.gray[200], colors.darkGray[700])} !important;
      border: 1px solid ${t(colors.gray[300], colors.darkGray[600])} !important;
      border-radius: ${border.radius.md} !important;
      outline: none;
      box-sizing: border-box;

      &::placeholder {
        color: ${t(colors.gray[500], colors.gray[500])} !important;
      }

      &:focus {
        border-color: ${t(colors.blue[500], colors.blue[400])} !important;
        box-shadow: 0 0 0 1px
          ${t(colors.blue[500] + alpha[30], colors.blue[400] + alpha[30])};
      }
    `,
    searchClear: css`
      /* !important: host page input and button styles outrank one class */
      margin: 0 !important;
      position: absolute;
      right: ${size[3]};
      top: 50%;
      transform: translateY(-50%);
      background: none !important;
      border: none !important;
      color: ${t(colors.gray[500], colors.gray[400])} !important;
      font-size: ${fontSize.md};
      cursor: pointer;
      padding: ${size[1]} !important;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;

      &:hover {
        color: ${t(colors.gray[700], colors.gray[200])} !important;
      }
    `,
    panelHeader: css`
      font-size: ${fontSize.md};
      font-weight: ${font.weight.bold};
      color: ${t(colors.blue[700], colors.blue[400])};
      padding: ${size[2]};
      border-bottom: 1px solid ${t(colors.gray[200], colors.darkGray[700])};
      background: ${t(colors.gray[100], colors.darkGray[800])};
      flex-shrink: 0;
    `,
    hotkeyList: css`
      padding: ${size[1]};
    `,
    scopeGroup: css`
      margin-bottom: ${size[2]};
    `,
    scopeGroupDimmed: css`
      & [data-row-label] {
        opacity: 0.55;
      }
    `,
    scopeHeader: css`
      display: flex;
      align-items: center;
      gap: ${size[1.5]};
      padding: ${size[1]} ${size[1]} ${size[1.5]};
      position: sticky;
      top: 0;
      z-index: 3;
      background: ${t(colors.gray[100], colors.darkGray[800])};
    `,
    scopeName: css`
      font-family: ${fontFamily.mono};
      font-size: ${fontSize.sm};
      font-weight: ${font.weight.bold};
      color: ${t(colors.gray[800], colors.gray[200])};
    `,
    scopeNameSuffix: css`
      font-family: ${fontFamily.sans};
      font-weight: ${font.weight.normal};
      color: ${t(colors.gray[500], colors.gray[400])};
    `,
    scopeCount: css`
      font-size: ${fontSize.xs};
      color: ${t(colors.gray[500], colors.gray[400])};
      margin-right: auto;
    `,
    hotkeyRow: css`
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: ${size[2]};
      margin-bottom: ${size[1]};
      background: ${t(colors.gray[200], colors.darkGray[700])};
      border-radius: ${border.radius.md};
      cursor: pointer;
      transition: all 0.2s ease;
      border: 1px solid transparent;
      position: relative;

      &:hover {
        background: ${t(colors.gray[300], colors.darkGray[600])};
        border-color: ${t(colors.gray[400], colors.darkGray[500])};
        /* Lift the row so its tooltips render above the rows after it. */
        z-index: 2;
      }
    `,
    /* Dim the label rather than the row: opacity on the row would trap and
       fade its tooltips. */
    hotkeyRowInactive: css`
      & > [data-row-label] {
        opacity: 0.65;
      }
      border-style: dashed;
      border-color: ${t(colors.gray[400], colors.darkGray[500])};
    `,
    /** A registration that can't fire: suspended or disabled. */
    hotkeyRowDimmed: css`
      & > [data-row-label] {
        opacity: 0.55;
      }
    `,
    hotkeyRowSelected: css`
      background: ${t(colors.blue[100], colors.blue[900] + alpha[20])};
      border-color: ${t(colors.blue[600], colors.blue[500])};
      box-shadow: 0 0 0 1px
        ${t(colors.blue[600] + alpha[30], colors.blue[500] + alpha[30])};
    `,
    hotkeyRowTriggered: css`
      animation: hotkey-pulse 0.6s ease-out;

      @keyframes hotkey-pulse {
        0% {
          border-color: ${t(colors.blue[500], colors.blue[400])};
          box-shadow: 0 0 0 2px
            ${t(colors.blue[500] + alpha[40], colors.blue[400] + alpha[40])};
        }
        100% {
          border-color: transparent;
          box-shadow: 0 0 0 0px
            ${t(colors.blue[500] + '00', colors.blue[400] + '00')};
        }
      }
    `,
    hotkeyLabel: css`
      font-size: ${fontSize.xs};
      color: ${t(colors.gray[900], colors.gray[100])};
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      display: flex;
      align-items: center;
      gap: ${size[1.5]};
      min-width: 0;
    `,
    hotkeyLabelKeys: css`
      font-family: ${fontFamily.mono};
      flex-shrink: 0;
    `,
    hotkeyLabelName: css`
      font-family: ${fontFamily.sans};
      color: ${t(colors.gray[500], colors.gray[400])};
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      min-width: 0;
    `,
    sequenceStepMatched: css`
      font-weight: ${font.weight.bold};
      color: ${t(colors.blue[700], colors.blue[300])};
    `,
    hotkeyBadges: css`
      display: flex;
      gap: ${size[1]};
      margin-left: ${size[1]};
      flex-shrink: 0;
      overflow: visible;
    `,
    badge: css`
      font-size: ${fontSize['2xs']};
      padding: ${size[0.5]} ${size[1]};
      border-radius: ${border.radius.sm};
      text-transform: uppercase;
      letter-spacing: 0.05em;
      white-space: nowrap;
    `,
    badgeEnabled: css`
      color: ${t(colors.green[700], colors.green[400])};
      background: ${t(colors.green[100], colors.green[900] + alpha[30])};
    `,
    badgeCustom: css`
      color: ${t(colors.blue[700], colors.blue[400])};
      background: ${t(colors.blue[100], colors.blue[900] + alpha[30])};
    `,
    badgePlatform: css`
      color: ${t(colors.gray[700], colors.gray[300])};
      background: ${t(colors.gray[200], colors.darkGray[500])};
    `,
    badgeAlternate: css`
      color: ${t(colors.gray[700], colors.gray[300])};
      background: ${t(colors.gray[200], colors.darkGray[500])};
    `,
    badgeDisabled: css`
      color: ${t(colors.red[700], colors.red[400])};
      background: ${t(colors.red[100], colors.red[900] + alpha[30])};
    `,
    badgeKeydown: css`
      color: ${t(colors.purple[700], colors.purple[400])};
      background: ${t(colors.purple[100], colors.purple[900] + alpha[30])};
    `,
    badgeKeyup: css`
      color: ${t(colors.teal[700], colors.teal[400])};
      background: ${t(colors.teal[100], colors.teal[900] + alpha[30])};
    `,
    badgeTarget: css`
      color: ${t(colors.gray[700], colors.gray[300])};
      background: ${t(colors.gray[200], colors.darkGray[600])};
    `,
    badgeConflict: css`
      color: ${t(colors.yellow[700], colors.yellow[400])};
      background: ${t(colors.yellow[100], colors.yellow[900] + alpha[30])};
    `,
    badgeError: css`
      color: ${t(colors.red[700], colors.red[400])};
      background: ${t(colors.red[100], colors.red[900] + alpha[30])};
    `,
    badgeAllow: css`
      color: ${t(colors.gray[600], colors.gray[400])};
      background: ${t(colors.gray[200], colors.darkGray[600])};
    `,
    badgeExclusive: css`
      color: ${t(colors.purple[700], colors.purple[400])};
      background: ${t(colors.purple[100], colors.purple[900] + alpha[30])};
    `,
    badgeSuspended: css`
      color: ${t(colors.yellow[700], colors.yellow[400])};
      background: ${t(colors.yellow[100], colors.yellow[900] + alpha[30])};
    `,
    badgeInfo: css`
      color: ${t(colors.blue[700], colors.blue[400])};
      background: ${t(colors.blue[100], colors.blue[900] + alpha[30])};
    `,
    stateDetails: css`
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: ${size[2]};
    `,
    stateHeader: css`
      margin-bottom: ${size[2]};
      padding-bottom: ${size[2]};
      border-bottom: 1px solid ${t(colors.gray[200], colors.darkGray[700])};
    `,
    stateTitle: css`
      font-size: ${fontSize.md};
      font-weight: ${font.weight.bold};
      color: ${t(colors.blue[700], colors.blue[400])};
      margin-bottom: ${size[1]};
    `,
    detailsGrid: css`
      display: grid;
      grid-template-columns: 1fr;
      gap: ${size[2]};
      align-items: start;
    `,
    detailSection: css`
      background: ${t(colors.white, colors.darkGray[700])};
      border: 1px solid ${t(colors.gray[300], colors.darkGray[600])};
      border-radius: ${border.radius.md};
      padding: ${size[2]};
    `,
    detailSectionHeader: css`
      font-size: ${fontSize.sm};
      font-weight: ${font.weight.bold};
      color: ${t(colors.gray[800], colors.gray[200])};
      margin-bottom: ${size[1]};
      text-transform: uppercase;
      letter-spacing: 0.04em;
    `,
    infoGrid: css`
      display: grid;
      grid-template-columns: auto 1fr;
      gap: ${size[1]};
      row-gap: ${size[1]};
      align-items: center;
    `,
    infoLabel: css`
      color: ${t(colors.gray[600], colors.gray[400])};
      font-size: ${fontSize.xs};
      text-transform: uppercase;
      letter-spacing: 0.05em;
    `,
    infoValueMono: css`
      font-family: ${fontFamily.mono};
      font-size: ${fontSize.xs};
      color: ${t(colors.gray[900], colors.gray[100])};
      word-break: break-all;
    `,
    actionsRow: css`
      display: flex;
      flex-wrap: wrap;
      gap: ${size[2]};
    `,
    actionButton: css`
      /* !important: host page input and button styles outrank one class */
      margin: 0 !important;
      display: inline-flex;
      align-items: center;
      gap: ${size[1]};
      padding: ${size[1]} ${size[2]} !important;
      border-radius: ${border.radius.md} !important;
      border: 1px solid ${t(colors.gray[300], colors.darkGray[500])} !important;
      background: ${t(colors.gray[200], colors.darkGray[600])} !important;
      color: ${t(colors.gray[900], colors.gray[100])} !important;
      font-size: ${fontSize.xs};
      cursor: pointer;
      user-select: none;
      transition:
        background 0.15s,
        border-color 0.15s;
      &:hover {
        background: ${t(colors.gray[300], colors.darkGray[500])} !important;
        border-color: ${t(colors.gray[400], colors.darkGray[400])} !important;
      }
      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        &:hover {
          background: ${t(colors.gray[200], colors.darkGray[600])} !important;
          border-color: ${t(colors.gray[300], colors.darkGray[500])} !important;
        }
      }
    `,
    actionDotGreen: css`
      width: 6px;
      height: 6px;
      border-radius: 9999px;
      background: ${colors.green[400]};
    `,
    noSelection: css`
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      color: ${t(colors.gray[500], colors.gray[500])};
      font-style: italic;
      text-align: center;
      padding: ${size[4]};
    `,
    keyBreakdown: css`
      display: flex;
      flex-wrap: wrap;
      gap: ${size[1]};
      align-items: center;
    `,
    keyBreakdownPlus: css`
      color: ${t(colors.gray[500], colors.gray[400])};
      font-size: ${fontSize.sm};
    `,
    keyBreakdownSubHeader: css`
      font-size: ${fontSize.xs};
      font-weight: ${font.weight.bold};
      color: ${t(colors.gray[500], colors.gray[400])};
      margin-top: ${size[3]};
      margin-bottom: ${size[1]};
    `,
    keyBreakdownSplitRow: css`
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
      gap: ${size[3]};
    `,
    keyBreakdownSplitLeft: css`
      flex: 0 0 auto;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: ${size[1]};
    `,
    keyBreakdownSplitArrow: css`
      flex-shrink: 0;
      color: ${t(colors.gray[500], colors.gray[400])};
      font-size: ${fontSize.sm};
      font-family: ${fontFamily.mono};
      user-select: none;
    `,
    keyBreakdownSplitRight: css`
      flex: 1 1 200px;
      min-width: min(220px, 100%);
    `,
    platformBreakdown: css`
      display: flex;
      flex-direction: column;
      gap: ${size[1]};
    `,
    platformBreakdownRow: css`
      display: grid;
      grid-template-columns: 72px 1fr;
      gap: ${size[2]};
      align-items: center;
      font-size: ${fontSize.xs};
    `,
    platformBreakdownRowCurrent: css`
      font-weight: ${font.weight.bold};
    `,
    platformBreakdownLabel: css`
      color: ${t(colors.gray[500], colors.gray[400])};
      flex-shrink: 0;
    `,
    platformBreakdownPretty: css`
      color: ${t(colors.gray[900], colors.gray[100])};
      word-break: break-word;
      min-width: 0;
    `,
    sequenceChordDetail: css`
      margin-top: ${size[3]};
      padding-top: ${size[2]};
      border-top: 1px solid ${t(colors.gray[200], colors.darkGray[600])};
    `,
    keyCapLarge: css`
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 36px;
      padding: ${size[1]} ${size[2]};
      font-family: ${fontFamily.mono};
      font-size: ${fontSize.sm};
      font-weight: ${font.weight.bold};
      color: ${t(colors.gray[800], colors.gray[100])};
      background: ${t(colors.white, colors.darkGray[600])};
      border: 1px solid ${t(colors.gray[300], colors.darkGray[400])};
      border-bottom-width: 3px;
      border-radius: ${border.radius.md};
      box-shadow: ${tokens.shadow.sm()};
      text-transform: capitalize;
      white-space: nowrap;
    `,
    keyCapLargeInProgress: css`
      border-color: ${t(colors.blue[500], colors.blue[400])};
      color: ${t(colors.blue[900], colors.blue[200])};
      background: ${t(colors.blue[50], colors.darkGray[500])};
    `,
    conflictList: css`
      display: flex;
      flex-direction: column;
      gap: ${size[1]};
    `,
    conflictItem: css`
      font-family: ${fontFamily.mono};
      font-size: ${fontSize.xs};
      color: ${t(colors.yellow[700], colors.yellow[400])};
      padding: ${size[1]} ${size[2]};
      background: ${t(colors.yellow[50], colors.yellow[900] + alpha[20])};
      border-radius: ${border.radius.sm};
      border: 1px solid ${t(colors.yellow[200], colors.yellow[800] + alpha[30])};
    `,
    conflictItemAllow: css`
      font-family: ${fontFamily.mono};
      font-size: ${fontSize.xs};
      color: ${t(colors.gray[600], colors.gray[400])};
      padding: ${size[1]} ${size[2]};
      background: ${t(colors.gray[100], colors.darkGray[700])};
      border-radius: ${border.radius.sm};
      border: 1px solid ${t(colors.gray[300], colors.darkGray[600])};
    `,
    conflictItemError: css`
      font-family: ${fontFamily.mono};
      font-size: ${fontSize.xs};
      color: ${t(colors.red[700], colors.red[400])};
      padding: ${size[1]} ${size[2]};
      background: ${t(colors.red[50], colors.red[900] + alpha[20])};
      border-radius: ${border.radius.sm};
      border: 1px solid ${t(colors.red[200], colors.red[900] + alpha[30])};
    `,
    conflictItemScope: css`
      font-family: ${fontFamily.mono};
      font-size: ${fontSize.xs};
      color: ${t(colors.blue[700], colors.blue[400])};
      padding: ${size[1]} ${size[2]};
      background: ${t(colors.blue[50], colors.blue[900] + alpha[20])};
      border-radius: ${border.radius.sm};
      border: 1px solid ${t(colors.blue[200], colors.blue[800] + alpha[30])};
    `,
    /** A warning above the list, such as character keys being suspended. */
    listNotice: css`
      margin: ${size[1]} ${size[1]} 0;
      font-size: ${fontSize.xs};
      line-height: 1.5;
      color: ${t(colors.yellow[700], colors.yellow[400])};
      padding: ${size[1]} ${size[2]};
      background: ${t(colors.yellow[50], colors.yellow[900] + alpha[20])};
      border-radius: ${border.radius.sm};
      border: 1px solid ${t(colors.yellow[200], colors.yellow[800] + alpha[30])};
    `,
    appConflictList: css`
      display: flex;
      flex-direction: column;
      gap: ${size[1]};
      padding: ${size[1]};
    `,
    /** An app hotkey name that selects it. */
    linkButton: css`
      /* !important: host page button styles outrank one class */
      all: unset !important;
      cursor: pointer !important;
      font-weight: ${font.weight.bold} !important;
      text-decoration: underline !important;
      text-underline-offset: 2px !important;
      &:focus-visible {
        outline: 1px solid currentColor !important;
      }
    `,
    statusNote: css`
      margin-top: ${size[1]};
      font-size: ${fontSize.xs};
      line-height: 1.5;
      color: ${t(colors.yellow[700], colors.yellow[400])};
    `,
    issueItem: css`
      font-size: ${fontSize.xs};
      color: ${t(colors.yellow[700], colors.yellow[400])};
      padding: ${size[1]} ${size[2]};
      background: ${t(colors.yellow[50], colors.yellow[900] + alpha[20])};
      border-radius: ${border.radius.sm};
      border: 1px solid ${t(colors.yellow[200], colors.yellow[800] + alpha[30])};
    `,
    optionRow: css`
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: ${size[1]} 0;
      font-size: ${fontSize.xs};
      border-bottom: 1px solid ${t(colors.gray[200], colors.darkGray[600])};
      &:last-child {
        border-bottom: none;
      }
    `,
    optionLabel: css`
      color: ${t(colors.gray[600], colors.gray[400])};
    `,
    optionValue: css`
      font-family: ${fontFamily.mono};
      color: ${t(colors.gray[900], colors.gray[100])};
    `,
    optionValueTrue: css`
      font-family: ${fontFamily.mono};
      color: ${t(colors.green[600], colors.green[400])};
    `,
    optionValueFalse: css`
      font-family: ${fontFamily.mono};
      color: ${t(colors.red[600], colors.red[400])};
    `,
    tooltip: css`
      position: relative;
      &:hover > [data-tooltip] {
        display: block;
        opacity: 1;
        visibility: visible;
      }
    `,
    /* Badges sit at the right edge of rows, so tooltips grow leftward. Hidden
       tooltips use display: none so they cannot widen scroll containers. */
    tooltipText: css`
      display: none;
      position: absolute;
      top: 100%;
      right: 0;
      padding: ${size[1]} ${size[1.5]};
      background: ${t(colors.gray[800], colors.darkGray[500])};
      color: ${t(colors.white, colors.gray[100])};
      font-size: ${fontSize['2xs']};
      border-radius: ${border.radius.sm};
      white-space: nowrap;
      pointer-events: none;
      opacity: 0;
      visibility: hidden;
      transition:
        opacity 0.15s,
        visibility 0.15s;
      z-index: ${tokens.zIndices.tooltip};
      margin-top: ${size[1]};
    `,
    rowTooltipText: css`
      display: none;
      position: absolute;
      bottom: 100%;
      left: ${size[2]};
      padding: ${size[1]} ${size[1.5]};
      background: ${t(colors.gray[800], colors.darkGray[500])};
      color: ${t(colors.white, colors.gray[100])};
      font-size: ${fontSize['2xs']};
      font-family: ${fontFamily.sans};
      border-radius: ${border.radius.sm};
      white-space: nowrap;
      pointer-events: none;
      opacity: 0;
      visibility: hidden;
      transition:
        opacity 0.15s,
        visibility 0.15s;
      z-index: ${tokens.zIndices.tooltip};
      margin-bottom: ${size[1]};
      max-width: 300px;
      overflow: hidden;
      text-overflow: ellipsis;
    `,
    triggerCount: css`
      font-family: ${fontFamily.mono};
      font-size: ${fontSize['2xs']};
      color: ${t(colors.gray[500], colors.gray[400])};
      margin-left: ${size[1]};
      flex-shrink: 0;
    `,
  }
}

export function useStyles() {
  const { theme } = createTheme()
  return createMemo(() => stylesFactory(theme()))
}
