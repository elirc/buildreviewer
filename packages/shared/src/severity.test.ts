import { describe, expect, it } from 'vitest';
import { appendTally, buildTally, prefixBody } from './severity';

describe('prefixBody', () => {
  it('prepends the marker line and a blank line', () => {
    expect(prefixBody('BLOCKER', 'This breaks prod.')).toBe('**[BLOCKER]** 🛑\n\nThis breaks prod.');
    expect(prefixBody('PRAISE', 'Nice.')).toBe('**[PRAISE]** 🎉\n\nNice.');
  });
});

describe('buildTally', () => {
  it('counts in severity order with pluralisation', () => {
    expect(
      buildTally(['SUGGESTION', 'BLOCKER', 'SUGGESTION', 'PRAISE', 'BLOCKER', 'SUGGESTION']),
    ).toBe('2 blockers · 3 suggestions · 1 praise');
  });
  it('singular forms', () => {
    expect(buildTally(['ISSUE', 'NITPICK'])).toBe('1 issue · 1 nitpick');
  });
  it('empty input yields empty string', () => {
    expect(buildTally([])).toBe('');
  });
});

describe('appendTally', () => {
  it('appends a tally section to a non-empty summary', () => {
    const out = appendTally('Looks good overall.', ['PRAISE']);
    expect(out).toBe('Looks good overall.\n\n---\n**Review tally:** 1 praise');
  });
  it('emits only the tally when summary is blank', () => {
    expect(appendTally('  ', ['ISSUE'])).toBe('---\n**Review tally:** 1 issue');
  });
  it('returns summary untouched when there are no comments', () => {
    expect(appendTally('Just a note', [])).toBe('Just a note');
  });
});
