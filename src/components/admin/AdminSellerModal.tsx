import { X } from 'lucide-react';
import { useState } from 'react';
import type { Creator, SellerStatus } from '../../types/marketplace';
import { validateAdminSellerForm } from '../../utils/admin';

interface AdminSellerModalProps {
  mode: 'create' | 'edit';
  initialSeller?: Creator;
  initialStatus?: SellerStatus;
  existingHandles?: string[];
  onClose: () => void;
  onSave: (seller: Creator, status: SellerStatus) => void;
}

const BUSINESS_CATEGORIES = [
  'E-books & PDFs',
  'Courses & Coaching',
  'Templates & Design',
  'Software & Automation',
  'Consulting & Services',
  'All Digital Products',
];

export function AdminSellerModal({
  mode,
  initialSeller,
  initialStatus = 'approved',
  existingHandles = [],
  onClose,
  onSave,
}: AdminSellerModalProps) {
  const [name, setName] = useState(initialSeller?.name ?? '');
  const [handle, setHandle] = useState(initialSeller?.handle ?? '');
  const [tagline, setTagline] = useState(initialSeller?.tagline ?? '');
  const [businessCategory, setBusinessCategory] = useState(
    initialSeller?.businessCategory ?? 'All Digital Products'
  );
  const [email, setEmail] = useState(initialSeller?.email ?? '');
  const [phone, setPhone] = useState(initialSeller?.phone ?? '');
  const [bio, setBio] = useState(initialSeller?.bio ?? '');
  const [accentColor, setAccentColor] = useState(initialSeller?.accentColor ?? '#7A1424');
  const [verified, setVerified] = useState(initialSeller?.verified ?? true);
  const [status, setStatus] = useState<SellerStatus>(initialStatus);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateAdminSellerForm({
      name,
      handle: initialSeller?.handle ?? handle,
      email,
      mode,
      existingHandles,
    });
    if (!validation.valid) {
      setError(validation.error ?? 'Check your seller details.');
      return;
    }

    const words = name.trim().split(/\s+/);
    const initials =
      words.length >= 2
        ? `${words[0][0]}${words[1][0]}`.toUpperCase()
        : name.trim().slice(0, 2).toUpperCase();

    const seller: Creator = {
      handle: validation.cleanHandle,
      name: name.trim(),
      tagline: tagline.trim() || 'East African Digital Business Seller',
      bio: bio.trim() || 'Verified creator selling digital products and services on Ibnstore.',
      initials: initialSeller?.initials ?? initials,
      accentColor,
      verified,
      followersCount: initialSeller?.followersCount ?? 0,
      initialStatus: status,
      businessCategory,
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
    };

    onSave(seller, status);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-seller-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden my-auto">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <h2
            id="admin-seller-modal-title"
            className="text-lg font-bold text-[#21252C] dark:text-white"
          >
            {mode === 'create' ? 'Add Business Seller' : 'Edit Business Seller'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close seller editor"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="admin-seller-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Business / Seller Name
              </label>
              <input
                id="admin-seller-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                placeholder="Kiongozi Tech Labs"
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-seller-handle"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Handle (@username)
              </label>
              <input
                id="admin-seller-handle"
                type="text"
                disabled={mode === 'edit'}
                value={handle}
                onChange={(e) => {
                  setHandle(e.target.value);
                  setError('');
                }}
                placeholder="kiongozitech"
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white disabled:opacity-60 focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="admin-seller-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Business Email (optional)
              </label>
              <input
                id="admin-seller-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="seller@business.tz"
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-seller-phone"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Mobile Money / Phone (optional)
              </label>
              <input
                id="admin-seller-phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0712345678"
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="admin-seller-tagline"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Business Tagline / Niche
              </label>
              <input
                id="admin-seller-tagline"
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Notion Templates & Swahili E-books"
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-seller-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Business Category
              </label>
              <select
                id="admin-seller-category"
                value={businessCategory}
                onChange={(e) => setBusinessCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                {BUSINESS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-seller-bio"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Business Bio / Description
            </label>
            <textarea
              id="admin-seller-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Describe what digital products or services this seller offers..."
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="admin-seller-status"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Account Status
              </label>
              <select
                id="admin-seller-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as SellerStatus)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                <option value="approved">Approved</option>
                <option value="pending">Pending Review</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="admin-seller-color"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Avatar Accent
              </label>
              <select
                id="admin-seller-color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                <option value="#7A1424">Ibnstore Maroon</option>
                <option value="#F8951E">Logo Amber</option>
                <option value="#047857">Emerald</option>
                <option value="#DC2626">Crimson</option>
                <option value="#7C3AED">Violet</option>
              </select>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
              className="rounded border-slate-300 text-[#7A1424] focus:ring-[#7A1424]"
            />
            <span>Show Verified Business Badge on storefront</span>
          </label>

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
              {mode === 'create' ? 'Add Seller' : 'Save Seller'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
