import test from 'node:test';
import assert from 'node:assert/strict';
import {ROSTER} from '../characters/roster.js';
import {FAMILY_PRESENCE, familyPresence, familyPresenceCoverage} from '../systems/family-presence.js';

test('family presence covers every official hero and all five forms', () => {
  const coverage = familyPresenceCoverage();
  assert.equal(coverage.length, ROSTER.length);
  assert.equal(ROSTER.length, 12);
  assert.deepEqual(coverage.map(item => item.heroId), ROSTER.map(hero => hero.id));
  assert.equal(coverage.reduce((sum, item) => sum + item.forms, 0), 60);
  for (const hero of ROSTER) {
    const profile = FAMILY_PRESENCE[hero.id];
    assert.equal(profile.name, hero.name);
    assert.equal(profile.forms.length, 5);
    assert.ok(profile.line.length > 20);
    assert.deepEqual(profile.forms.map(item => item.form), [0, 1, 2, 3, 4]);
    assert.equal(new Set(profile.forms.map(item => item.text)).size, 5);
  }
});

test('family presence selects a stable authored response and clamps invalid forms', () => {
  assert.equal(familyPresence('kilo', 4).form, 4);
  assert.match(familyPresence('kilo', 4).text, /flor solar/);
  assert.equal(familyPresence('cat', -9).form, 0);
  assert.equal(familyPresence('ia', 99).form, 4);
  assert.equal(familyPresence('missing'), null);
});
