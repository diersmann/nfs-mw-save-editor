# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Regular PC players of classic *Need for Speed* games, currently *Most Wanted (2005)* and *Underground 2*, are the primary users. They want a quick change to their career: more cash, a different or extra car, a lower bounty or fewer impound strikes, Junkman parts, or skipping a Blacklist rival. They do not think in bytes or offsets. They open the editor in a desktop or laptop browser, next to the save folder, and they mostly fear one thing: a save the game refuses to load.

Speedrunners and modders also use it. The byte-level view serves them and lets anyone double-check a change. It is not the main path, and design decisions favour the regular player.

## Product Purpose
The editor loads a PC career save in the browser and detects which game it belongs to. The player edits that game's values in plain game terms and reviews what changed. The editor then exports a save with the checksums recalculated so it loads in-game. Success means the player makes the change they came for in a minute or two, and the exported save loads without a "corrupted save" error.

## Positioning
- Edits are lossless. Every change is written onto a copy of the original bytes, and every byte the editor does not understand is kept exactly as it was.
- Every change is visible before export, down to the byte, with its before and after values.
- Checksums are recalculated on export, and a save that already has a broken checksum can be repaired.
- Everything runs in the browser. There is no backend and no upload.

## Operating Context
- A desktop browser, used alongside the game's save folder. Players are advised to back up their save before replacing it.
- The flow is to open a save (or the demo save), edit it on one page, check the changes, export, and replace the file in the save folder.
- Each game has its own page with its save location and guide. The home page lists the games and opens a save from any of them.
- Terms come from the game being edited: alias, bounty, heat, impound strikes, Junkman parts, markers, Blacklist and rivals in Most Wanted; driver name, career stage, performance levels and unique parts in Underground 2.

## Capabilities and Constraints
- Supported: PC versions only. Files that match no supported game are rejected.

Most Wanted (v1.3 / Black Edition, 63,596 bytes)
- Profile: alias (the game allows 7 characters; the save folder and file must match the alias), cash, and checksum status with repair.
- Garage: per-car bounty, heat 1–5, impound strikes, escapes and busts; performance part tiers and Junkman flags; career and My Cars flags; swapping a car's model and adding cars (model IDs come from EA VLT Jenkins `hash32`).
- Markers: a 59-slot backroom inventory of Junkman performance parts, visual parts, and police/bonus markers.
- Blacklist: the current target from #15 to #1, and the race wins and milestones for each of the 15 rivals.

Underground 2 (54,966 bytes)
- Profile: driver name (7 characters; folder and file must match), cash, and career stage 0–6. Changing the stage does not complete earlier races.
- Garage: five career slots, with stock, street, pro or extreme parts and a unique part in each of nine categories. Pro and extreme match saves written by the game. Stored totals for street are partly estimates.
- Not supported yet: adding or swapping cars, visual parts, sponsors and magazine covers.

Every game
- Changes: the edited values, a byte-level diff, and the checksums that will be written on export. Every edit can be undone.
- A demo save is built in for each game.
- Stack: React 19, TypeScript, Vite, Tailwind v4, and vitest for the core parser and serializer.

## Brand Commitments
- Name: **NFS Classics Save Editor** (`SITE_NAME` in `src/site.ts`).
- It is a free, unofficial fan tool, not affiliated with or endorsed by EA. It must never present itself as an official EA or Need for Speed product or use their branding.
- The voice is plain and factual and uses the game's own terms. It does not dwell on technical details the player didn't ask about.

## Evidence on Hand
- A demo save generator and tests for each game (`src/games/*`).
- Two real Underground 2 saves from MIT-licensed projects, used as test fixtures. Edited Underground 2 saves have not yet been confirmed in the game.
- Car signatures that were checked against real PC v1.3 saves (`src/games/most-wanted/vltHash.ts`).
- There are no user testimonials, usage numbers or compatibility reports, and none may be invented.

## Product Principles
1. The player's job comes first. Show game values in game terms, and keep bytes and hashes available without making them the subject.
2. Never break a save. Edits are lossless, every change can be seen and reverted, and the checksums are always valid on export.
3. Every change is visible. Each edited value shows what it was before.
4. Show only what is needed. A regular player shouldn't have to read through explanations to make one edit.
5. Private by default. Nothing leaves the browser, and no accounts or tracking are needed.
