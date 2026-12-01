import { ChevronDown, Mail, Send } from 'lucide-react';
import { useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { splitParagraphs } from '../utils/siteContent';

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
  const { notify, siteContent, submitContactMessage } = useMarketplace();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || message.trim().length < 5) {
      notify('Please fill in your name, valid email, and message.', 'error');
      return;
    }
    submitContactMessage({ name, email, message });
    setSent(true);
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
        {siteContent.contactEmail && (
          <p className="mt-1.5 text-xs font-medium text-[#7A1424] dark:text-[#F8951E]">
            Support Email: {siteContent.contactEmail}
          </p>
        )}
      </div>

      {sent ? (
        <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-3">
          <Mail className="w-8 h-8 text-[#7A1424] dark:text-[#F8951E] mx-auto" />
          <h2 className="text-lg font-bold text-[#21252C] dark:text-white">Message Received</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Our East Africa support desk will reply to {email} shortly.
          </p>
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


