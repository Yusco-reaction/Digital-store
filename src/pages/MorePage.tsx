import {
  BookOpen,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  Info,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  Video,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { useMarketplace } from '../context/MarketplaceContext';
import type { SocialPlatform } from '../types/marketplace';
import { countUnreadAdminRepliesForUser } from '../utils/account';
import { isSafeHttpUrl, isSafeNavigationPath, sanitizeMailtoEmail } from '../utils/security';
import {
  buildTelHref,
  buildWhatsAppHref,
  getVisibleFooterLinksBySection,
  getVisibleSocialLinks,
} from '../utils/siteContent';

function SocialPlatformIcon({ platform }: { platform: SocialPlatform }) {
  switch (platform) {
    case 'instagram':
      return <Sparkles className="w-4 h-4" />;
    case 'youtube':
      return <Video className="w-4 h-4" />;
    case 'tiktok':
      return <Sparkles className="w-4 h-4" />;
    case 'telegram':
      return <Send className="w-4 h-4" />;
    case 'facebook':
    case 'x':
    case 'website':
    default:
      return <Globe className="w-4 h-4" />;
  }
}

function formatSocialDisplayHandle(url: string): string {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/^\/+|\/+$/g, '');
    return path ? `${parsed.hostname.replace(/^www\./, '')}/${path}` : parsed.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function MorePage() {
  const {
    navigate,
    user,
    siteContent,
    adminSettings,
    setAdminChatOpen,
    unlockedIds,
    directMessages,
    sendDirectMessage,
    submitContactMessage,
    markThreadRead,
    notify,
  } = useMarketplace();

  const [quickDraft, setQuickDraft] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestBody, setGuestBody] = useState('');
  const [lastGuestSentEmail, setLastGuestSentEmail] = useState<string | null>(null);
  const messagePanelRef = useRef<HTMLDivElement | null>(null);
  const quickInputRef = useRef<HTMLInputElement | null>(null);

  const activeEmail = user?.email ?? lastGuestSentEmail ?? null;

  const userThreadMessages = useMemo(() => {
    if (!activeEmail) return [];
    const target = activeEmail.toLowerCase();
    return directMessages
      .filter((m) => m.userEmail.toLowerCase() === target)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }, [directMessages, activeEmail]);

  const unreadAdminCount = useMemo(
    () => countUnreadAdminRepliesForUser(directMessages, user?.email),
    [directMessages, user?.email]
  );

  useEffect(() => {
    if (user && unreadAdminCount > 0) {
      // Keep badge visible until they open chat or send a reply, or let button action mark read
    }
  }, [user, unreadAdminCount]);

  const marketplaceExtraLinks = getVisibleFooterLinksBySection(
    siteContent.footerLinks,
    'marketplace'
  ).filter((link) => isSafeNavigationPath(link.path));
  const supportLinks = getVisibleFooterLinksBySection(siteContent.footerLinks, 'support').filter(
    (link) => isSafeNavigationPath(link.path)
  );
  const legalLinks = getVisibleFooterLinksBySection(siteContent.footerLinks, 'legal').filter(
    (link) => isSafeNavigationPath(link.path)
  );
  const visibleSocialLinks = getVisibleSocialLinks(siteContent.socialLinks).filter((social) =>
    isSafeHttpUrl(social.url)
  );

  const telHref = buildTelHref(siteContent.supportPhone);
  const whatsappHref = buildWhatsAppHref(siteContent.whatsappNumber);
  const safeContactEmail = sanitizeMailtoEmail(siteContent.contactEmail);

  const handleRouteNav = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    if (isSafeHttpUrl(path)) {
      window.location.assign(path);
      return;
    }
    if (isSafeNavigationPath(path) && path.startsWith('/')) {
      navigate(path);
    }
  };

  const handleOpenAdminChat = () => {
    if (user) {
      markThreadRead(user.email, 'user');
      setAdminChatOpen(true);
    } else {
      messagePanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      quickInputRef.current?.focus();
    }
  };

  const handleQuickSignedInSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !quickDraft.trim()) return;
    sendDirectMessage(quickDraft);
    markThreadRead(user.email, 'user');
    setQuickDraft('');
  };

  const handleGuestMessageSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !guestEmail.includes('@') || guestBody.trim().length < 3) {
      notify('Enter your name, valid email, and message (at least 3 characters).', 'error');
      return;
    }
    submitContactMessage({
      name: guestName,
      email: guestEmail,
      message: guestBody,
    });
    setLastGuestSentEmail(guestEmail.trim());
    setGuestBody('');
    notify(`Message sent to ${adminSettings.displayName} Admin Inbox`, 'success');
  };

  const getDirectoryIcon = (path: string) => {
    if (path === '/updates') return <FileText className="w-4 h-4 text-[#7A1424] dark:text-[#F8951E]" />;
    if (path === '/about') return <Info className="w-4 h-4 text-[#7A1424] dark:text-[#F8951E]" />;
    if (path === '/contact') return <Mail className="w-4 h-4 text-[#7A1424] dark:text-[#F8951E]" />;
    if (path === '/faq') return <HelpCircle className="w-4 h-4 text-[#7A1424] dark:text-[#F8951E]" />;
    if (path === '/terms' || path === '/privacy') {
      return <ShieldCheck className="w-4 h-4 text-[#7A1424] dark:text-[#F8951E]" />;
    }
    return <Globe className="w-4 h-4 text-[#7A1424] dark:text-[#F8951E]" />;
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      {/* Top Identity & Quick Actions */}
      <section className="bg-white dark:bg-[#151B26] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <a href="/store" onClick={(e) => handleRouteNav(e, '/store')} className="inline-block">
              <BrandLogo />
            </a>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#21252C] dark:text-white">
              {siteContent.moreTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {siteContent.moreSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/browse')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Compass className="w-4 h-4 text-[#F8951E]" />
              <span>Browse Marketplace</span>
            </button>
            <button
              type="button"
              onClick={() => navigate(user ? '/library' : '/auth?mode=signin&next=%2Flibrary')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-slate-200/80 dark:hover:bg-slate-800 text-[#21252C] dark:text-white border border-slate-200/80 dark:border-slate-700 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#7A1424] dark:text-[#F8951E]" />
              <span>{user ? `My Library (${unlockedIds.length})` : 'Sign In for Library'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Admin Help Desk & Contact Details */}
      <section
        aria-labelledby="admin-help-heading"
        className="bg-white dark:bg-[#151B26] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-5">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#7A1424] dark:text-[#F8951E]">
              Admin Support Desk · {adminSettings.displayName}
            </p>
            <h2
              id="admin-help-heading"
              className="text-xl sm:text-2xl font-bold text-[#21252C] dark:text-white"
            >
              Need Help? Contact Admin Directly
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {adminSettings.supportBio}
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-1 text-xs text-slate-600 dark:text-slate-300 shrink-0">
            {siteContent.supportHours && (
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Clock className="w-3.5 h-3.5 text-[#7A1424] dark:text-[#F8951E]" />
                <span>{siteContent.supportHours}</span>
              </span>
            )}
            {siteContent.supportLocation && (
              <span className="inline-flex items-center gap-1.5 font-medium">
                <MapPin className="w-3.5 h-3.5 text-[#7A1424] dark:text-[#F8951E]" />
                <span>{siteContent.supportLocation}</span>
              </span>
            )}
          </div>
        </div>

        {/* Direct Contact Channels */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="group min-h-[76px] p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/90 dark:border-emerald-900/60 hover:border-emerald-400 dark:hover:border-emerald-700 transition-colors flex items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    WhatsApp Admin
                  </p>
                  <p className="text-[13px] sm:text-sm font-bold text-[#21252C] dark:text-white truncate tabular-nums">
                    {siteContent.whatsappNumber}
                  </p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0 group-hover:translate-x-0.5 transition-transform" />
            </a>
          )}

          {telHref && (
            <a
              href={telHref}
              className="group min-h-[76px] p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-[#7A1424]/50 dark:hover:border-[#F8951E]/50 transition-colors flex items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#7A1424] text-white flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Call Support
                  </p>
                  <p className="text-[13px] sm:text-sm font-bold text-[#21252C] dark:text-white truncate tabular-nums">
                    {siteContent.supportPhone}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 group-hover:text-[#7A1424] dark:group-hover:text-[#F8951E]" />
            </a>
          )}

          {safeContactEmail && (
            <a
              href={`mailto:${safeContactEmail}`}
              className="group min-h-[76px] p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-[#7A1424]/50 dark:hover:border-[#F8951E]/50 transition-colors flex items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-[#9A5200] dark:text-[#F8951E] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Support Email
                  </p>
                  <p className="text-[13px] font-bold text-[#21252C] dark:text-white truncate">
                    {safeContactEmail}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 group-hover:text-[#7A1424] dark:group-hover:text-[#F8951E]" />
            </a>
          )}

          <button
            type="button"
            onClick={handleOpenAdminChat}
            className="group min-h-[76px] p-3.5 rounded-xl bg-[#7A1424]/5 dark:bg-[#F8951E]/10 border border-[#7A1424]/25 dark:border-[#F8951E]/30 hover:bg-[#7A1424]/10 dark:hover:bg-[#F8951E]/15 transition-colors flex items-center justify-between gap-2.5 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#7A1424] dark:bg-[#F8951E] text-white dark:text-[#151B26] flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#7A1424] dark:text-[#F8951E]">
                  {unreadAdminCount > 0
                    ? `In-App Chat · ${unreadAdminCount} new`
                    : 'In-App Live Chat'}
                </p>
                <p className="text-[13px] sm:text-sm font-bold text-[#21252C] dark:text-white truncate">
                  {user ? `Chat with ${adminSettings.displayName}` : 'Message Admin Now'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#7A1424] dark:text-[#F8951E] shrink-0" />
          </button>
        </div>

        {/* Live Direct Communication Box Synced With Admin Dashboard */}
        <div
          ref={messagePanelRef}
          className="rounded-xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#21252C] dark:text-white">
                Direct Communication with {adminSettings.displayName} (Admin Dashboard)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Messages sent here go straight to the Admin Dashboard inbox, and Admin replies appear here in real time.
              </p>
            </div>
            {user && (
              <button
                type="button"
                onClick={handleOpenAdminChat}
                className="px-3 py-1.5 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>
                  Open Full Chat{unreadAdminCount > 0 ? ` (${unreadAdminCount})` : ''}
                </span>
              </button>
            )}
          </div>

          {userThreadMessages.length > 0 && (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {userThreadMessages.slice(-4).map((msg) => {
                const isAdmin = msg.sender === 'admin';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isAdmin ? 'items-start' : 'items-end'}`}
                  >
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5 px-1">
                      {isAdmin ? `${adminSettings.displayName} (Admin)` : user?.name ?? guestName ?? 'You'}
                    </span>
                    <div
                      className={`max-w-[85%] px-3.5 py-2 rounded-xl text-xs sm:text-sm leading-relaxed ${
                        isAdmin
                          ? 'bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-700 text-[#21252C] dark:text-white'
                          : 'bg-[#7A1424] text-white'
                      }`}
                    >
                      {msg.body}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {user ? (
            <form onSubmit={handleQuickSignedInSend} className="flex flex-col sm:flex-row gap-2.5">
              <label htmlFor="more-quick-admin-msg" className="sr-only">
                Write a direct message to Admin
              </label>
              <input
                ref={quickInputRef}
                id="more-quick-admin-msg"
                type="text"
                value={quickDraft}
                onChange={(e) => setQuickDraft(e.target.value)}
                placeholder={`Write directly to Admin ${adminSettings.displayName}...`}
                className="flex-1 h-10 px-3.5 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
              <button
                type="submit"
                disabled={!quickDraft.trim()}
                className="h-10 px-4 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] disabled:opacity-45 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send to Admin</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleGuestMessageSend} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="more-guest-name" className="sr-only">
                    Your Name
                  </label>
                  <input
                    id="more-guest-name"
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Your Name"
                    className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                  />
                </div>
                <div>
                  <label htmlFor="more-guest-email" className="sr-only">
                    Your Email
                  </label>
                  <input
                    id="more-guest-email"
                    type="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="Your Email (e.g. you@example.com)"
                    className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                  />
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <label htmlFor="more-guest-message" className="sr-only">
                  Message to Admin
                </label>
                <input
                  ref={quickInputRef}
                  id="more-guest-message"
                  type="text"
                  value={guestBody}
                  onChange={(e) => setGuestBody(e.target.value)}
                  placeholder={`Ask Admin ${adminSettings.displayName} anything...`}
                  className="flex-1 h-10 px-3.5 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send to Admin</span>
                </button>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Want live two-way reply notifications?{' '}
                <button
                  type="button"
                  onClick={() => navigate('/auth?mode=signin&next=%2Fmore')}
                  className="font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline cursor-pointer"
                >
                  Sign in to your account
                </button>
                .
              </p>
            </form>
          )}
        </div>

        {/* Social Media Channels */}
        {visibleSocialLinks.length > 0 && (
          <div className="pt-2 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#21252C] dark:text-white">
                Follow Ibnstore &amp; Admin Channels
              </h3>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline cursor-pointer"
              >
                Open full Contact form &rarr;
              </button>
            </div>

            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {visibleSocialLinks.map((social) => (
                <a
                  key={social.id}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[52px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-[#7A1424]/50 dark:hover:border-[#F8951E]/50 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] flex items-center justify-center shrink-0">
                      <SocialPlatformIcon platform={social.platform} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#21252C] dark:text-white truncate">
                        {social.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {formatSocialDisplayHandle(social.url)}
                      </p>
                    </div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Complete Footer Directory: Marketplace, Support & Legal */}
      <section aria-label="Store directory" className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Marketplace Column */}
        <div className="bg-white dark:bg-[#151B26] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-bold text-[#21252C] dark:text-white">Marketplace</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Products, categories, and seller tools
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <a
              href="/browse"
              onClick={(e) => handleRouteNav(e, '/browse')}
              className="min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium text-[#21252C] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between gap-2 transition-colors"
            >
              <span className="inline-flex items-center gap-2.5">
                <Compass className="w-4 h-4 text-[#7A1424] dark:text-[#F8951E]" />
                <span>Browse Products</span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </a>
            <a
              href="/browse"
              onClick={(e) => handleRouteNav(e, '/browse')}
              className="min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium text-[#21252C] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between gap-2 transition-colors"
            >
              <span className="inline-flex items-center gap-2.5">
                <Tag className="w-4 h-4 text-[#7A1424] dark:text-[#F8951E]" />
                <span>Categories</span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </a>
            <button
              type="button"
              onClick={() => navigate(user ? '/sell' : '/auth?mode=signup&next=%2Fsell')}
              className="min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium text-[#21252C] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between gap-2 transition-colors text-left cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <Store className="w-4 h-4 text-[#7A1424] dark:text-[#F8951E]" />
                <span>Become a Seller</span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            {marketplaceExtraLinks.map((link) => (
              <a
                key={link.id}
                href={link.path}
                onClick={(e) => handleRouteNav(e, link.path)}
                className="min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium text-[#21252C] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between gap-2 transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  {getDirectoryIcon(link.path)}
                  <span>{link.label}</span>
                </span>
                {link.path.startsWith('http') ? (
                  <ExternalLink className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                )}
              </a>
            ))}
          </div>
        </div>

        {/* Support Column */}
        <div className="bg-white dark:bg-[#151B26] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-bold text-[#21252C] dark:text-white">Support</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Help center, store overview, and inquiries
            </p>
          </div>
          {supportLinks.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-2">
              No support links currently configured.
            </p>
          ) : (
            <div className="flex flex-col gap-1">
              {supportLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.path}
                  onClick={(e) => handleRouteNav(e, link.path)}
                  className="min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium text-[#21252C] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    {getDirectoryIcon(link.path)}
                    <span>{link.label}</span>
                  </span>
                  {link.path.startsWith('http') ? (
                    <ExternalLink className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  )}
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Legal Column */}
        <div className="bg-white dark:bg-[#151B26] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-bold text-[#21252C] dark:text-white">Legal</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Marketplace rules, terms, and privacy
            </p>
          </div>
          {legalLinks.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-2">
              No legal documents currently linked.
            </p>
          ) : (
            <div className="flex flex-col gap-1">
              {legalLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.path}
                  onClick={(e) => handleRouteNav(e, link.path)}
                  className="min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium text-[#21252C] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    {getDirectoryIcon(link.path)}
                    <span>{link.label}</span>
                  </span>
                  {link.path.startsWith('http') ? (
                    <ExternalLink className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  )}
                </a>
              ))}
            </div>
          )}
        </div>
      </section>

      <p className="pt-2 pb-2 text-center text-xs text-slate-500 dark:text-slate-400">
        &copy; 2026 Ibnstore. All rights reserved.
      </p>
    </main>
  );
}
