# Prospero Game Mod Menu (PGM)

PGM is being developed as a single injectable PS5 ShellUI payload for PS5 Pro firmware 13.60.

## Current build target

- One bundled ELF: `PGM.elf`
- Native ShellUI menu runtime adapted from [StonedModder/Prospero-Menu](https://github.com/StonedModder/Prospero-Menu)
- Controller toggle patch: tap R3 + D-pad Right
- Menu navigation: D-pad Up/Down, Cross (X) to select, Circle to go back
- PGM pages: Game Cheats, XML Patches, Downloads, Repositories, Game Search, Settings, About

The menu files are embedded into the bundled runtime and seeded to the runtime's overlay storage on first start. No separate PGM overlay folder should be needed for this build path.

## Build from a phone

1. Open the [PGM development branch](https://github.com/punjabi38/Prospero-Game-Mod-Menu/tree/pgm-shellui-foundation).
2. Open the **Actions** tab.
3. Select **Build standalone PGM ELF**.
4. Tap **Run workflow** and select `pgm-shellui-foundation`.
5. When it finishes, open the run and download the `PGM-Standalone-PS5-ELF` artifact.

The workflow pins the upstream runtime and PS5 SDK, builds the required PS5 libraries, applies the PGM controller patch, embeds the menu files, and uploads the bundled ELF.

## Development status

The bundled build workflow is now defined, but it has not yet been run and its ELF has not been verified on a console. Repository browsing, downloads, game detection, cheat catalogs, and patch activation are later milestones. Downloading a patch and activating it remain separate operations.

## Licensing

The adapted ProsperoMenu runtime is GPL-3.0-or-later. Preserve its license and notices in derived distributions.
