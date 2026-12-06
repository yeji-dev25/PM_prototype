---
name: "SafeRide — Shared PM Flood-Prevention Design System"
description: "Crisp mobility teal, flood-risk red, and safe-zone green design system for a shared PM preventive flood-relocation mobile app and admin control dashboard."
---

## Overview

SafeRide (세이프라이드) is a preventive flood-relocation service for shared personal mobility (kickboards and electric bikes). The visual language is **Corporate / Modern Mobility**: clean, crisp, and map-first on mobile so riders can spot discounted PMs in flood-risk zones and navigate to safe return zones at a glance, paired with a high-clarity, data-centric control dashboard for fleet operators.

- **Audience:** Urban commuters using shared PMs on mobile web, and fleet operations managers monitoring flood-risk zones and relocation ROI on PC web.
- **Tone:** Calm, trustworthy, and action-oriented—urgency around flood-risk zones is communicated clearly in red without visual panic, while safe zones and earned discounts feel rewarding in green and teal.

## Colors

The palette pairs a crisp **Mobility Teal** primary (`#005C55`) and **Sky Blue** secondary (`#006398`) for navigation and standard fleet states with high-clarity semantic zone colors: **Flood-Risk Red** (`#DC2626`) for impending inundation zones and **Safe-Zone Green** (`#15803D`) for elevated safe return zones.

- **Never rely on color alone:** Flood risk levels and PM relocation statuses (`재배치 대기`, `이용 중`, `재배치 완료`, `이용 제한`) always pair color with explicit Korean text labels and icons.
- **Light mode first:** High-contrast light surfaces ensure outdoor legibility on mobile maps and crisp data scanning on desktop dashboards.

```yaml
colors:
  danger: "#DC2626"
  on-danger: "#FFFFFF"
  danger-container: "#FEE2E2"
  on-danger-container: "#991B1B"
  safe: "#15803D"
  on-safe: "#FFFFFF"
  safe-container: "#DCFCE7"
  on-safe-container: "#14532D"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  light:
    primary: "#005C55"
    on-primary: "#FFFFFF"
    primary-container: "#0F766E"
    on-primary-container: "#FFFFFF"
    secondary: "#006398"
    on-secondary: "#FFFFFF"
    secondary-container: "#E0F2FE"
    on-secondary-container: "#00476E"
    tertiary: "#7F4025"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFE5DB"
    on-tertiary-container: "#552007"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F7FAF8"
    on-background: "#181C1C"
    surface: "#F7FAF8"
    surface-dim: "#D7DBD9"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F4F3"
    surface-container: "#EBEFED"
    surface-container-high: "#E5E9E7"
    surface-container-highest: "#E0E3E1"
    on-surface: "#181C1C"
    surface-variant: "#D9E5E2"
    on-surface-variant: "#3E4947"
    outline: "#6E7977"
    outline-variant: "#BDC9C6"
    inverse-surface: "#2D3130"
    inverse-on-surface: "#EEF1F0"
    inverse-primary: "#80D5CB"
  dark:
    primary: "#80D5CB"
    on-primary: "#003733"
    primary-container: "#0F766E"
    on-primary-container: "#A3FAEF"
    secondary: "#93CCFF"
    on-secondary: "#003351"
    secondary-container: "#004B73"
    on-secondary-container: "#CCE5FF"
    tertiary: "#FFB598"
    on-tertiary: "#552007"
    tertiary-container: "#72361B"
    on-tertiary-container: "#FFDBCE"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#101414"
    on-background: "#E0E3E1"
    surface: "#101414"
    surface-dim: "#101414"
    surface-bright: "#363A39"
    surface-container-lowest: "#0B0F0E"
    surface-container-low: "#181C1C"
    surface-container: "#1C2020"
    surface-container-high: "#262B2A"
    surface-container-highest: "#313635"
    on-surface: "#E0E3E1"
    surface-variant: "#3E4947"
    on-surface-variant: "#BDC9C6"
    outline: "#889391"
    outline-variant: "#3E4947"
    inverse-surface: "#E0E3E1"
    inverse-on-surface: "#2D3130"
    inverse-primary: "#006A63"
```

## Typography

**Outfit** anchors display numbers, discount percentages, and English headings with geometric clarity; **Noto Sans KR** carries all Korean UI copy, map labels, and table cells with balanced legibility; **JetBrains Mono** renders PM device IDs (`SR-K204`), timestamps, and tabular financial metrics.

```yaml
typography:
  display-lg:
    fontFamily: "Outfit"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Outfit"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Noto Sans KR"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Noto Sans KR"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Noto Sans KR"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Noto Sans KR"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Noto Sans KR"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Noto Sans KR"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Noto Sans KR"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Noto Sans KR"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Noto Sans KR"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Noto Sans KR"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Mobile screens use a **full-bleed map canvas** (`390px` viewport) with floating top controls and bottom-docked action sheets (`16px` horizontal outer margin). Desktop admin screens use a **12-column fluid grid** inside a persistent left sidebar + top bar shell (`24px` page padding, `16px`–`24px` card gutters). Every spacing value follows a strict `4px` / `8px` grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Cards, tables, and dashboard panels rely on **tonal surface layering** (`surface` → `surface-container-lowest`) paired with crisp `1px` `outline-variant` borders. Floating mobile bottom sheets, map markers, and the presentation simulation control pill use soft ambient shadows to separate clearly from the underlying map.

## Shapes

Clean Mobility Pill & Soft Card language: dashboard cards and mobile bottom sheets use generous `16px` (`lg`) or `24px` (`xl`) rounded corners, while primary CTAs, status badges, discount tags, and the User/Admin switcher use `full` pill capsules.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp and immediate. Button presses and status badge transitions settle in `100ms`, while mobile bottom sheets and route overlays enter smoothly with an ease-out deceleration curve.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Clear, reassuring, and concise Korean (`안전 반납 구역으로 이동하면 40% 할인`). Avoid alarmist phrasing; emphasize preventive action and user benefit.
- **Terminology:** Use `공유 PM` or `킥보드/자전거`, `침수 위험 구역`, `안전 반납 구역`, `재배치 대기`, `이용 중`, `재배치 완료`, `이용 제한`.
- **Numbers & Currency:** All Korean Won amounts use `₩` or `원` with `tabular-nums` (`1,200원`, `40%`, `14대`). Percentages and metrics stay consistent across mobile and admin views.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
