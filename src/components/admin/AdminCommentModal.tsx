import { X } from 'lucide-react';
import { useState } from 'react';
import type { Product, ProductComment } from '../../types/marketplace';

interface AdminCommentModalProps {
  mode: 'create' | 'edit';
  products: Product[];
  initialProductId?: string;
  initialComment?: ProductComment;
  onClose: () => void;
  onSave: (params: {
    productId: string;
    commentId?: string;
    author: string;
    body: string;
    likes: number;
  }) => void;
}

export function AdminCommentModal({
  mode,
  products,
  initialProductId,
  initialComment,
  onClose,
  onSave,
}: AdminCommentModalProps) {
  const [productId, setProductId] = useState(initialProductId ?? products[0]?.id ?? '');
  const [author, setAuthor] = useState(initialComment?.author ?? 'Ibn rashidy');
  const [body, setBody] = useState(initialComment?.body ?? '');
  const [likes, setLikes] = useState(String(initialComment?.likes ?? 0));
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || body.trim().length < 2) {
      setError('Select a product and enter comment text.');
      return;
    }
    onSave({
      productId,
      commentId: initialComment?.id,
      author: author.trim() || 'Ibn rashidy',
      body: body.trim(),
      likes: Number(likes) || 0,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-comment-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <h2
            id="admin-comment-modal-title"
            className="text-lg font-bold text-[#21252C] dark:text-white"
          >
            {mode === 'create' ? 'Add Product Comment' : 'Edit Product Comment'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comment editor"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="admin-comment-product"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Product Listing
            </label>
            <select
              id="admin-comment-product"
              disabled={mode === 'edit'}
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white disabled:opacity-60 focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="admin-comment-author"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Author Name
              </label>
              <input
                id="admin-comment-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>
            {mode === 'edit' && (
              <div>
                <label
                  htmlFor="admin-comment-likes"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Likes
                </label>
                <input
                  id="admin-comment-likes"
                  type="number"
                  min={0}
                  value={likes}
                  onChange={(e) => setLikes(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                />
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="admin-comment-body"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Comment Message
            </label>
            <textarea
              id="admin-comment-body"
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write official verification notice or buyer discussion post..."
              className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold cursor-pointer"
            >
              {mode === 'create' ? 'Post Comment' : 'Save Comment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
