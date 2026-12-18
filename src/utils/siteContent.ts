import type {
  FooterLinkConfig,
  FooterSection,
  SiteContentConfig,
  SocialLinkConfig,
  SocialPlatform,
} from '../types/marketplace';
import {
  isSafeHttpUrl,
  isSafeNavigationPath,
  sanitizeMailtoEmail,
} from './security';

export const DEFAULT_FOOTER_LINKS: FooterLinkConfig[] = [
  {
    id: 'updates',
    label: 'Creator Updates',
    path: '/updates',
    section: 'marketplace',
    visible: true,
    builtIn: true,
  },
  {
    id: 'about',
    label: 'About Us',
    path: '/about',
    section: 'support',
    visible: true,
    builtIn: true,
  },
  {
    id: 'contact',
    label: 'Contact',
    path: '/contact',
    section: 'support',
    visible: true,
    builtIn: true,
  },
  {
    id: 'faq',
    label: 'FAQ',
    path: '/faq',
    section: 'support',
    visible: true,
    builtIn: true,
  },
  {
    id: 'terms',
    label: 'Terms of Service',
    path: '/terms',
    section: 'legal',
    visible: true,
    builtIn: true,
  },
  {
    id: 'privacy',
    label: 'Privacy Policy',
    path: '/privacy',
    section: 'legal',
    visible: true,
    builtIn: true,
  },
];

export const DEFAULT_SOCIAL_LINKS: SocialLinkConfig[] = [
  {
    id: 'social-instagram',
    platform: 'instagram',
    label: 'Instagram',
    url: 'https://instagram.com/ibnstore.ea',
    visible: true,
  },
  {
    id: 'social-youtube',
    platform: 'youtube',
    label: 'YouTube',
    url: 'https://youtube.com/@ibnstore',
    visible: true,
  },
  {
    id: 'social-tiktok',
    platform: 'tiktok',
    label: 'TikTok',
    url: 'https://tiktok.com/@ibnstore',
    visible: true,
  },
  {
    id: 'social-telegram',
    platform: 'telegram',
    label: 'Telegram',
    url: 'https://t.me/ibnstore',
    visible: true,
  },
];

const VALID_SOCIAL_PLATFORMS: SocialPlatform[] = [
  'instagram',
  'youtube',
  'tiktok',
  'telegram',
  'facebook',
  'x',
  'website',
];

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  footerLinks: DEFAULT_FOOTER_LINKS,
  moreTitle: 'More, Help Desk & Marketplace Directory',
  moreSubtitle:
    'The premium marketplace for digital products in East Africa. Buy & sell with mobile money, reach Admin support directly, or explore guides and policies below.',
  updatesTitle: 'Creator Updates & Guides',
  updatesSubtitle: 'Announcements, guides, and stories from Ibnstore creators across East Africa.',
  aboutTitle: 'About Ibnstore',
  aboutBody: [
    'Ibnstore is a marketplace for digital products and services in East Africa. Sellers list e-books, courses, templates, software and services; buyers pay from their phone and get the files immediately.',
    'Payment goes through M-Pesa, Airtel Money, Mixx by Yas, and Halotel, so no card or bank account is needed on either side. Prices are in Tanzanian shillings.',
    'Anyone can browse and buy. Selling requires an account that we review first, so every listing on the site belongs to a seller we have checked.',
  ].join('\n\n'),
  contactTitle: 'Contact Support',
  contactSubtitle:
    'Need help with a mobile money purchase or seller verification? Send us a note below.',
  contactEmail: 'support@ibnstore.store',
  supportPhone: '+255 712 345 678',
  whatsappNumber: '+255 712 345 678',
  supportHours: 'Mon – Sat · 08:00 – 20:00 EAT',
  supportLocation: 'Dar es Salaam, Tanzania',
  socialLinks: DEFAULT_SOCIAL_LINKS,
  faqTitle: 'Frequently Asked Questions',
  faqs: [
    {
      id: 'faq-buy',
      question: 'How do I buy a product?',
      answer:
        'Select any product or service, click Buy Now (or Jiunge Sasa), pick M-Pesa, Airtel Money, Mixx by Yas, or Halotel, and confirm the USSD prompt on your phone. Your digital files unlock immediately in your Library.',
    },
    {
      id: 'faq-sell',
      question: 'How do I become a seller?',
      answer:
        'Create a free Ibnstore account via Get Started and submit a creator request from your Profile. All new creator profiles are reviewed by Ibn rashidy to keep the marketplace trustworthy.',
    },
    {
      id: 'faq-payments',
      question: 'What payment methods are supported?',
      answer:
        'Ibnstore supports Tanzanian mobile money wallets including M-Pesa (Vodacom), Airtel Money, Mixx by Yas (Tigo Pesa), and Halotel (HaloPesa) in TZS.',
    },
    {
      id: 'faq-access',
      question: 'How do I access my purchased content?',
      answer:
        'After payment confirmation, download buttons unlock immediately on the product page and stay available anytime inside your Library.',
    },
    {
      id: 'faq-refund',
      question: 'Can I get a refund?',
      answer:
        'Because digital files are delivered instantaneously, refunds are reviewed case-by-case if a file is corrupted, incomplete, or materially different from its description.',
    },
    {
      id: 'faq-payouts',
      question: 'How do sellers get paid?',
      answer:
        'Payouts settle directly to the creator’s registered mobile money number on a scheduled settlement cycle with transparent transaction records.',
    },
  ],
  termsTitle: 'Terms of Service',
  termsBody: [
    "By accessing Ibnstore, you agree to use the marketplace lawfully and respect creators' intellectual property rights. Digital downloads are licensed for personal or single-business use unless stated otherwise on the product page.",
    'Sellers are responsible for ensuring they hold distribution rights to every e-book, course, template, or software package they list. Ibnstore reviews creator accounts prior to listing activation.',
    'All prices are listed in Tanzanian Shillings (TZS) and settled via supported East African mobile money providers.',
  ].join('\n\n'),
  privacyTitle: 'Privacy Policy',
  privacyBody: [
    'Ibnstore collects only the account and transaction information needed to deliver your purchased digital products, notify you of creator updates, and process mobile money payouts.',
    'We never sell personal contact information or mobile money phone numbers to third parties.',
  ].join('\n\n'),
};

export function normalizeSiteContent(
  raw?: Partial<SiteContentConfig> | null
): SiteContentConfig {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_SITE_CONTENT;
  }
  return {
    footerLinks: Array.isArray(raw.footerLinks)
      ? raw.footerLinks.filter(
          (l): l is FooterLinkConfig =>
            Boolean(l && typeof l.id === 'string' && typeof l.label === 'string' && typeof l.path === 'string')
        )
      : DEFAULT_FOOTER_LINKS,
    moreTitle:
      typeof raw.moreTitle === 'string' && raw.moreTitle.trim()
        ? raw.moreTitle
        : DEFAULT_SITE_CONTENT.moreTitle,
    moreSubtitle:
      typeof raw.moreSubtitle === 'string'
        ? raw.moreSubtitle
        : DEFAULT_SITE_CONTENT.moreSubtitle,
    updatesTitle:
      typeof raw.updatesTitle === 'string' && raw.updatesTitle.trim()
        ? raw.updatesTitle
        : DEFAULT_SITE_CONTENT.updatesTitle,
    updatesSubtitle:
      typeof raw.updatesSubtitle === 'string'
        ? raw.updatesSubtitle
        : DEFAULT_SITE_CONTENT.updatesSubtitle,
    aboutTitle:
      typeof raw.aboutTitle === 'string' && raw.aboutTitle.trim()
        ? raw.aboutTitle
        : DEFAULT_SITE_CONTENT.aboutTitle,
    aboutBody:
      typeof raw.aboutBody === 'string' ? raw.aboutBody : DEFAULT_SITE_CONTENT.aboutBody,
    contactTitle:
      typeof raw.contactTitle === 'string' && raw.contactTitle.trim()
        ? raw.contactTitle
        : DEFAULT_SITE_CONTENT.contactTitle,
    contactSubtitle:
      typeof raw.contactSubtitle === 'string'
        ? raw.contactSubtitle
        : DEFAULT_SITE_CONTENT.contactSubtitle,
    contactEmail:
      typeof raw.contactEmail === 'string' && raw.contactEmail.trim()
        ? raw.contactEmail
        : DEFAULT_SITE_CONTENT.contactEmail,
    supportPhone:
      typeof raw.supportPhone === 'string'
        ? raw.supportPhone
        : DEFAULT_SITE_CONTENT.supportPhone,
    whatsappNumber:
      typeof raw.whatsappNumber === 'string'
        ? raw.whatsappNumber
        : DEFAULT_SITE_CONTENT.whatsappNumber,
    supportHours:
      typeof raw.supportHours === 'string'
        ? raw.supportHours
        : DEFAULT_SITE_CONTENT.supportHours,
    supportLocation:
      typeof raw.supportLocation === 'string'
        ? raw.supportLocation
        : DEFAULT_SITE_CONTENT.supportLocation,
    socialLinks: Array.isArray(raw.socialLinks)
      ? raw.socialLinks
          .filter(
            (s): s is SocialLinkConfig =>
              Boolean(
                s &&
                  typeof s.id === 'string' &&
                  typeof s.label === 'string' &&
                  typeof s.url === 'string'
              )
          )
          .map((s) => ({
            ...s,
            platform: VALID_SOCIAL_PLATFORMS.includes(s.platform) ? s.platform : 'website',
            visible: typeof s.visible === 'boolean' ? s.visible : true,
          }))
      : DEFAULT_SOCIAL_LINKS,
    faqTitle:
      typeof raw.faqTitle === 'string' && raw.faqTitle.trim()
        ? raw.faqTitle
        : DEFAULT_SITE_CONTENT.faqTitle,
    faqs: Array.isArray(raw.faqs) ? raw.faqs : DEFAULT_SITE_CONTENT.faqs,
    termsTitle:
      typeof raw.termsTitle === 'string' && raw.termsTitle.trim()
        ? raw.termsTitle
        : DEFAULT_SITE_CONTENT.termsTitle,
    termsBody:
      typeof raw.termsBody === 'string' ? raw.termsBody : DEFAULT_SITE_CONTENT.termsBody,
    privacyTitle:
      typeof raw.privacyTitle === 'string' && raw.privacyTitle.trim()
        ? raw.privacyTitle
        : DEFAULT_SITE_CONTENT.privacyTitle,
    privacyBody:
      typeof raw.privacyBody === 'string' ? raw.privacyBody : DEFAULT_SITE_CONTENT.privacyBody,
  };
}

export function getVisibleFooterLinksBySection(
  links: FooterLinkConfig[],
  section: FooterSection
): FooterLinkConfig[] {
  return links.filter((link) => link.section === section && link.visible);
}

export function getVisibleSocialLinks(links: SocialLinkConfig[]): SocialLinkConfig[] {
  return links.filter((link) => {
    if (!link.visible) return false;
    return isSafeHttpUrl(link.url);
  });
}

export function buildTelHref(phone: string): string | null {
  const cleaned = phone.replace(/[^\d+]/g, '');
  const digitsOnly = cleaned.replace(/\D/g, '');
  if (digitsOnly.length < 7) return null;
  return `tel:${cleaned.startsWith('+') ? cleaned : digitsOnly}`;
}

export function buildWhatsAppHref(numberOrUrl: string): string | null {
  const trimmed = numberOrUrl.trim();
  if (!trimmed) return null;
  if (trimmed.toLowerCase().startsWith('http://') || trimmed.toLowerCase().startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      const host = parsed.hostname.toLowerCase();
      if (
        parsed.protocol === 'https:' &&
        (host === 'wa.me' || host === 'api.whatsapp.com')
      ) {
        return parsed.toString();
      }
      return null;
    } catch {
      return null;
    }
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7) return null;
  const internationalDigits =
    digits.length === 10 && digits.startsWith('0') ? `255${digits.slice(1)}` : digits;
  return `https://wa.me/${internationalDigits}`;
}

export function splitParagraphs(body: string): string[] {
  return body
    .split(/\n{2,}|\r\n\r\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

export function validateFaqInput(
  question: string,
  answer: string
): { valid: boolean; errors: { question?: string; answer?: string } } {
  const errors: { question?: string; answer?: string } = {};
  if (question.trim().length < 5) {
    errors.question = 'Question must be at least 5 characters.';
  }
  if (answer.trim().length < 10) {
    errors.answer = 'Answer must be at least 10 characters.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateFooterLinkInput(
  label: string,
  path: string
): { valid: boolean; errors: { label?: string; path?: string } } {
  const errors: { label?: string; path?: string } = {};
  if (label.trim().length < 2) {
    errors.label = 'Link label must be at least 2 characters.';
  }
  const cleanPath = path.trim();
  if (!cleanPath || !isSafeNavigationPath(cleanPath)) {
    errors.path = 'Path must be a safe internal route (/faq) or public https:// link.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateSocialLinkInput(
  label: string,
  url: string
): { valid: boolean; errors: { label?: string; url?: string } } {
  const errors: { label?: string; url?: string } = {};
  if (label.trim().length < 2) {
    errors.label = 'Platform label must be at least 2 characters.';
  }
  const cleanUrl = url.trim();
  if (!isSafeHttpUrl(cleanUrl)) {
    errors.url = 'URL must be a valid public https:// or http:// URL.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateSupportContactInput(
  email: string,
  phone: string,
  whatsapp: string
): { valid: boolean; error?: string } {
  if (!sanitizeMailtoEmail(email)) {
    return { valid: false, error: 'Enter a valid support email address.' };
  }
  if (phone.trim() && !buildTelHref(phone)) {
    return { valid: false, error: 'Support phone must contain at least 7 digits (or leave blank).' };
  }
  if (whatsapp.trim() && !buildWhatsAppHref(whatsapp)) {
    return { valid: false, error: 'WhatsApp number or wa.me link is invalid (or leave blank).' };
  }
  return { valid: true };
}
