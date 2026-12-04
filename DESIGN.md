---
name: Neostream
description: Restrained macOS Dark Vibrancy design system for a full-width client-side IPTV & XMLTV web player
colors:
  apple-blue: "#0A84FF"
  apple-blue-hover: "#2190FF"
  apple-green: "#30D158"
  apple-red: "#FF453A"
  apple-amber: "#FFD60A"
  canvas: "#101114"
  surface: "rgba(26, 28, 33, 0.78)"
  popover: "rgba(30, 32, 38, 0.92)"
  hairline: "rgba(255, 255, 255, 0.085)"
  ink: "#F4F4F5"
  ink-muted: "#A1A1AA"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Public Sans', system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Public Sans', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Public Sans', system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "'SF Mono', ui-monospace, SFMono-Regular, 'Fragment Mono', Menlo, monospace"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1.3
rounded:
  md: "8px"
  lg: "12px"
  xl: "16px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.apple-blue}"
    textColor: "#FFFFFF"
    rounded: "{rounded.md}"
    padding: "12px 20px"
  button-secondary:
    backgroundColor: "rgba(255, 255, 255, 0.065)"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  surface-panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "24px"
---

# Design System: Neostream

## Overview

**Creative North Star: "macOS Studio Vibrancy"**

Neostream follows the restraint of native macOS media apps (IINA, QuickTime, Apple TV): neutral obsidian canvas (`#101114`), whisper-quiet translucent vibrancy (`rgba(26, 28, 33, 0.78)` with `backdrop-filter: blur(24px)`), crisp `1px` `rgba(255,255,255,0.085)` hairlines, and flat Apple System Blue (`#0A84FF`) reserved strictly for primary actions and active stream states.

## Colors

- **Primary:** `#0A84FF` (flat Apple System Blue — zero glossy gradients).
- **Semantic:** `#30D158` (macOS switch / connection ready), `#FF453A` (live tally / errors), `#FFD60A` (favorites).
- **Canvas & Vibrancy:** `#101114` base, `rgba(26, 28, 33, 0.78)` primary surface, `rgba(30, 32, 38, 0.92)` popovers/modals, `rgba(20, 22, 26, 0.76)` floating video HUD.

## Layout & Shapes

- Full-width desktop layout with hairline-separated spec rows on Landing (`/`) and flush edge-to-edge sidebar + black video stage on Player (`/player`).
- `rounded-2xl` (16px) for sheets/modals, `rounded-xl` (12px) for floating HUD/popovers, `rounded-lg` (8px) for buttons/inputs/channel rows, and `rounded-full` strictly for switches and segmented controls.

## Do's and Don'ts

- **Do** keep glass borders subtle (`rgba(255, 255, 255, 0.08–0.11)`), not bright white outlines.
- **Don't** add fake macOS traffic light dots, rainbow mesh blobs, or decorative preview/bento card grids.
