## 1. Naming rule

- [x] 1.1 First-move openings name only lines that began with that move
- [x] 1.2 Settled 1.e4 defenses are never renamed by another family
- [x] 1.3 Tests for Caro/French/Scandinavian/Sicilian/Alekhine, Van Geet, Hungarian, English, Tarrasch

## 2. Every screen uses the move-order name

- [x] 2.1 Board opening banner and repertoire arrow labels
- [x] 2.2 PGN import preview and suggested name; PGN export headers
- [x] 2.3 Repertoire family for tactics and master games
- [x] 2.4 Tests for the import preview and repertoire family

## 3. Data

- [x] 3.1 Re-chapter the library courses
- [x] 3.2 Check production repertoire names (none named after a transposed position; nothing to migrate)

## Notes

- 2026-12-20 claude: owner reported a Slav line shown as QGD: Orthodox and asked for a full fix. Audit script
  over every library course found the early-transposition cases above; no family switch after ply 6 remains.
  Library chapters differ from the chapters a copied course shows (different line sets and chapter params);
  not a naming fault, left for a separate change. open: none
