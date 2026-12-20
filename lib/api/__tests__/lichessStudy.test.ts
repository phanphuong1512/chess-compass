import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lichessStudyPgnUrl, parseLichessStudyUrl } from '../lichessStudy';

test('parseLichessStudyUrl accepts standard, chapter, .pgn, api, and bare ID formats', () => {
  assert.deepEqual(parseLichessStudyUrl('https://lichess.org/study/ABCdef12'), { studyId: 'ABCdef12' });
  assert.deepEqual(parseLichessStudyUrl('https://lichess.org/study/ABCdef12/XyZ98765'), {
    studyId: 'ABCdef12',
    chapterId: 'XyZ98765',
  });
  assert.deepEqual(parseLichessStudyUrl('https://lichess.org/study/ABCdef12.pgn'), { studyId: 'ABCdef12' });
  assert.deepEqual(parseLichessStudyUrl('https://lichess.org/study/ABCdef12/XyZ98765.pgn'), {
    studyId: 'ABCdef12',
    chapterId: 'XyZ98765',
  });
  assert.deepEqual(parseLichessStudyUrl('https://lichess.org/api/study/ABCdef12.pgn?clocks=false'), {
    studyId: 'ABCdef12',
  });
  assert.deepEqual(parseLichessStudyUrl('lichess.org/study/ABCdef12#0'), { studyId: 'ABCdef12' });
  assert.deepEqual(parseLichessStudyUrl('ABCdef12'), { studyId: 'ABCdef12' });
  assert.deepEqual(parseLichessStudyUrl('ABCdef12/XyZ98765'), {
    studyId: 'ABCdef12',
    chapterId: 'XyZ98765',
  });
});

test('parseLichessStudyUrl rejects invalid URLs', () => {
  assert.equal(parseLichessStudyUrl(''), null);
  assert.equal(parseLichessStudyUrl('https://lichess.org/broadcast/tata-steel/ABCdef12'), null);
  assert.equal(parseLichessStudyUrl('https://chess.com/study/ABCdef12'), null);
  assert.equal(parseLichessStudyUrl('short'), null);
});

test('lichessStudyPgnUrl builds whole-study and single-chapter PGN URLs', () => {
  assert.equal(lichessStudyPgnUrl({ studyId: 'ABCdef12' }), 'https://lichess.org/api/study/ABCdef12.pgn');
  assert.equal(
    lichessStudyPgnUrl({ studyId: 'ABCdef12', chapterId: 'XyZ98765' }),
    'https://lichess.org/api/study/ABCdef12/XyZ98765.pgn'
  );
});
