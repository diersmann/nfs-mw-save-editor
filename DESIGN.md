---
name: NFS Classics Save Editor
description: A neutral charcoal workspace. White marks the main action, amber marks what you changed.
colors:
  paper: "#141416"
  sheet: "#1C1C1F"
  band: "#232327"
  ink: "#F4F4F2"
  ink-2: "#CFCFCB"
  mute: "#A3A39F"
  rule: "#2C2C30"
  rule-2: "#46464C"
  bar: "#141416"
  bar-2: "#2C2C30"
  bar-mute: "#A3A39F"
  delta: "#F0B44C"
  delta-wash: "#3A2D14"
  delta-hi: "#F7C876"
  ok: "#74C997"
  ok-wash: "#1C3226"
---

# NFS Classics Save Editor

## Home and game pages
The home page lists the supported games as ruled rows and accepts a save from any of them. Each game has its own page with its save location, guide and demo. Only the Most Wanted page shows the car.

On that page, the interactive race coupe sits beside the title, file picker and save location. Below 960px it moves above them. Further down, a short guide in ruled sections covers what can be changed, how to do it and common questions; keep it below the file picker. The car is a supplied model, prepared by `scripts/car.py` without design changes.

## Editor
Tabs and career figures come from the game's module; the shell, Changes tab and export are shared. Content sits directly on the page background. No cards, gradients or nested panels; group with space, headings and hairline rules. Keep Export reachable in the sticky header. Below 1280px, navigation gets its own row. Career figures are one plain row under the header.

Use Archivo for everything, with tabular numerals for figures. JetBrains Mono is only for bytes, offsets and hashes. Labels are sentence case. Use icons only where they carry meaning a label does not.

## Color
White fill is the primary action. Amber means "you changed this" and nothing else. Green is reserved for a valid checksum. Selection is a lighter neutral.

## Review and recovery
Show game values first and keep offsets, checksums and bytes inside Technical details. Count logical edits separately from changed bytes. Preserve the active file when a replacement fails validation and explain how to recover. Warn before discarding unexported work.

## Interaction
Controls have 9px corners. Buttons and the drop area carry a faint light that follows a fine pointer; it is off for touch and reduced motion. Focus rings and selection never depend on it.
