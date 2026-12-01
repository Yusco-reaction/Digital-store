import {
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  FileEdit,
  HelpCircle,
  MessageSquare,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useMarketplace } from '../../context/MarketplaceContext';
import type { FaqItem, FooterLinkConfig, FooterSection } from '../../types/marketplace';
import { validateFaqInput, validateFooterLinkInput } from '../../utils/siteContent';

type PageEditorTab = 'updates' | 'about' | 'contact' | 'faq' | 'terms' | 'privacy';

interface AdminPagesSectionProps {
  onOpenPostsTab: () => void;
  onOpenMessagesTab: () => void;
  onPreviewPath: (path: string) => void;
}

const SECTION_LABEL: Record<FooterSection, string> = {
  marketplace: 'Marketplace',
  support: 'Support',
  legal: 'Legal',
};

const PAGE_TABS: Array<{ id: PageEditorTab; label: string; path: string }> = [
  { id: 'updates', label: 'Creator Updates', path: '/updates' },
  { id: 'about', label: 'About Us', path: '/about' },
  { id: 'contact', label: 'Contact', path: '/contact' },
  { id: 'faq', label: 'FAQ', path: '/faq' },
  { id: 'terms', label: 'Terms of Service', path: '/terms' },
  { id: 'privacy', label: 'Privacy Policy', path: '/privacy' },
];

function pathToEditorTab(path: string): PageEditorTab | null {
  switch (path.trim()) {
    case '/updates':
      return 'updates';
    case '/about':
      return 'about';
    case '/contact':
      return 'contact';
    case '/faq':
      return 'faq';
    case '/terms':
      return 'terms';
    case '/privacy':
      return 'privacy';
    default:
      return null;
  }
}

export function AdminPagesSection({
  onOpenPostsTab,
  onOpenMessagesTab,
  onPreviewPath,
}: AdminPagesSectionProps) {
  const { siteContent, updateSiteContent, notify } = useMarketplace();

  const [pageTab, setPageTab] = useState<PageEditorTab>('about');

  // Footer link inline edit state
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [editLinkLabel, setEditLinkLabel] = useState('');
  const [editLinkPath, setEditLinkPath] = useState('');
  const [editLinkSection, setEditLinkSection] = useState<FooterSection>('support');
  const [editLinkError, setEditLinkError] = useState('');

  // Add footer link state
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkPath, setNewLinkPath] = useState('');
  const [newLinkSection, setNewLinkSection] = useState<FooterSection>('support');
  const [newLinkError, setNewLinkError] = useState('');

  // Page content draft states
  const [updatesTitle, setUpdatesTitle] = useState(siteContent.updatesTitle);
  const [updatesSubtitle, setUpdatesSubtitle] = useState(siteContent.updatesSubtitle);
  const [aboutTitle, setAboutTitle] = useState(siteContent.aboutTitle);
  const [aboutBody, setAboutBody] = useState(siteContent.aboutBody);
  const [contactTitle, setContactTitle] = useState(siteContent.contactTitle);
  const [contactSubtitle, setContactSubtitle] = useState(siteContent.contactSubtitle);
  const [contactEmail, setContactEmail] = useState(siteContent.contactEmail);
  const [faqTitle, setFaqTitle] = useState(siteContent.faqTitle);
  const [termsTitle, setTermsTitle] = useState(siteContent.termsTitle);
  const [termsBody, setTermsBody] = useState(siteContent.termsBody);
  const [privacyTitle, setPrivacyTitle] = useState(siteContent.privacyTitle);
  const [privacyBody, setPrivacyBody] = useState(siteContent.privacyBody);

  // FAQ CRUD states
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [editFaqQ, setEditFaqQ] = useState('');
  const [editFaqA, setEditFaqA] = useState('');
  const [editFaqError, setEditFaqError] = useState('');
  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');
  const [newFaqError, setNewFaqError] = useState('');

  // Keep local editor fields synchronized on reset or external updates
  useEffect(() => {
    setUpdatesTitle(siteContent.updatesTitle);
    setUpdatesSubtitle(siteContent.updatesSubtitle);
    setAboutTitle(siteContent.aboutTitle);
    setAboutBody(siteContent.aboutBody);
    setContactTitle(siteContent.contactTitle);
    setContactSubtitle(siteContent.contactSubtitle);
    setContactEmail(siteContent.contactEmail);
    setFaqTitle(siteContent.faqTitle);
    setTermsTitle(siteContent.termsTitle);
    setTermsBody(siteContent.termsBody);
    setPrivacyTitle(siteContent.privacyTitle);
    setPrivacyBody(siteContent.privacyBody);
  }, [siteContent]);

  const startEditLink = (link: FooterLinkConfig) => {
    setEditingLinkId(link.id);
    setEditLinkLabel(link.label);
    setEditLinkPath(link.path);
    setEditLinkSection(link.section);
    setEditLinkError('');
  };

  const handleSaveLink = (linkId: string) => {
    const check = validateFooterLinkInput(editLinkLabel, editLinkPath);
    if (!check.valid) {
      setEditLinkError(check.errors.label || check.errors.path || 'Invalid footer link.');
      return;
    }
    updateSiteContent(
      (prev) => ({
        ...prev,
        footerLinks: prev.footerLinks.map((l) =>
          l.id === linkId
            ? {
                ...l,
                label: editLinkLabel.trim(),
                path: editLinkPath.trim(),
                section: editLinkSection,
              }
            : l
        ),
      }),
      `Updated footer link "${editLinkLabel.trim()}"`
    );
    setEditingLinkId(null);
    setEditLinkError('');
  };

  const handleToggleLinkVisibility = (link: FooterLinkConfig) => {
    updateSiteContent(
      (prev) => ({
        ...prev,
        footerLinks: prev.footerLinks.map((l) =>
          l.id === link.id ? { ...l, visible: !l.visible } : l
        ),
      }),
      link.visible ? `Hidden "${link.label}" from Home footer` : `Shown "${link.label}" in Home footer`
    );
  };

  const handleRemoveLink = (link: FooterLinkConfig) => {
    if (editingLinkId === link.id) {
      setEditingLinkId(null);
    }
    updateSiteContent(
      (prev) => ({
        ...prev,
        footerLinks: prev.footerLinks.filter((l) => l.id !== link.id),
      }),
      `Removed "${link.label}" from Home footer`
    );
  };

  const handleAddFooterLink = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateFooterLinkInput(newLinkLabel, newLinkPath);
    if (!check.valid) {
      setNewLinkError(check.errors.label || check.errors.path || 'Please check link inputs.');
      return;
    }
    const created: FooterLinkConfig = {
      id: `link-${Date.now()}`,
      label: newLinkLabel.trim(),
      path: newLinkPath.trim(),
      section: newLinkSection,
      visible: true,
      builtIn: false,
    };
    updateSiteContent(
      (prev) => ({
        ...prev,
        footerLinks: [...prev.footerLinks, created],
      }),
      `Added "${created.label}" to ${SECTION_LABEL[created.section]} footer`
    );
    setNewLinkLabel('');
    setNewLinkPath('');
    setNewLinkError('');
  };

  const handleSaveUpdatesPage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!updatesTitle.trim()) {
      notify('Creator Updates heading cannot be empty.', 'error');
      return;
    }
    updateSiteContent(
      (prev) => ({
        ...prev,
        updatesTitle: updatesTitle.trim(),
        updatesSubtitle: updatesSubtitle.trim(),
      }),
      'Creator Updates page updated'
    );
  };

  const handleSaveAboutPage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aboutTitle.trim()) {
      notify('About Us title cannot be empty.', 'error');
      return;
    }
    updateSiteContent(
      (prev) => ({
        ...prev,
        aboutTitle: aboutTitle.trim(),
        aboutBody: aboutBody.trim(),
      }),
      'About Us page updated'
    );
  };

  const handleSaveContactPage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactTitle.trim() || !contactEmail.includes('@')) {
      notify('Enter a valid Contact title and support email.', 'error');
      return;
    }
    updateSiteContent(
      (prev) => ({
        ...prev,
        contactTitle: contactTitle.trim(),
        contactSubtitle: contactSubtitle.trim(),
        contactEmail: contactEmail.trim(),
      }),
      'Contact page updated'
    );
  };

  const handleSaveFaqTitle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqTitle.trim()) {
      notify('FAQ heading cannot be empty.', 'error');
      return;
    }
    updateSiteContent(
      (prev) => ({
        ...prev,
        faqTitle: faqTitle.trim(),
      }),
      'FAQ heading updated'
    );
  };

  const startEditFaq = (faq: FaqItem) => {
    setEditingFaqId(faq.id);
    setEditFaqQ(faq.question);
    setEditFaqA(faq.answer);
    setEditFaqError('');
  };

  const handleSaveFaqItem = (faqId: string) => {
    const check = validateFaqInput(editFaqQ, editFaqA);
    if (!check.valid) {
      setEditFaqError(check.errors.question || check.errors.answer || 'Invalid FAQ entry.');
      return;
    }
    updateSiteContent(
      (prev) => ({
        ...prev,
        faqs: prev.faqs.map((item) =>
          item.id === faqId
            ? { ...item, question: editFaqQ.trim(), answer: editFaqA.trim() }
            : item
        ),
      }),
      'FAQ item updated'
    );
    setEditingFaqId(null);
    setEditFaqError('');
  };

  const handleRemoveFaq = (faq: FaqItem) => {
    if (editingFaqId === faq.id) {
      setEditingFaqId(null);
    }
    updateSiteContent(
      (prev) => ({
        ...prev,
        faqs: prev.faqs.filter((item) => item.id !== faq.id),
      }),
      'FAQ item removed'
    );
  };

  const handleAddFaq = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateFaqInput(newFaqQ, newFaqA);
    if (!check.valid) {
      setNewFaqError(check.errors.question || check.errors.answer || 'Please fill in both fields.');
      return;
    }
    const created: FaqItem = {
      id: `faq-${Date.now()}`,
      question: newFaqQ.trim(),
      answer: newFaqA.trim(),
    };
    updateSiteContent(
      (prev) => ({
        ...prev,
        faqs: [...prev.faqs, created],
      }),
      'New FAQ entry added'
    );
    setNewFaqQ('');
    setNewFaqA('');
    setNewFaqError('');
  };

  const handleSaveTermsPage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!termsTitle.trim()) {
      notify('Terms title cannot be empty.', 'error');
      return;
    }
    updateSiteContent(
      (prev) => ({
        ...prev,
        termsTitle: termsTitle.trim(),
        termsBody: termsBody.trim(),
      }),
      'Terms of Service updated'
    );
  };

  const handleSavePrivacyPage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!privacyTitle.trim()) {
      notify('Privacy Policy title cannot be empty.', 'error');
      return;
    }
    updateSiteContent(
      (prev) => ({
        ...prev,
        privacyTitle: privacyTitle.trim(),
        privacyBody: privacyBody.trim(),
      }),
      'Privacy Policy updated'
    );
  };

  const activePageMeta = PAGE_TABS.find((t) => t.id === pageTab)!;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Column: Footer Navigation Manager */}
      <section className="xl:col-span-5 bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-bold text-[#21252C] dark:text-white">
            Home Footer Links
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Rename, hide, add, or permanently remove Creator Updates, Support, and Legal links shown in the Home footer.
          </p>
        </div>

        {siteContent.footerLinks.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            All configurable footer links have been removed. Add one below or click Reset Defaults above.
          </div>
        ) : (
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {siteContent.footerLinks.map((link) => {
              const isEditing = editingLinkId === link.id;
              const targetTab = pathToEditorTab(link.path);

              return (
                <div key={link.id} className="p-4 space-y-3">
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label
                            htmlFor={`edit-link-label-${link.id}`}
                            className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                          >
                            Link Label
                          </label>
                          <input
                            id={`edit-link-label-${link.id}`}
                            type="text"
                            value={editLinkLabel}
                            onChange={(e) => setEditLinkLabel(e.target.value)}
                            className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`edit-link-section-${link.id}`}
                            className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                          >
                            Footer Column
                          </label>
                          <select
                            id={`edit-link-section-${link.id}`}
                            value={editLinkSection}
                            onChange={(e) => setEditLinkSection(e.target.value as FooterSection)}
                            className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                          >
                            <option value="marketplace">Marketplace</option>
                            <option value="support">Support</option>
                            <option value="legal">Legal</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor={`edit-link-path-${link.id}`}
                          className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                        >
                          Target Route or URL
                        </label>
                        <input
                          id={`edit-link-path-${link.id}`}
                          type="text"
                          value={editLinkPath}
                          onChange={(e) => setEditLinkPath(e.target.value)}
                          className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                        />
                      </div>
                      {editLinkError && (
                        <p className="text-xs text-red-600 dark:text-red-400">{editLinkError}</p>
                      )}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveLink(link.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingLinkId(null);
                            setEditLinkError('');
                          }}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-sm font-semibold truncate ${
                              link.visible
                                ? 'text-[#21252C] dark:text-white'
                                : 'text-slate-400 line-through'
                            }`}
                          >
                            {link.label}
                          </span>
                          <span className="text-[11px] font-semibold text-[#7A1424] dark:text-[#F8951E]">
                            {SECTION_LABEL[link.section]}
                          </span>
                          <span
                            className={`text-[11px] font-medium ${
                              link.visible
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {link.visible ? 'Visible' : 'Hidden'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                          {link.path}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {targetTab && (
                          <button
                            type="button"
                            onClick={() => setPageTab(targetTab)}
                            aria-label={`Edit page ${link.label}`}
                            className="px-2.5 py-1.5 rounded-lg bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <FileEdit className="w-3.5 h-3.5" />
                            <span>Content</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleLinkVisibility(link)}
                          aria-label={`${link.visible ? 'Hide' : 'Show'} ${link.label}`}
                          title={link.visible ? 'Hide from footer' : 'Show in footer'}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {link.visible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditLink(link)}
                          aria-label={`Edit link ${link.label}`}
                          title="Rename or move link"
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {link.path.startsWith('/') && (
                          <button
                            type="button"
                            onClick={() => onPreviewPath(link.path)}
                            aria-label={`Preview ${link.label}`}
                            title="Preview page"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveLink(link)}
                          aria-label={`Remove link ${link.label}`}
                          title="Remove from footer"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Add Custom Footer Link */}
        <form
          onSubmit={handleAddFooterLink}
          className="p-4 bg-slate-50/80 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-800 space-y-3"
        >
          <p className="text-xs font-bold text-[#21252C] dark:text-white">
            Add Footer Link
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="new-footer-label" className="sr-only">
                New link label
              </label>
              <input
                id="new-footer-label"
                type="text"
                value={newLinkLabel}
                onChange={(e) => setNewLinkLabel(e.target.value)}
                placeholder="Label (e.g. Refund Policy)"
                className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
              />
            </div>
            <div>
              <label htmlFor="new-footer-section" className="sr-only">
                Footer section
              </label>
              <select
                id="new-footer-section"
                value={newLinkSection}
                onChange={(e) => setNewLinkSection(e.target.value as FooterSection)}
                className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
              >
                <option value="support">Support Column</option>
                <option value="legal">Legal Column</option>
                <option value="marketplace">Marketplace Column</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <label htmlFor="new-footer-path" className="sr-only">
              Target route or URL
            </label>
            <input
              id="new-footer-path"
              type="text"
              value={newLinkPath}
              onChange={(e) => setNewLinkPath(e.target.value)}
              placeholder="/faq or https://..."
              className="flex-1 h-9 px-3 rounded-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs font-mono text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
            />
            <button
              type="submit"
              className="h-9 px-3.5 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Link</span>
            </button>
          </div>
          {newLinkError && (
            <p className="text-xs text-red-600 dark:text-red-400">{newLinkError}</p>
          )}
        </form>
      </section>

      {/* Right Column: Page Content & FAQ Editor */}
      <section className="xl:col-span-7 bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#21252C] dark:text-white">
              Page Content &amp; FAQ Editor
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Update copy or manage entries for each footer destination page.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onPreviewPath(activePageMeta.path)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#21252C] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap cursor-pointer"
          >
            <span>Preview {activePageMeta.label}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 flex flex-wrap gap-1.5">
          {PAGE_TABS.map((tab) => {
            const active = pageTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPageTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#7A1424] text-white'
                    : 'bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#7A1424]/40'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-5">
          {pageTab === 'updates' && (
            <form onSubmit={handleSaveUpdatesPage} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-updates-title"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Page Heading
                </label>
                <input
                  id="admin-updates-title"
                  type="text"
                  value={updatesTitle}
                  onChange={(e) => setUpdatesTitle(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                />
              </div>
              <div>
                <label
                  htmlFor="admin-updates-subtitle"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Subtitle
                </label>
                <textarea
                  id="admin-updates-subtitle"
                  rows={2}
                  value={updatesSubtitle}
                  onChange={(e) => setUpdatesSubtitle(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={onOpenPostsTab}
                  className="px-3.5 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Manage Update Posts
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold cursor-pointer"
                >
                  Save Creator Updates
                </button>
              </div>
            </form>
          )}

          {pageTab === 'about' && (
            <form onSubmit={handleSaveAboutPage} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-about-title"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  About Us Heading
                </label>
                <input
                  id="admin-about-title"
                  type="text"
                  value={aboutTitle}
                  onChange={(e) => setAboutTitle(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                />
              </div>
              <div>
                <label
                  htmlFor="admin-about-body"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Page Content (leave a blank line between paragraphs)
                </label>
                <textarea
                  id="admin-about-body"
                  rows={8}
                  value={aboutBody}
                  onChange={(e) => setAboutBody(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white leading-relaxed focus:outline-none focus:border-[#7A1424]"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold cursor-pointer"
                >
                  Save About Us
                </button>
              </div>
            </form>
          )}

          {pageTab === 'contact' && (
            <form onSubmit={handleSaveContactPage} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="admin-contact-title"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Contact Heading
                  </label>
                  <input
                    id="admin-contact-title"
                    type="text"
                    value={contactTitle}
                    onChange={(e) => setContactTitle(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="admin-contact-email"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Support Email
                  </label>
                  <input
                    id="admin-contact-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="admin-contact-subtitle"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Subtitle
                </label>
                <textarea
                  id="admin-contact-subtitle"
                  rows={2}
                  value={contactSubtitle}
                  onChange={(e) => setContactSubtitle(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={onOpenMessagesTab}
                  className="px-3.5 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>View Customer Inquiries</span>
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold cursor-pointer"
                >
                  Save Contact Settings
                </button>
              </div>
            </form>
          )}

          {pageTab === 'faq' && (
            <div className="space-y-6">
              <form onSubmit={handleSaveFaqTitle} className="flex flex-col sm:flex-row gap-2.5 sm:items-end">
                <div className="flex-1">
                  <label
                    htmlFor="admin-faq-title"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    FAQ Page Heading
                  </label>
                  <input
                    id="admin-faq-title"
                    type="text"
                    value={faqTitle}
                    onChange={(e) => setFaqTitle(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                  />
                </div>
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#21252C] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                >
                  Save Heading
                </button>
              </form>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#21252C] dark:text-white">
                    Published Questions ({siteContent.faqs.length})
                  </p>
                </div>

                {siteContent.faqs.length === 0 ? (
                  <div className="p-6 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                    No FAQ questions left. Add a new one below.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {siteContent.faqs.map((faq) => {
                      const isEditing = editingFaqId === faq.id;
                      return (
                        <div
                          key={faq.id}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5"
                        >
                          {isEditing ? (
                            <div className="space-y-2.5">
                              <div>
                                <label
                                  htmlFor={`edit-faq-q-${faq.id}`}
                                  className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                                >
                                  Question
                                </label>
                                <input
                                  id={`edit-faq-q-${faq.id}`}
                                  type="text"
                                  value={editFaqQ}
                                  onChange={(e) => setEditFaqQ(e.target.value)}
                                  className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                                />
                              </div>
                              <div>
                                <label
                                  htmlFor={`edit-faq-a-${faq.id}`}
                                  className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                                >
                                  Answer
                                </label>
                                <textarea
                                  id={`edit-faq-a-${faq.id}`}
                                  rows={3}
                                  value={editFaqA}
                                  onChange={(e) => setEditFaqA(e.target.value)}
                                  className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                                />
                              </div>
                              {editFaqError && (
                                <p className="text-xs text-red-600 dark:text-red-400">{editFaqError}</p>
                              )}
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleSaveFaqItem(faq.id)}
                                  className="px-3 py-1.5 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold cursor-pointer"
                                >
                                  Save FAQ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingFaqId(null);
                                    setEditFaqError('');
                                  }}
                                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 space-y-1">
                                <p className="text-xs font-bold text-[#21252C] dark:text-white flex items-center gap-1.5">
                                  <HelpCircle className="w-3.5 h-3.5 text-[#7A1424] dark:text-[#F8951E] shrink-0" />
                                  <span>{faq.question}</span>
                                </p>
                                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                  {faq.answer}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => startEditFaq(faq)}
                                  aria-label={`Edit FAQ ${faq.question}`}
                                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveFaq(faq)}
                                  aria-label={`Remove FAQ ${faq.question}`}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <form
                onSubmit={handleAddFaq}
                className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <p className="text-xs font-bold text-[#21252C] dark:text-white">
                  Add New FAQ Entry
                </p>
                <div>
                  <label htmlFor="new-faq-question" className="sr-only">
                    New FAQ Question
                  </label>
                  <input
                    id="new-faq-question"
                    type="text"
                    value={newFaqQ}
                    onChange={(e) => setNewFaqQ(e.target.value)}
                    placeholder="Question (e.g. Can I pay via Halotel?)"
                    className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                  />
                </div>
                <div>
                  <label htmlFor="new-faq-answer" className="sr-only">
                    New FAQ Answer
                  </label>
                  <textarea
                    id="new-faq-answer"
                    rows={2}
                    value={newFaqA}
                    onChange={(e) => setNewFaqA(e.target.value)}
                    placeholder="Clear answer for customers..."
                    className="w-full p-2.5 rounded-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                  />
                </div>
                {newFaqError && (
                  <p className="text-xs text-red-600 dark:text-red-400">{newFaqError}</p>
                )}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add FAQ</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {pageTab === 'terms' && (
            <form onSubmit={handleSaveTermsPage} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-terms-title"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Terms Heading
                </label>
                <input
                  id="admin-terms-title"
                  type="text"
                  value={termsTitle}
                  onChange={(e) => setTermsTitle(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                />
              </div>
              <div>
                <label
                  htmlFor="admin-terms-body"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Terms of Service Text (leave a blank line between paragraphs)
                </label>
                <textarea
                  id="admin-terms-body"
                  rows={8}
                  value={termsBody}
                  onChange={(e) => setTermsBody(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white leading-relaxed focus:outline-none focus:border-[#7A1424]"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold cursor-pointer"
                >
                  Save Terms of Service
                </button>
              </div>
            </form>
          )}

          {pageTab === 'privacy' && (
            <form onSubmit={handleSavePrivacyPage} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-privacy-title"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Privacy Policy Heading
                </label>
                <input
                  id="admin-privacy-title"
                  type="text"
                  value={privacyTitle}
                  onChange={(e) => setPrivacyTitle(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                />
              </div>
              <div>
                <label
                  htmlFor="admin-privacy-body"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Privacy Policy Text (leave a blank line between paragraphs)
                </label>
                <textarea
                  id="admin-privacy-body"
                  rows={8}
                  value={privacyBody}
                  onChange={(e) => setPrivacyBody(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white leading-relaxed focus:outline-none focus:border-[#7A1424]"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold cursor-pointer"
                >
                  Save Privacy Policy
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
