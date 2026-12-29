---
name: NFS Classics Save Editor
description: Blue and white, after the M3 GTR's livery. The career runs down the left, the save sits on the right, and red marks what you changed.
colors:
  blue: "#1f2f86"
  blue-deep: "#131c55"
  blue-lift: "#3145ad"
  blue-mid: "#8f9bd6"
  blue-mid-hover: "#a5afe0"
  blue-pale: "#d5dcfb"
  blue-tint: "#eef1fb"
  beaten: "#a9b4e6"
  ground: "#e3e7eb"
  sheet: "#ffffff"
  key: "#d5dbe2"
  key-hover: "#c1cad6"
  track: "#c3cad3"
  line: "#b4bcc7"
  ink: "#0f1533"
  dim: "#4a526f"
  disabled: "#8b93a3"
  change: "#c02914"
  change-wash: "#fbdcd6"
  change-on-blue: "#ffb3a3"
  stripe: "#d7dce2"
  shadow: "#00000040"
typography:
  display: { fontFamily: "Big Shoulders", fontWeight: 900 }
  heading: { fontFamily: "Big Shoulders", fontWeight: 800, fontSize: "29px" }
  body: { fontFamily: "Archivo", fontSize: "16px" }
  data: { fontFamily: "JetBrains Mono", fontSize: "13px" }
rounded:
  key: "3px"
  sheet: "4px"
---

# NFS Classics Save Editor

## Opening screens
Every page shares one layout: a full-width blue band with a very large title, two slashes from the M3 GTR's livery, and a white card with the file picker and save location. Under the title, the home page lists the games in large type, the Most Wanted page has the interactive M3 GTR, and the Underground 2 page says what you can change. Below 1000px it stacks. Only Most Wanted shows the car. A short guide in ruled sections follows; keep it below the file picker. The car is a supplied model, prepared by `scripts/car.py` without design changes. `src/assets/car.webp` is a transparent still of it, shown until the 3D view is ready.

## Editor
Everything is on one page, with no tabs. The top bar, messages, cash, side panel, list of changes and footer are shared. Each game brings its own wall, sections and panels.

- **The wall.** All fifteen rivals, #1 at the top. The current one is white with a huge numeral; beaten ones are darker. Each shows race wins and milestones as have/need. Pressing a name makes them the next rival. It stays in view on wide screens and moves below the save under 1000px.
- **The wall in Underground 2.** The seven career stages instead, the end of the career at the top. The current one is the same white card. A note at the bottom says what moving does not change.
- **The headline (Most Wanted).** One sentence says what is still missing for the current rival: bounty first, then race wins, then milestones. The figures and their controls sit under it.
- **The rest of the save.** Cash next to the backroom, or next to unique parts in Underground 2. Then the cars.
- **The side panel.** Details open in a sheet from the right: a car, the backroom, all rivals, the list of changes. It is a native modal dialog. Escape, Done or a click outside closes it. Never open a second one on top.

Cars are shown by name, make small and model large. Do not add photos of them.

## Shortcuts
Common jobs get one button next to the figure they change, like Add a Junkman set or Max every car. A button that would do nothing, or would not fit, is disabled. Everything can be undone one step at a time, so shortcuts never ask for confirmation.

## Color
Blue is the page's identity, the primary action and the selected value. Paler blue fills the levels below it. Near-black is for Export and fitted Junkman or unique parts. Red means "you changed this", or that something is wrong, and nothing else.

## Type
Big Shoulders for names, headings and large figures. Archivo for everything you read or operate, with tabular numerals. JetBrains Mono only for bytes, offsets and hashes. Labels are sentence case.

## Review and recovery
A changed value shows what it was, next to it. Show game values first and keep offsets, checksums and bytes inside Technical details. Count logical edits separately from changed bytes. Preserve the active file when a replacement fails validation and explain how to recover. Warn before discarding unexported work. When part of a save can't be read safely, say so and leave it alone.

## Interaction
Corners are 3 to 4px. The side panel has the only shadow. Motion is limited to the panel sliding in, meters filling and short color changes, all off for reduced motion.
