import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTelHref,
  buildWhatsAppHref,
  DEFAULT_SITE_CONTENT,
  getVisibleFooterLinksBySection,
  getVisibleSocialLinks,
  normalizeSiteContent,
  splitParagraphs,
  validateFaqInput,
  validateFooterLinkInput,
  validateSocialLinkInput,
  validateSupportContactInput,
} from './siteContent';

test('normalizeSiteContent preserves empty arrays when Admin removes all items and fills defaults for missing fields', () => {
  const cleared = normalizeSiteContent({
    footerLinks: [],
    faqs: [],
    socialLinks: [],
    supportPhone: '',
  });
  assert.equal(cleared.footerLinks.length, 0);
  assert.equal(cleared.faqs.length, 0);
  assert.equal(cleared.socialLinks.length, 0);
  assert.equal(cleared.supportPhone, '');
  assert.equal(cleared.whatsappNumber, DEFAULT_SITE_CONTENT.whatsappNumber);

  const fallback = normalizeSiteContent(undefined);
  assert.equal(fallback.footerLinks.length, DEFAULT_SITE_CONTENT.footerLinks.length);
  assert.equal(fallback.faqs.length, DEFAULT_SITE_CONTENT.faqs.length);
  assert.equal(fallback.socialLinks.length, DEFAULT_SITE_CONTENT.socialLinks.length);
  assert.equal(fallback.moreTitle, DEFAULT_SITE_CONTENT.moreTitle);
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

test('buildTelHref, buildWhatsAppHref, and getVisibleSocialLinks sanitize contact & social links', () => {
  assert.equal(buildTelHref('+255 712 345 678'), 'tel:+255712345678');
  assert.equal(buildTelHref('123'), null);

  assert.equal(buildWhatsAppHref('0712 345 678'), 'https://wa.me/255712345678');
  assert.equal(buildWhatsAppHref('+255 712 345 678'), 'https://wa.me/255712345678');
  assert.equal(buildWhatsAppHref('https://wa.me/255712345678'), 'https://wa.me/255712345678');
  assert.equal(buildWhatsAppHref('abc'), null);

  const visibleSocial = getVisibleSocialLinks([
    ...DEFAULT_SITE_CONTENT.socialLinks,
    { id: 'hidden-1', platform: 'x', label: 'X', url: 'https://x.com/ibnstore', visible: false },
    { id: 'bad-1', platform: 'website', label: 'Bad', url: 'javascript:alert(1)', visible: true },
  ]);
  assert.equal(visibleSocial.length, DEFAULT_SITE_CONTENT.socialLinks.length);
});

test('validateSocialLinkInput and validateSupportContactInput validate admin inputs', () => {
  assert.equal(validateSocialLinkInput('I', 'instagram.com').valid, false);
  assert.equal(validateSocialLinkInput('Instagram', 'https://instagram.com/ibnstore').valid, true);

  assert.equal(validateSupportContactInput('invalid', '+255712345678', '').valid, false);
  assert.equal(validateSupportContactInput('support@ibnstore.store', '12', '').valid, false);
  assert.equal(
    validateSupportContactInput('support@ibnstore.store', '+255 712 345 678', '0712345678').valid,
    true
  );
});
