# @dm-hero/app

## 1.7.0

### Minor Changes

- 380dafe: Maps can be sorted into folders, like NPCs and items: create folders on the maps page, move maps in and out, and open a folder to see its maps. Folders travel with the campaign export and import.
- 628f811: Add the Scenario page: prepare a campaign as a tree of arcs, chapters, scenes and notes, linked to sessions, encounters and maps, with MCP tools to build it. Also fixes the full-text index breaking after entity edits.

### Patch Changes

- 123e56a: The "show archived" switch now applies everywhere: the global search no longer always shows archived factions and lore, and the selection lists for linking entities (in the edit dialogs, the quick link menu, groups, locations and the `{{...}}` links in the editor) hide archived entries while the switch is off.
- a6dea74: Faster lists and smoother navigation: cards and avatars load a small preview of their image instead of the full upload (an 8 MB portrait now loads as 6 KB), and pages change with a short fade.
- ae7d302: Fix image generation with Google Gemini: Imagen was shut down, images now come from the Gemini image model
- 5d5792d: Long lists open fast: NPC, item, faction, lore and player cards are built when they come near the screen instead of all at once. With 113 NPCs the page change went from about 2 seconds of blocked browser to about 0.15 seconds.
- 628f811: Filter unsafe HTML in all markdown previews: scripts, event handlers and `javascript:` links from imported adventures or AI agents no longer run. Raw HTML in existing notes loses its `style`, `class` and `align` attributes; plain markdown, entity badges, images and tables are unchanged.
- d5c74be: PDF handouts at the game table can be up to 8 MB (before: 2 MB). Entity names with special characters are shown as text in link badges instead of being read as HTML. A full game storage now says so instead of "too large". When the player server can't be reached, the log now says which server and why. Opening the app with a campaign that no longer exists no longer throws an error on the server.
- 30778e8: Sessions no longer lose unsaved input: cancelling the session dialog or leaving the page (for example through a link in the notes) with changes now asks whether to keep editing, discard, or save and close.
- 9955f0d: Sharper maps at the game table: shared maps now reach players with up to 4096 px width (before: 3072 px, detailed maps often only 1600 px), so zooming in stays readable. The player server takes files up to 8 MB.
- 3e442b5: Update Nuxt to 4.7 (faster page start and hydration), Vuetify to 4.3, Vue to 3.5.46 and Nuxt i18n to 10.7.
- 91422be: What's new in 1.7: a welcome dialog with the new features, "New" badges on Scenario and Maps in the navigation, and a hint for map folders.

## 1.6.0

### Minor Changes

- 1a88d4e: Show a map to your players with fog of war: reveal and cover with a brush, live on every player's device. Everyone can ping a spot on the map, and the DM can flash short notes.
- 47a14af: Game table: invite your players to the new player app (table.dm-hero.com) with a game code, personal PINs and a QR code, see who is online, and share NPCs, locations, items, lore and factions with them - live, with images, aliases and reveal moments. Everything is end-to-end encrypted: the player server only ever sees ciphertext, and new player devices need the DM's approval.
- e71b23a: Release 1.6 "Nocturne": new codename in the header, a "what's new" dialog, "New" badges for the game table and a clear pointer to the player app (table.dm-hero.com).
- 9922c7d: New theme "Nocturne (Moonlit Night)": midnight blue with moonlight silver, and a living night sky on the dashboard - crescent moon, aurora, twinkling stars and shooting stars.
- cc5d3a4: Arrange the sidebar: drag entries into your own order and add dividers ("Arrange navigation" at the bottom of the sidebar). Saved in DM Hero's database.
- d429990: Handouts: give documents (text or PDF) to all or chosen players, end-to-end encrypted per device. The game table page has a new "Shared" tab with everything that went out, each with "take back".
- 5d3bca7: Private messages between the DM and each player, end-to-end encrypted. Unread messages show up in the game table chip and on a new "Messages" tab.
- 0874e12: Players see today's in-game weather (active climate zone, else the general one) with a calm background animation.

### Patch Changes

- 0874e12: Headings no longer have an oversized gap above them.
- 87fc309: The "Show to players" button keeps its width when switching, so the map no longer jumps.
- d429990: Joined players see the name of the campaign (end-to-end encrypted like everything else).
- 123d376: An expired game can be reconnected without losing anything: players, PINs and everything shared stay, players join again with the new code.
- e12b46d: Type fixes across counts, calendar, import and map endpoints, plus a CI that runs lint, typecheck and unit tests on every pull request.

## 1.5.5

### Patch Changes

- 8711645: Search results on all entity list pages now respect the "show archived" toggle, and folder counts no longer include hidden archived entities.
- 77cc286: Fix random Docker crashes (`RemoveEnvironmentCleanupHook` assertion) by pinning the image to Node 24.18.0 until Node fixes its 24.19+ regression.
- ec24826: NPC search by location name now reliably finds all NPCs at that location (current location and links in both directions), and the chaos graph of a location shows entities that have it as their current location.
- 03380bb: Update dependencies (Nuxt 4.5.2, Vuetify 4.2.3, Vue 3.5.43, Electron 41.10.7 and more).

## 1.5.4

### Patch Changes

- 25ae730: Reword the 1.5 announcement: the AI integration is "improved optional AI support", not "AI does the whole job".

## 1.5.3

### Patch Changes

- 1fc1ce2: Pin the macOS release builds to the macOS 15 runner – code signing fails on the macOS 26 image.

## 1.5.2

### Patch Changes

- c53df2c: Raise the Node heap limit for `nuxt build` so the release build no longer runs out of memory on the macOS runner.

## 1.5.1

### Patch Changes

- dda9b90: Without an active campaign the sidebar now only offers "Choose a campaign" – campaign-bound entries are disabled instead of doing nothing. Release 1.5 "Bardic Inspiration" announcement dialog.

## 1.5.0

### Minor Changes

- a3613b6: MCP: an AI can now build a whole campaign from a module – images and documents for entities, sessions with summaries, groups, maps with markers and areas, encounters, reading entities back, archive/delete with preview, and a `what_can_i_do` overview. Bulk import resolves `{{ref:npc:1}}` cross-links in descriptions and warns about entities that already exist.
- f2c04ba: Add Italian, French and Spanish translations. The list of supported languages now lives in `types/locale.ts`; missing German keys were added and broken plural strings in the Chinese locale were fixed.
- b873740: Music player: play your own music library during the session. Pick a folder (native dialog in the desktop app), sub-folders become collapsible lists and can be starred as scenes. Two-channel crossfade, folder/track/all loop modes, shuffle, keyboard shortcuts, and a floating mini player that keeps playing while you navigate – draggable, with a queue popup, compact and minimized modes.
- dede6ec: Session music: attach playlist links (YouTube, Spotify, Tabletop Audio, …) to a session. They show as chips on the session card and open in the system browser, so the music keeps playing while you use DM Hero. In the desktop app all external links now open in the system browser instead of the app window.
- 4cad16e: New theme "Music (Sunset Beat)": retro sunset orange and magenta over deep stage blue, with music notes floating across the dashboard.
- 935c7c5: Add Simplified Chinese (zh-CN) localization.

### Patch Changes

- 6878a9e: Bug fixes reported via Discord:

  - Duplicate German location type labels ("Ebene", "Friedhof") in the type dropdown
  - Dashboard calendar widget always showed "sunny" instead of the active climate zone's weather
  - Weather generation now only generates for the selected climate zone (or global) instead of overwriting all zones
  - Clicking a linked entity in the calendar led to a 404 page
  - New stat template fields got duplicate default names and overwrote each other

- dca479f: Custom group colour: the hex field no longer closes on click (Electron). Replaced the popover with an inline hex input plus native colour picker.

## 1.4.2

### Patch Changes

- 7683ecf: fix: UI polish across entity views + 1.4 "What's new" dialog

  - calendar day columns are now equal width regardless of events/sessions
  - entity card action buttons wrap on narrow screens so the delete button is never clipped
  - players list grid aligned with the other entity pages (same column breakpoints)
  - folder cards match the entity-card width; folder name is smaller and stays single-line
  - item view now shows notes, consistent with the NPC view
  - added the 1.4 "What's new" announcement dialog (was still stuck on 1.3)

## 1.4.1

### Patch Changes

- 1a2c0a7: fix: the MCP server is now actually bundled in released builds and reachable at a stable path (#332). The release CI didn't build `@dm-hero/mcp` before packaging, so the shipped app showed "Connect your AI: not built". CI now builds the MCP before electron-builder on all platforms. Additionally, the bundled `mcp.mjs` is copied to userData on startup and that stable path is handed to the dialog — so on AppImage the registered `claude mcp add …` command no longer points at the per-launch `/tmp/.mount_*` directory and survives restarts.

## 1.4.0

### Minor Changes

- 3482ae9: feat: AI bulk-import via MCP (#321) — connect an external AI assistant (Claude, Cursor …) to DM Hero through a small stdio MCP server and let it fill a campaign for you. A self-describing contract endpoint tells the AI exactly what's possible (entity types, relation keys, per-type metadata, available races/classes/item types), so it can build valid payloads without the source. The AI can: list/create campaigns; search existing entities to get their ids; create NPCs/Locations/Items/Factions/Lore with tags, folders and relations; link new content to entities that already exist ("existing:<id>"); and edit existing entities (merge metadata, replace tags, move folder). Every write is strictly validated server-side and previewable as a dry-run before commit. The dashboard gains a "Connect your AI" dialog with copy-paste setup for common assistants, and the app shows a snackbar + refreshes its lists automatically after an AI import or edit (only for AI changes, never manual ones).
- 9a4fa7a: feat: climate zones for weather generation — per-campaign zones with temperature + weather-distribution profiles per season, a per-zone weather generator (zone A sunny while zone B rains on the same day), a zone view-switcher in the calendar, and zones drawn as circles on maps (lockable per circle, weather shown in the hover tooltip). Export/import carries zones, profiles, per-zone weather and map circles — fully backwards compatible (older exports import unchanged). Migration runner hardened against the dev double-init race.
- c0b3579: feat: emily teal "Deep Lagoon" theme (community tribute) with layered radial-gradient page background, coral-accented destructive actions, and a procedural distant-lightning easter egg on the dashboard (every 4–15 s, fresh bolt + branch each strike, screen-blend flash stays behind cards). Reduced-motion + animations toggle respected.
- b13ed45: feat: folders for NPCs, items, factions and lore — flat phase-1 UI on a nesting-ready schema, move menu, folder-open view with drag-pool, easter-egg hover animations (toggle in Settings), backwards-compatible export/import with silent `Name (1)` rename on collision
- 791a7c7: feat: tags for all entities with `#tag` search, color picker, batched store, and export/import preservation
- d28a327: feat: per-theme dashboard ambience (#322) — every theme now has its own fitting background animation on the dashboard. Seven themes use a parameterised particle field with distinct modes (rising embers/bubbles, falling dust, drifting motes, twinkling sparkles, fireflies, diagonal streaks), each in the theme's palette; the "emily" theme keeps its bespoke lightning (now a livelier cadence). All ambience sits behind the cards, is purely decorative, and is gated on the existing "Spielereien" setting + prefers-reduced-motion.
- 09bc84c: feat: upgrade to vuetify 4 with 7 themes, persistent theme switcher and reusable feature-tooltip bubble

### Patch Changes

- dcbccb3: fix: persist uploaded files in docker — `docker-compose.yml` and the dockerfile now use `/app/uploads`, which is where the server actually writes. previously uploads landed in a directory that was not the docker volume mount and were lost on container restart.
- 71d5356: fix: merge-import no longer wipes the target campaign's calendar when the import file carries an "empty" calendar (a default config row but zero months). Both the conflict check and the import step now share one guard (`hasImportableCalendar`), so a calendar is only deleted/replaced when the import actually has months. (#297)
- db60a50: fix: NPC search no longer drops the typed term when it fuzzily matches a race/class (#313). A 5-character query like "Baldu" fuzzily matched the class "barde" (Levenshtein 2) and replaced the search, so the NPC "Balduwan" was never found. Race/class/type expansion now ADDS its variants alongside the literal term prefix instead of replacing it, so name prefix matches always survive.
- ca00b6e: fix: show npc names and use correct id in the npc view relations tab (map api fields `related_npc_name` / `related_npc_id` instead of the non-existent `name` / `id`)
- f8f6041: feat: show a per-release codename in the header — each minor release gets its own name in its own font (1.4 = "The Summoning", Pirata One). Fonts are bundled locally (offline-safe).

## 1.3.4

### Patch Changes

- 6d8b5c0: chore: upgrade archiver to 8 (esm-only release, switched to named `ZipArchive` export)
- 40efe42: fix: drop pnpm version pin from ci workflows so it no longer conflicts with the packageManager field
- 1685eb2: chore: update dependencies across the monorepo, upgrade electron from 39 to 41, pin node 24 and pnpm 10.34

## 1.3.3

### Patch Changes

- 8997822: Linux: replace broken "Restart now" with "Show in folder" after auto-update download, since AppImage can't self-replace
- de575dc: chore: run unit tests against an isolated in-memory database instead of the dev DB

## 1.3.2

### Patch Changes

- b00ce9f: Linux AppImage wrapper for no-sandbox + v1.3 announcement dialog

## 1.3.1

### Patch Changes

- 4c203f1: Fix broken main.js and remove app.setName

## 1.3.0

### Minor Changes

- 232e28b: v1.3.0 release with archive, multi-class, Linux fixes

## 1.3.1

### Patch Changes

- 9995e4e: Fix broken userData path from app.setName

## 1.3.0

### Minor Changes

- 6c7df89: Add archive/unarchive functionality for all entity types
- 2d2f35b: Support multi-class and multi-type for NPCs with i18n search
- d1531ba: Show nested locations in chaos graph and improve relation labels
- 7609bd1: Add notes/info text field to NPC details tab
- ec0f25c: Add textarea field type to stat blocks

### Patch Changes

- d3d4449: Auto-backup database before update download
- 72f2e65: Preserve archived_at in export/import and add app version check
- dd37de4: Fix image not updating in dialog and card after upload
- 3cb595c: Fix Linux and Mac artifact names for auto-update downloads
- 09d751e: Fix Linux sandbox crash and improve icon handling
- f862c29: Fix hardcoded German relation type 'befindet sich in' → 'currentlyAt'
- 1863f94: Fix incorrect relation types between lore and players
- 52d53bf: Show linked NPCs and players in NPC preview dialog
- 0e239d2: Add ship icon for location type 'ship'

## 1.2.0

### Minor Changes

- af11147: Add encounter tracker with full combat flow: initiative, turn tracking, HP management, effects system, dice roller, and 49 unit tests (#247)
- 09293e9: Add multi-provider AI support: OpenAI + Google Gemini with model selection, shared abstraction, and no-text image rules (#249)
- a9668e7: Add stat block template system for NPCs and Players

  - Stat template CRUD with presets (D&D 5e, Pathfinder 2e, DSA 5, Splittermond)
  - Entity stats (assign, edit, change, remove) with all field types
  - Character sheet PDF upload/view/download
  - Export/Import support for stat templates and entity stats
  - Reference data editor with usage tracking and imported badge
  - Character sheets excluded from document counts

### Patch Changes

- cf641cb: Season name and background image are now required fields in calendar settings with validation
- 01d3ed4: Fix text formatting (newlines) being lost in view/preview dialogs
- 56e66ba: Minimize Linux Electron menu bar to match macOS (Edit + Help only)
- 32e9d4f: Add v1.2 welcome dialog announcement and fix missing hasStats in NpcCounts

## 1.1.3

### Patch Changes

- 0beeba9: Add macOS builds to release workflow (arm64 + x64, signed and notarized)

## 1.1.2

### Patch Changes

- 75c6090: fix: add missing 'knows' relation type to NPC_RELATION_TYPES
  fix: add missing 'letter' lore type
  fix: campaign import - calendar conflict detection, group deletion cascade

## 1.1.1

### Patch Changes

- 25250f1: Fix context menu and group functionality:
  - Fix: "Add to Group" in context menu now works correctly
  - Fix: "Create New Group" in context menu creates group and adds entity
  - Fix: Only one context menu can be open at a time
  - Fix: Group entity selection preserved when switching tabs
  - Fix: GroupCard can now be pinned
  - Fix: Player birthday saved to calendar on first save

## 1.1.0

### Minor Changes

- 2d78fdd: ### Features

  - Clickable count badges on entity cards - click to jump directly to the related tab (#214)
  - Character birthday with in-game calendar integration (#213)
  - Quick linking and quick create in dialogs (#208)
  - Item grouping for better organization (#205)

  ### Fixes

  - Fixed map marker placement - markers already inside location area are no longer moved
  - Improved session in-game date picker UX with checkbox pattern (#215)
  - Fixed state loss in entity details when adding relations (#212)
  - Optimized SQLite requests with parallel execution (#209)
  - Fixed Shadar-Kai translation (#206)
  - Fixed update checker download button (#202)
  - Improved calendar weather validation with reset option (#201)
  - Fixed chaos graph view/edit buttons (#198)

  ### Dependencies

  - Upgraded Nuxt to 4.3.0

## 1.0.2

### Patch Changes

- - Fix calendar weather generation validation - button now disabled with tooltip when calendar not configured
  - Add calendar reset functionality with linked data warnings
  - Add weather overwrite confirmation dialog
  - Fix electron-builder artifact naming for auto-updater

## 1.0.1

### Patch Changes

- 5454732: fix: improve image generation safety filter handling

All notable changes to this project will be documented in this file.

## 1.0.0

The first stable release of DM Hero - a personal D&D campaign management tool for Dungeon Masters.

### Core Features

- **Entity Management**: NPCs, Locations, Items, Factions, Lore, Players, Sessions
- **Fuzzy Search**: FTS5 + Levenshtein across all fields including linked entities
- **Bidirectional Relations**: NPCs know Lore, Lore shows NPCs
- **Entity Linking**: `{{npc:123}}` in Markdown for clickable badges with preview
- **Rich Markdown Editor**: Full formatting with entity links and syntax highlighting

### Campaign Tools

- **In-Game Calendar**: Configurable months, seasons, weather per day
- **Interactive Maps**: Upload world maps, place markers, link to entities
- **Chaos Graph**: Force-directed visualization of entity relationships
- **Session Management**: Track sessions with dates, notes, audio recordings

### AI Integration

- **DALL-E Image Generation**: AI portraits for entities and session covers
- **GPT Name Generation**: Context-aware name suggestions

### Platform Support

- **Desktop**: Windows (EXE/Installer) and Linux (AppImage) via Electron
- **Web/Docker**: Self-hosted deployment with SQLite database
- **Auto-Updates**: Built-in update checker with download notifications

### User Experience

- **Dark & Light Themes**: Fantasy-themed color schemes
- **i18n**: German and English language support
- **Local-First**: All data stored locally in SQLite
- **Export/Import**: Full campaign backup and sharing
