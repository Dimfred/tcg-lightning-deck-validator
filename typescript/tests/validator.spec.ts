import { describe, expect, it } from 'bun:test';
import { DeckValidationIssue } from '../src/issue';
import { TCGLightningDeckValidator } from '../src/validator';
import { card, deck } from './deck.fixtures';

describe('TCGLightningDeckValidator.supports', () => {
  it.each([
    'pauper',
    'standard',
    'pioneer',
    'modern',
    'legacy',
    'vintage',
    'future',
    'historic',
    'alchemy',
    'penny',
    'premodern',
    'oldschool',
    'commander',
    'predh',
    'paupercommander',
    'brawl',
    'standardbrawl',
    'oathbreaker',
  ])('knows %p', (format) => {
    expect(TCGLightningDeckValidator.supports(format)).toBe(true);
  });

  it.each(['Pauper', 'duel', '', 'toString'])('rejects %p', (format) => {
    expect(TCGLightningDeckValidator.supports(format)).toBe(false);
  });
});

describe('TCGLightningDeckValidator.validate', () => {
  const validator = new TCGLightningDeckValidator('pauper');
  const legal = { legalities: { pauper: 'legal' } } as const;

  it('passes a legal pauper deck', () => {
    const mountain = card('mountain', { ...legal, typeLine: 'Basic Land — Mountain', amount: 56 });
    const bolt = card('bolt', { ...legal, amount: 4 });
    expect(validator.validate(deck([bolt, mountain]))).toEqual([]);
  });

  it('returns DeckValidationIssue instances', () => {
    const banned = card('probe', { legalities: { pauper: 'banned' }, amount: 5 });
    const issues = validator.validate(deck([banned]));
    expect(issues).toHaveLength(3);
    expect(issues.every((issue) => issue instanceof DeckValidationIssue)).toBe(true);
  });
});
