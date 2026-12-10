# PGM ShellUI implementation notes

## Goal
Build Prospero Game Mod Menu (PGM) as a single injectable PS5 ShellUI overlay payload. Use the native ShellUI overlay architecture from StonedModder/Prospero-Menu instead of treating a notification payload as a menu.

## Target and interaction
- Primary target: PS5 Pro, firmware 13.60.
- Delivery: one bundled ELF injected through PS5 Payload Manager.
- Toggle: tap R3 + D-pad Right.
- While visible: D-pad Up/Down navigates, X selects, Circle goes back.
- While hidden: normal game input must pass through.
- Implement a debounced edge/tap detector; do not repeatedly toggle while a chord remains held.

## Planned sections
1. Game Cheats
2. XML Patches
3. Downloads
4. Repositories
5. Game Search
6. Settings
7. About

Downloads and activation are separate operations. Never label a patch active until a supported activation backend confirms it.

## Milestones
1. Migrate the notification-only build to the upstream ShellUI runtime and produce a reproducible GitHub Actions build.
2. Adapt controller input to the PGM tap shortcut; verify input is consumed only while the overlay is open.
3. Implement the PGM visual theme and menu navigation.
4. Add repository browsing and downloads with source attribution.
5. Add format-aware cheat/patch discovery and activation backends. Report unsupported formats honestly.

## Build architecture
The upstream project is a multi-component runtime, not a single C file. Its documented build uses Node.js 24+, Zig 0.14.1, PS5 Payload SDK 0.43, and static libraries including curl, wolfSSL, PSL, zstd, zlib, and SQLite. The bundled runtime ELF is the intended single-payload starting point. ShadowMount and kstuff are external console components; they are not bundled or assumed present.

## Repository status at branch creation
The original src/Main.c only sends an initialization notification. The original workflow compiles the PS5 SDK hello-world sample with that source. This branch is intended to hold the architecture migration; main remains unchanged.

## Upstream references
- https://github.com/StonedModder/Prospero-Menu
- https://github.com/StonedModder/Prospero-Menu/blob/main/BUILDING.md
- https://github.com/itsPLK/ps5-payload-manager

The upstream runtime is GPL-3.0-or-later. Preserve its license and notices in adapted distributions.
