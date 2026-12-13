import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  STUDY_TAB_PATHS,
  studyTabToPath,
  pathnameToStudyTab,
  isOnboardingPath,
  type StudyNavTab,
} from '../routes';

describe('navigation routes', () => {
  it('maps every StudyNavTab cleanly to a dedicated route and back', () => {
    const tabs = Object.keys(STUDY_TAB_PATHS) as StudyNavTab[];
    for (const tab of tabs) {
      const path = studyTabToPath(tab);
      assert.equal(path.startsWith('/'), true);
      assert.equal(pathnameToStudyTab(path), tab);
      assert.equal(pathnameToStudyTab(`${path}/`), tab);
    }
  });

  it('defaults root, /study, and /onboarding to dashboard tab', () => {
    assert.equal(pathnameToStudyTab('/'), 'dashboard');
    assert.equal(pathnameToStudyTab('/study'), 'dashboard');
    assert.equal(pathnameToStudyTab('/onboarding'), 'dashboard');
    assert.equal(pathnameToStudyTab('/dashboard'), 'dashboard');
    assert.equal(pathnameToStudyTab('/repertoire'), 'repertoire');
  });

  it('maps /scout, /middlegame, and /mistakes paths correctly', () => {
    assert.equal(pathnameToStudyTab('/scout'), 'scout');
    assert.equal(pathnameToStudyTab('/middlegame'), 'middlegame');
    assert.equal(pathnameToStudyTab('/mistakes'), 'blunder-review');
    assert.equal(pathnameToStudyTab('/games'), 'games');
  });

  it('detects onboarding routes', () => {
    assert.equal(isOnboardingPath('/onboarding'), true);
    assert.equal(isOnboardingPath('/onboarding/step-2'), true);
    assert.equal(isOnboardingPath('/repertoire'), false);
    assert.equal(isOnboardingPath('/'), false);
  });
});
