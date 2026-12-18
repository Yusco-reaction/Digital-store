import { ChevronDown, ExternalLink, Mail, MessageCircle, Phone, Send } from 'lucide-react';
import { useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { isSafeHttpUrl, sanitizeMailtoEmail } from '../utils/security';
import {
  buildTelHref,
  buildWhatsAppHref,
  getVisibleSocialLinks,
  splitParagraphs,
} from '../utils/siteContent';

export function AboutPage() {
  const { siteContent } = useMarketplace();
  const paragraphs = splitParagraphs(siteContent.aboutBody);

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="text-3xl font-bold text-[#21252C] dark:text-white">
        {siteContent.aboutTitle}
      </h1>
      <div className="space-y-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
        {paragraphs.length === 0 ? (
          <p className="text-slate-500 dark:text-slate-400">
            Store information is currently being updated.
          </p>
        ) : (
          paragraphs.map((text, idx) => <p key={idx}>{text}</p>)
        )}
      </div>
    </main>
  );
}

export function FaqPage() {
  const { siteContent } = useMarketplace();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="text-3xl font-bold text-[#21252C] dark:text-white">
        {siteContent.faqTitle}
      </h1>
      {siteContent.faqs.length === 0 ? (
        <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No FAQ entries published right now.
        </div>
      ) : (
        <div className="space-y-3">
          {siteContent.faqs.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 text-sm font-semibold text-[#21252C] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </h3>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}

export function ContactPage() {
  const { notify, siteContent, submitContactMessage, user, setAdminChatOpen, navigate } =
    useMarketplace();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const telHref = buildTelHref(siteContent.supportPhone);
  const whatsappHref = buildWhatsAppHref(siteContent.whatsappNumber);
  const visibleSocial = getVisibleSocialLinks(siteContent.socialLinks).filter((social) =>
    isSafeHttpUrl(social.url)
  );
  const safeContactEmail = sanitizeMailtoEmail(siteContent.contactEmail);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || message.trim().length < 5) {
      notify('Please fill in your name, valid email, and message.', 'error');
      return;
    }
    submitContactMessage({ name, email, message });
    setSent(true);
    setMessage('');
    notify('Message sent to Ibnstore Support', 'success');
  };

  return (
    <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#21252C] dark:text-white">
          {siteContent.contactTitle}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {siteContent.contactSubtitle}
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {safeContactEmail && (
            <a
              href={`mailto:${safeContactEmail}`}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] inline-flex items-center gap-2 hover:border-[#7A1424]/40 transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{safeContactEmail}</span>
            </a>
          )}
          {telHref && (
            <a
              href={telHref}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs font-semibold text-[#21252C] dark:text-white inline-flex items-center gap-2 hover:border-[#7A1424]/40 transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-[#7A1424] dark:text-[#F8951E]" />
              <span>{siteContent.supportPhone}</span>
            </a>
          )}
          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-2 hover:border-emerald-400 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp {siteContent.whatsappNumber}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
        {visibleSocial.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-[#21252C] dark:text-slate-200">Social:</span>
            {visibleSocial.map((social) => (
              <a
                key={social.id}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#7A1424] dark:text-[#F8951E] hover:underline"
              >
                <span>{social.label}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            ))}
          </div>
        )}
      </div>

      {sent ? (
        <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-4">
          <Mail className="w-8 h-8 text-[#7A1424] dark:text-[#F8951E] mx-auto" />
          <h2 className="text-lg font-bold text-[#21252C] dark:text-white">Message Sent to Admin</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Your message is now in the Admin Dashboard inbox. Replies will be sent to {email}.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {user && (
              <button
                type="button"
                onClick={() => setAdminChatOpen(true)}
                className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold cursor-pointer"
              >
                Open Live Chat
              </button>
            )}
            <button
              type="button"
              onClick={() => setSent(false)}
              className="px-4 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#21252C] dark:text-white cursor-pointer"
            >
              Send Another Message
            </button>
            <button
              type="button"
              onClick={() => navigate('/more')}
              className="px-4 py-2 rounded-[10px] text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline cursor-pointer"
            >
              Back to More
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <div>
            <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Your Name
            </label>
            <input
              id="contact-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Baraka Mwangi"
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            />
          </div>
          <div>
            <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              id="contact-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            />
          </div>
          <div>
            <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Message
            </label>
            <textarea
              id="contact-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can we help?"
              className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Send Message</span>
          </button>
        </form>
      )}
    </main>
  );
}

export function TermsPage() {
  const { siteContent } = useMarketplace();
  const paragraphs = splitParagraphs(siteContent.termsBody);

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-5">
      <h1 className="text-3xl font-bold text-[#21252C] dark:text-white">
        {siteContent.termsTitle}
      </h1>
      <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        {paragraphs.length === 0 ? (
          <p className="text-slate-500 dark:text-slate-400">
            Terms of service details are not currently published.
          </p>
        ) : (
          paragraphs.map((text, idx) => <p key={idx}>{text}</p>)
        )}
      </div>
    </main>
  );
}

export function PrivacyPage() {
  const { siteContent } = useMarketplace();
  const paragraphs = splitParagraphs(siteContent.privacyBody);

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-5">
      <h1 className="text-3xl font-bold text-[#21252C] dark:text-white">
        {siteContent.privacyTitle}
      </h1>
      <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        {paragraphs.length === 0 ? (
          <p className="text-slate-500 dark:text-slate-400">
            Privacy policy details are not currently published.
          </p>
        ) : (
          paragraphs.map((text, idx) => <p key={idx}>{text}</p>)
        )}
      </div>
    </main>
  );
}

export function UpdatesPage() {
  const { posts, navigate, siteContent } = useMarketplace();

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#21252C] dark:text-white">
          {siteContent.updatesTitle}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {siteContent.updatesSubtitle}
        </p>
      </div>

      {posts.length === 0 ? (
        <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No published posts available right now.
        </div>
      ) : (
        <div className="space-y-5">
          {posts.map((post) => (
            <article
              key={post.id}
              className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-[#7A1424] dark:text-[#F8951E]">
                  {post.category}
                </span>
                <span aria-hidden="true">·</span>
                <span>{post.authorName}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={post.publishedAt} className="font-mono tabular-nums">
                  {post.publishedAt}
                </time>
                {post.pinned && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#D97706] dark:text-[#F8951E]">
                      Featured
                    </span>
                  </>
                )}
              </div>

              <h2 className="text-xl font-bold text-[#21252C] dark:text-white">{post.title}</h2>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                {post.excerpt}
              </p>
              <div className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line">
                {post.body}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/creator/${post.authorHandle === 'admin' ? 'ibnrashidy' : post.authorHandle}`
                    )
                  }
                  className="text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline cursor-pointer"
                >
                  Visit {post.authorName} storefront
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}


