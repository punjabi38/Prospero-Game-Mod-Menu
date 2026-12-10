# Prospero Game Mod Menu (PGM)

PGM is being developed as a standalone, injectable PS5 ShellUI overlay payload.

- Target: PS5 Pro / firmware 13.60
- Delivery: one bundled ELF through PS5 Payload Manager
- Toggle: tap R3 + D-pad Right
- Navigation: D-pad Up/Down, X to select, Circle to go back

Planned sections: Game Cheats, XML Patches, Downloads, Repositories, Game Search, Settings, and About. Downloads and patch activation are separate operations.

> Development status: architecture migration is in progress. The current main-branch payload is notification-only and is not yet a working overlay. See [implementation notes](docs/IMPLEMENTATION.md).

The implementation is based on the native ShellUI overlay approach in [StonedModder/Prospero-Menu](https://github.com/StonedModder/Prospero-Menu). Its GPL-3.0-or-later license and notices must be preserved when adapting its code.
