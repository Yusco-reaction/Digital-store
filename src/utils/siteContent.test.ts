import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SITE_CONTENT,
  getVisibleFooterLinksBySection,
  normalizeSiteContent,
  splitParagraphs,
  validateFaqInput,
  validateFooterLinkInput,
} from './siteContent';

test('normalizeSiteContent preserves empty footerLinks/faqs arrays when Admin removes all items', () => {
  const cleared = normalizeSiteContent({
    footerLinks: [],
    faqs: [],
  });
  assert.equal(cleared.footerLinks.length, 0);
  assert.equal(cleared.faqs.length, 0);

  const fallback = normalizeSiteContent(undefined);
  assert.equal(fallback.footerLinks.length, DEFAULT_SITE_CONTENT.footerLinks.length);
  assert.equal(fallback.faqs.length, DEFAULT_SITE_CONTENT.faqs.length);
});

test('getVisibleFooterLinksBySection filters hidden items and separates sections cleanly', () => {
  const modified = DEFAULT_SITE_CONTENT.footerLinks.map((link) =>
    link.id === 'faq' ? { ...link, visible: false } : link
  );
  const supportLinks = getVisibleFooterLinksBySection(modified, 'support');
  assert.deepEqual(
    supportLinks.map((l) => l.id),
    ['about', 'contact']
  );

  const legalLinks = getVisibleFooterLinksBySection(modified, 'legal');
  assert.deepEqual(
    legalLinks.map((l) => l.id),
    ['terms', 'privacy']
  );

  const marketplaceLinks = getVisibleFooterLinksBySection(modified, 'marketplace');
  assert.deepEqual(
    marketplaceLinks.map((l) => l.id),
    ['updates']
  );
});

test('splitParagraphs splits blank-line separated text blocks cleanly', () => {
  const blocks = splitParagraphs('First paragraph.\n\nSecond paragraph.\n\n\nThird.');
  assert.deepEqual(blocks, ['First paragraph.', 'Second paragraph.', 'Third.']);
});

test('validateFaqInput and validateFooterLinkInput enforce clean values', () => {
  assert.equal(validateFaqInput('Hi?', 'No').valid, false);
  assert.equal(
    validateFaqInput('How do I pay with Halotel?', 'Select Halotel at checkout and confirm USSD.').valid,
    true
  );

  assert.equal(validateFooterLinkInput('A', 'bad-path').valid, false);
  assert.equal(validateFooterLinkInput('Help Center', '/faq').valid, true);
});
