import { X } from 'lucide-react';
import { useState } from 'react';
import type { Creator, MarketplacePost, PostCategory, PostStatus } from '../../types/marketplace';
import { ADMIN_DISPLAY_NAME, validateAdminPostForm } from '../../utils/admin';

interface AdminPostModalProps {
  mode: 'create' | 'edit';
  initialPost?: MarketplacePost;
  creators: Creator[];
  onClose: () => void;
  onSave: (post: MarketplacePost) => void;
}

const POST_CATEGORIES: PostCategory[] = [
  'Announcement',
  'Creator Guide',
  'Promotion',
  'Community',
];

export function AdminPostModal({
  mode,
  initialPost,
  creators,
  onClose,
  onSave,
}: AdminPostModalProps) {
  const [title, setTitle] = useState(initialPost?.title ?? '');
  const [category, setCategory] = useState<PostCategory>(initialPost?.category ?? 'Announcement');
  const [authorHandle, setAuthorHandle] = useState(initialPost?.authorHandle ?? 'admin');
  const [status, setStatus] = useState<PostStatus>(initialPost?.status ?? 'published');
  const [pinned, setPinned] = useState(Boolean(initialPost?.pinned));
  const [excerpt, setExcerpt] = useState(initialPost?.excerpt ?? '');
  const [body, setBody] = useState(initialPost?.body ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateAdminPostForm({ title, excerpt, body });
    if (!validation.valid) {
      setErrors(validation.errors as Record<string, string>);
      return;
    }

    const authorName =
      authorHandle === 'admin'
        ? ADMIN_DISPLAY_NAME
        : creators.find((c) => c.handle === authorHandle)?.name ?? authorHandle;
    const today = new Date().toISOString().slice(0, 10);

    const savedPost: MarketplacePost = {
      id: initialPost?.id ?? `post-${Date.now().toString(36)}`,
      title: title.trim(),
      category,
      authorHandle,
      authorName,
      excerpt: excerpt.trim(),
      body: body.trim(),
      status,
      pinned,
      publishedAt: initialPost?.publishedAt ?? today,
      updatedAt: today,
    };

    onSave(savedPost);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-post-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl">
        <div className="sticky top-0 z-10 px-6 py-4 bg-white dark:bg-[#151B26] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2
              id="admin-post-modal-title"
              className="text-lg font-bold text-[#21252C] dark:text-white"
            >
              {mode === 'create' ? 'Create New Post' : 'Edit Marketplace Post'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Published posts appear on Creator Updates and creator storefronts.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close post editor"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="admin-post-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Post Title
            </label>
            <input
              id="admin-post-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. M-Pesa Merchant Fee Update for Tanzanian Creators"
              className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            />
            {errors.title && (
              <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.title}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="admin-post-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Category
              </label>
              <select
                id="admin-post-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as PostCategory)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                {POST_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="admin-post-author"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Author
              </label>
              <select
                id="admin-post-author"
                value={authorHandle}
                onChange={(e) => setAuthorHandle(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                <option value="admin">{ADMIN_DISPLAY_NAME} (Ibnstore Admin)</option>
                {creators.map((c) => (
                  <option key={c.handle} value={c.handle}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="admin-post-status"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Status
              </label>
              <select
                id="admin-post-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as PostStatus)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="hidden">Hidden</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-post-excerpt"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Excerpt / Summary
            </label>
            <input
              id="admin-post-excerpt"
              type="text"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="One-line summary shown in post listings..."
              className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            />
            {errors.excerpt && (
              <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.excerpt}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="admin-post-body"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Full Post Content
            </label>
            <textarea
              id="admin-post-body"
              rows={6}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write the full announcement, guide, or creator spotlight..."
              className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            />
            {errors.body && (
              <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.body}
              </p>
            )}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="rounded border-slate-300 text-[#7A1424] focus:ring-[#7A1424]"
            />
            <span>Pin this post to top of Creator Updates</span>
          </label>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              {mode === 'create' ? 'Publish Post' : 'Save Post Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
