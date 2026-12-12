import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isGeneratedName, parseAvatarChoice, publicAvatar, publicName, safePicture, validPublicName } from '../identity';
import { randomLeaderboardName } from '../xp';

test('old random names give way to the Google name', () => {
  const random = randomLeaderboardName(() => 0.42);
  assert.equal(isGeneratedName(random), true);
  assert.equal(publicName(random, 'Phan Phương'), 'Phan Phương');
  assert.equal(publicName('Knight_99', 'Phan Phương'), 'Knight_99');
  assert.equal(publicName(null, '  '), 'Player');
  assert.equal(publicName(null, 'Ana'), 'Ana');
});

test('avatar: an animal, else the Google picture, else the initial', () => {
  assert.deepEqual(publicAvatar('cat', 'https://lh3.googleusercontent.com/a/x'), { kind: 'animal', id: 'cat' });
  assert.deepEqual(publicAvatar(null, 'https://lh3.googleusercontent.com/a/x'), { kind: 'google', url: 'https://lh3.googleusercontent.com/a/x' });
  assert.deepEqual(publicAvatar('google', 'http://lh3.googleusercontent.com/a/x'), { kind: 'initial' });
  assert.deepEqual(publicAvatar('lion', 'https://evil.example/x'), { kind: 'initial' });
  assert.equal(safePicture('javascript:alert(1)'), null);
  assert.equal(parseAvatarChoice('dog'), 'dog');
  assert.equal(parseAvatarChoice('<script>'), null);
});

test('typed names allow Vietnamese and spaces, within limits', () => {
  assert.equal(validPublicName('  Phan   Phương '), 'Phan Phương');
  assert.equal(validPublicName('a'), null);
  assert.equal(validPublicName('x'.repeat(31)), null);
  assert.equal(validPublicName('<b>hi</b>'), null);
});
