---
version: alpha
name: First Principles
description: "Dark interface measured from sarangrao20.github.io: Inter type, dark lime accents, tonal surfaces and 2px corners."
colors:
  background: "#26231E"
  surface: "#26231E"
  on-surface: "#A3998B"
  on-background: "#A3998B"
  on-surface-strong: "#EFE6D6"
  on-surface-variant: "#B3E5BF"
  surface-container-low: "#24201C"
  surface-container: "#1D1B17"
  surface-container-high: "#2E3B22"
  surface-container-highest: "#3F4C2B"
  outline: "#342F28"
  outline-variant: "#29251F"
  primary: "#505C38"
  on-primary: "#EFE6D6"
  secondary: "#D97A4F"
  warning: "#6D4A0C"
typography:
  headline-display:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: -0.015em
  body-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.38
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
  label-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.38
  code:
    fontFamily: JetBrains Mono
    fontSize: 10px
    fontWeight: 400
    lineHeight: 1
  headline-display-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: -0.02em
rounded:
  xs: 2px
  sm: 4px
  md: 6px
  lg: 8px
  xl: 12px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
  gutter: 8px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 6px 8px
    height: 32px
  button-secondary:
    backgroundColor: "{colors.surface-container-highest}"
    textColor: "{colors.on-surface-strong}"
    rounded: "{rounded.lg}"
    padding: 4px 10px
    height: 30px
  button-outline:
    textColor: "{colors.on-surface}"
    rounded: "{rounded.xs}"
    padding: 4px 8px
    height: 24px
  button-ghost:
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 6px 8px
  input-field:
    backgroundColor: "{colors.surface-container}"
    textColor: "{colors.on-surface-strong}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 6px 12px 6px 32px
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-surface-strong}"
    typography: "{typography.label-md}"
    rounded: "{rounded.xl}"
    padding: 16px
---

# First Principles Design System

## Overview

The interface is dark, built on **Warm Charcoal (#26231E)** with **Orange (#A3998B)** text, and **Dark Lime (#505C38)** as the main accent.

Type is set in **Inter**, with **JetBrains Mono** for code. Headlines run large with tight negative tracking; body text is 13px. Depth comes from soft drop shadows. Corners are mostly 2px.

Measured from [sarangrao20.github.io](https://sarangrao20.github.io/first-principles/) on December 13, 2026 at 1440×900 and 390×844 from 258 rendered elements. Values are computed styles from the live page, not the original source files.

## Colors

The palette has 14 roles, plus gradient stops #689240A6.

- **Warm Charcoal (#26231E):** Page background, seen 4 times. Token `background`, CSS `--card`.
- **Orange (#A3998B):** Primary text and headings, seen 84 times. Token `on-surface`, CSS `--muted`.
- **Pale Orange (#EFE6D6):** Headings and emphasis, seen 17 times. Token `on-surface-strong`, CSS `--ink`.
- **Light Green (#B3E5BF):** Secondary text, seen 4 times. Token `on-surface-variant`, CSS `--green-ink`.
- **Warm Charcoal (#24201C):** Raised areas one step from the page, seen 19 times. Token `surface-container-low`, CSS `--card-2`.
- **Warm Charcoal (#1D1B17):** Cards and panels, seen 1 time. Token `surface-container`, CSS `--code-bg`.
- **Deep Lime (#2E3B22):** Hover and pressed fills, seen 1 time. Token `surface-container-high`, CSS `--green-badge-bg`.
- **Dark Lime (#3F4C2B):** Highest raised elements, seen 3 times. Token `surface-container-highest`, CSS `--green`.
- **Warm Graphite (#342F28):** Borders and dividers, seen 50 times. Token `outline`, CSS `--line`.
- **Warm Graphite (#29251F):** Secondary dividers, seen 12 times. Token `outline-variant`, CSS `--line-soft`.
- **Dark Lime (#505C38):** Primary buttons and calls to action, seen 1 time. Token `primary`, CSS `--heat-2-bg`.
- **Pale Orange (#EFE6D6):** Text and icons on primary. Token `on-primary`.
- **Orange (#D97A4F):** Accent in text, fills and borders, seen 2 times. Token `secondary`, CSS `--rust`.
- **Dark Orange (#6D4A0C):** Warnings and highlights, seen 1 time. Token `warning`, CSS `--amber-badge-line`.

## Typography

**Inter** and **JetBrains Mono** (monospace) share the interface. Fallback stack: `Inter, sans-serif`. Other loaded fonts: Material Symbols Outlined.

- **headline-display:** Inter 20px at weight 600, line height 1.4, tracking -0.015em (24px on mobile). Page title (h1).
- **body-md:** Inter 13px at weight 400, line height 1.38. Body text.
- **label-md:** Inter 14px at weight 400, line height 1.43. Buttons, navigation and labels.
- **label-sm:** Inter 13px at weight 500, line height 1.38. Small labels and badges.
- **code:** JetBrains Mono 10px at weight 400, line height 1. Code and technical values.

## Layout

Spacing is mostly on a 4px grid (74% of measured values), with some off-grid steps. Match the measured scale rather than rounding everything.

- **Scale:** xs 4px, sm 8px, md 16px, lg 24px, xl 48px.
- **Gaps:** 8px is the most common gap in flex and grid layouts.
- **Breakpoints:** 640px, 768px, 1024px, 1280px.

## Elevation & Depth

Raised elements use soft drop shadows. The most used recipes:

- `rgba(255, 240, 220, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.14) 0px 1px 0px 0px, rgba(0, 0, 0, 0.63) 0px 10px 22px -16px`
- `rgba(255, 240, 220, 0.04) 0px 1px 0px 0px inset, rgb(5, 4, 3) 1px 1.5px 0px 0px`
- `rgba(255, 240, 220, 0.04) 0px 1px 0px 0px inset, rgb(5, 4, 3) 1.5px 2.5px 0px 0px`

Hairline rings and inset highlights also appear: `rgba(255, 240, 220, 0.04) 0px 1px 0px 0px inset`.

## Shapes

Most elements use 2px corners. Measured radii, most used first:

- **xs (2px):** 232 elements.
- **sm (4px):** 84 elements.
- **md (6px):** 36 elements.
- **xl (12px):** 32 elements.
- **lg (8px):** 24 elements.

## Components

Measured from the rendered page. Token values reference the tokens above.

- **button-primary (“data_array 01. Arrays & Hashing ”):** #505C38 fill, #EFE6D6 text, 13px/600, 4px radius, padding 6px 8px, border 1px solid #3B422E, shadow `rgba(255, 240, 220, 0.04) 0px 1px 0px 0px inset`.
- **button-secondary (“Hybrid 181”):** #3F4C2B fill, #EFE6D6 text, 12px/700, 8px radius, padding 4px 10px, border 1px solid #EFE6D6, shadow `rgba(255, 240, 220, 0.04) 0px 1px 0px 0px inset, rgb(5, 4, 3) 1.5px 2.5px 0px 0px`.
- **button-outline (“Hide Stats”):** transparent fill, #A3998B text, 11px/500, 2px radius, padding 4px 8px, border 1px solid #342F28.
- **button-ghost (“apps 00. All Sections”):** transparent fill, #A3998B text, 13px/400, 4px radius, padding 6px 8px.
- **input-field (“Search problems, algorithms, pat”):** #1D1B17 fill, #EFE6D6 text, 13px/400, 4px radius, padding 6px 12px 6px 32px, border 1px solid #4F473D.
- **card:** #26231E fill, #EFE6D6 text, 14px/400, 12px radius, padding 16px, border 1px solid #4F473D, shadow `rgba(255, 240, 220, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.14) 0px 1px 0px 0px, rgba(0, 0, 0, 0.63) 0px 10px 22px -16px`.

## Do's and Don'ts

- Do use #26231E for the page and lift surfaces in small steps: #24201C, #1D1B17, #2E3B22, #3F4C2B.
- Do keep text in 3 levels: #A3998B, #EFE6D6, #B3E5BF.
- Do reserve #505C38 for primary actions and key highlights.
- Do set headlines in Inter with tight tracking (-0.015em).
- Do reuse the measured spacing steps (8px, 16px, 24px).
- Do use 2px corners on most elements; larger surfaces also use 4px, 6px and 12px.
- Don't introduce new font families beyond Inter and JetBrains Mono.
- Don't use #505C38 for large backgrounds or body text.
- Don't make interface transitions slower than 0.15s.

## Motion

Interface transitions are quick: 0.15s.

- **Easing:** `cubic-bezier(0.4, 0, 0.2, 1)`.

Generated by [Sitepeel](https://sitepeel.dev/design-md/sarangrao20.github.io/first-principles/), the free DESIGN.md generator (engine 2026.10.29+f0c146f7cdfd).
