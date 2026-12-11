import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Repertoire } from '@/types/chess';
import {
  canonicalOpeningFamilyName,
  findDuplicateFamilyGroups,
  findMatchingFamilyRepertoire,
  normalizeOpeningFamilyKey,
} from '../openingFamily';

function makeRep(id: string, name: string, color: 'white' | 'black', createdAt = 100): Repertoire {
  return { id, name, color, createdAt, updatedAt: createdAt };
}

describe('openingFamily', () => {
  it('normalizes English and Caro-Kann sub-variations to the same root family key', () => {
    assert.equal(normalizeOpeningFamilyKey('English Opening: Flexible Architecture'), 'english');
    assert.equal(normalizeOpeningFamilyKey('English Opening'), 'english');
    assert.equal(canonicalOpeningFamilyName('English Opening: Flexible Architecture'), 'English Opening');

    assert.equal(normalizeOpeningFamilyKey('Caro-Kann Botvinnik'), 'caro-kann');
    assert.equal(normalizeOpeningFamilyKey('Caro-Kann: Tartakower'), 'caro-kann');
    assert.equal(normalizeOpeningFamilyKey('Caro-Kann Defence'), 'caro-kann');
    assert.equal(normalizeOpeningFamilyKey('Carokan Tartakower'), 'caro-kann');
    assert.equal(canonicalOpeningFamilyName('Caro-Kann: Botvinnik'), 'Caro-Kann Defense');
  });

  it('matches same-colour same-family repertoires and isolates different colours or openings', () => {
    const reps = [
      makeRep('r1', 'English Opening', 'white', 100),
      makeRep('r2', 'Italian Game', 'white', 200),
      makeRep('r3', 'Caro-Kann Defense', 'black', 300),
    ];

    const matchEnglish = findMatchingFamilyRepertoire(reps, 'English Opening: Flexible Architecture', 'white');
    assert.equal(matchEnglish?.id, 'r1');

    // Different colour never matches
    assert.equal(findMatchingFamilyRepertoire(reps, 'English Opening', 'black'), null);
    // Unrelated opening never matches
    assert.equal(findMatchingFamilyRepertoire(reps, 'Vienna Game', 'white'), null);
  });

  it('finds duplicate family groups with shortest root name chosen as primary', () => {
    const reps = [
      makeRep('r1', 'English Opening: Flexible Architecture', 'white', 50),
      makeRep('r2', 'English Opening', 'white', 200),
      makeRep('r3', 'Vienna Game', 'white', 300),
      makeRep('r4', 'Caro-Kann: Botvinnik', 'black', 100),
      makeRep('r5', 'Caro-Kann: Tartakower', 'black', 150),
    ];

    const groups = findDuplicateFamilyGroups(reps);
    assert.equal(groups.length, 2);

    const eng = groups.find((g) => g.key === 'english');
    assert.ok(eng);
    assert.equal(eng.primary.id, 'r2');
    assert.deepEqual(eng.duplicates.map((d) => d.id), ['r1']);

    const caro = groups.find((g) => g.key === 'caro-kann');
    assert.ok(caro);
    assert.equal(caro.color, 'black');
    assert.equal(caro.duplicates.length, 1);
  });
});
