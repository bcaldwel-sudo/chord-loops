# Chord loops

A piano practice app: loop a chord progression with a backing band, see the best scale and target notes for each chord, play along on the on-screen keyboard, and record yourself. It works offline once added to an iPad's Home Screen.

- `theory.js`: chords, scales and progressions
- `songs.js`: makes whole songs, with verses, choruses, a bridge and a solo
- `sound.js`: drums, bass and piano sounds
- `app.js`: the screen, keyboard and recordings
- `sw.js`: saves the app for offline use. Change `VERSION` whenever any other file changes.

Fonts (Great Vibes and Lora) and the music symbols (Noto Music) are under the SIL Open Font License; see `licenses`.

## Progressions

There are 70, grouped by style: blues, jazz, pop, rock, gospel, funk, Latin and bossa nova. Each one works in all 12 keys and is defined in `theory.js`.
