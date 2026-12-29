# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Regular PC players of *Need for Speed: Most Wanted (2005)* are the primary users. They want a quick change to their career: more cash, a different or extra car, a lower bounty or fewer impound strikes, Junkman parts, or skipping a Blacklist rival. They do not think in bytes or offsets. They open the editor in a desktop or laptop browser, next to the save folder (`Documents\NFS Most Wanted\<alias>\<alias>`), and they mostly fear one thing: a save the game refuses to load.

Speedrunners and modders also use it. The byte-level view serves them and lets anyone double-check a change. It is not the main path, and design decisions favour the regular player.

## Product Purpose
The editor loads a PC career save (v1.3 / Black Edition, 63,596 bytes) in the browser. The player edits profile, garage, marker and Blacklist values in plain game terms and reviews what changed. The editor then exports a save with the checksum recalculated so it loads in-game. Success means the player makes the change they came for in a minute or two, and the exported save loads without a "corrupted save" error.

## Positioning
- Edits are lossless. Every change is written onto a copy of the original bytes, and every byte the editor does not understand is kept exactly as it was.
- Every change is visible before export, down to the byte, with its before and after values.
- The MD5 checksum is recalculated on export, and a save that already has a broken checksum can be repaired.
- Everything runs in the browser. There is no backend and no upload.

## Operating Context
- A desktop browser, used alongside the game's save folder. Players are advised to back up their save before replacing it.
- The flow is to open a save (or the demo save), edit it on one page, check the changes, export, and replace the file in the save folder.
- Terms come from the game: alias, cash, bounty, heat, impound strikes, Junkman parts, markers, Blacklist and rivals.

## Capabilities and Constraints
- Supported: the PC version only, v1.3 / Black Edition save layout. Files of any other size are rejected.
- Profile: alias (the game allows 7 characters; the save folder and file must match the alias), cash, and checksum status with repair.
- Garage: per-car bounty, heat 1–5, impound strikes, escapes and busts; performance part tiers and Junkman flags; career and My Cars flags; swapping a car's model and adding cars (model IDs come from EA VLT Jenkins `hash32`).
- Markers: a 59-slot backroom inventory of Junkman performance parts, visual parts, and police/bonus markers.
- Blacklist: the current target from #15 to #1, and the race wins and milestones for each of the 15 rivals.
- Changes: a byte-level diff of the edits and a preview of the MD5 that will be written on export.
- A structurally valid demo save is built in (`src/core/demoSave.ts`, opened with `?demo=1`) so anyone can try everything.
- Stack: React 19, TypeScript, Vite, Tailwind v4, and vitest for the core parser and serializer.

## Brand Commitments
- Name: **MW Save Editor**.
- It is a free, unofficial fan tool, not affiliated with or endorsed by EA. It must never present itself as an official EA or Need for Speed product or use their branding.
- The voice is plain and factual and uses the game's own terms. It does not dwell on technical details the player didn't ask about.

## Evidence on Hand
- The demo save generator (`src/core/demoSave.ts`).
- Core tests (`src/core/__tests__`).
- Car signatures that were checked against real PC v1.3 saves (`src/core/vltHash.ts`).
- There are no user testimonials, usage numbers or compatibility reports, and none may be invented.

## Product Principles
1. The player's job comes first. Show game values in game terms, and keep bytes and hashes available without making them the subject.
2. Never break a save. Edits are lossless, every change can be seen and reverted, and the checksum is always valid on export.
3. Every change is visible. Each edited value shows what it was before.
4. Show only what is needed. A regular player shouldn't have to read through explanations to make one edit.
5. Private by default. Nothing leaves the browser, and no accounts or tracking are needed.
