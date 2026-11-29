# @dm-hero/staging

## 0.1.1

### Patch Changes

- d5c74be: PDF handouts at the game table can be up to 8 MB (before: 2 MB). Entity names with special characters are shown as text in link badges instead of being read as HTML. A full game storage now says so instead of "too large". When the player server can't be reached, the log now says which server and why. Opening the app with a campaign that no longer exists no longer throws an error on the server.
- 9955f0d: Sharper maps at the game table: shared maps now reach players with up to 4096 px width (before: 3072 px, detailed maps often only 1600 px), so zooming in stays readable. The player server takes files up to 8 MB.
- 9955f0d: Keep the connection to the game table alive: an idle game no longer shows "disconnected" every 50 seconds, for the DM and for players.
- 3e442b5: Update Nuxt to 4.7 (faster page start and hydration), Vuetify to 4.3, Vue to 3.5.46 and Nuxt i18n to 10.7.

## 0.1.0

### Minor Changes

- 008a570: First release of the DM Hero game table at table.dm-hero.com: players join with code and PIN, see everything the DM shares end-to-end encrypted, the shown map with fog of war, and pings. Abandoned games are cleaned up automatically.
- d429990: Handouts: give documents (text or PDF) to all or chosen players, end-to-end encrypted per device. The game table page has a new "Shared" tab with everything that went out, each with "take back".
- 5d3bca7: Private messages between the DM and each player, end-to-end encrypted. Unread messages show up in the game table chip and on a new "Messages" tab.
- 0874e12: Players see today's in-game weather (active climate zone, else the general one) with a calm background animation.

### Patch Changes

- d429990: Joined players see the name of the campaign (end-to-end encrypted like everything else).
- 9d7514e: Cookie notice on the game table and a direct link to its privacy section.
