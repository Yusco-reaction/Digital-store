import { ExternalLink, FileUp, ImagePlus, Link2, Plus, Trash2, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { isSupabaseConfigured } from '../../lib/supabase';
import { uploadCoverImage, uploadProductFile } from '../../services/supabaseData';
import type {
  Creator,
  DeliveredFile,
  ListingKind,
  ListingStatus,
  PopularRank,
  Product,
  ProductCategory,
} from '../../types/marketplace';
import {
  extractFileFormat,
  formatFileSize,
  validateAdminProductForm,
  validateDeliveryConfig,
} from '../../utils/admin';
import {
  isServiceListingKind,
  LISTING_KIND_OPTIONS,
  MARKETPLACE_CATEGORIES,
  normalizeCategoryName,
  POPULAR_RANK_OPTIONS,
} from '../../utils/marketplace';
import {
  generateSecureId,
  validateImageUploadFile,
  validateProductUploadFile,
} from '../../utils/security';

interface AdminProductModalProps {
  mode: 'create' | 'edit';
  initialProduct?: Product;
  initialStatus?: ListingStatus;
  creators: Creator[];
  categories?: string[];
  onAddCategory?: (name: string) => Promise<{ valid: boolean; error?: string }>;
  onClose: () => void;
  onSave: (product: Product, status: ListingStatus) => void;
}

const COVER_PALETTES = [
  { label: 'Ibnstore Maroon', bgFrom: '#FFF7ED', bgTo: '#FDE8EA', accent: '#7A1424' },
  { label: 'Maroon & Gold', bgFrom: '#5E0E1B', bgTo: '#2B060C', accent: '#F8951E' },
  { label: 'Emerald Mint', bgFrom: '#ECFDF5', bgTo: '#D1FAE5', accent: '#047857' },
  { label: 'Warm Amber', bgFrom: '#FFFBEB', bgTo: '#FEF3C7', accent: '#D97706' },
  { label: 'Crimson Studio', bgFrom: '#FEF2F2', bgTo: '#FEE2E2', accent: '#DC2626' },
];

export function AdminProductModal({
  mode,
  initialProduct,
  initialStatus = 'active',
  creators,
  categories,
  onAddCategory,
  onClose,
  onSave,
}: AdminProductModalProps) {
  const initialPricingMode: 'paid' | 'free' | 'negotiable' = initialProduct
    ? initialProduct.negotiable
      ? 'negotiable'
      : initialProduct.isFree || initialProduct.priceTzs === 0 || initialProduct.priceTzs === null
        ? 'free'
        : 'paid'
    : 'paid';

  const baseCategories =
    categories && categories.length > 0 ? categories : MARKETPLACE_CATEGORIES;

  const [title, setTitle] = useState(initialProduct?.title ?? '');
  const [creatorHandle, setCreatorHandle] = useState(
    initialProduct?.creatorHandle ?? creators[0]?.handle ?? 'ubunifupocket'
  );
  const [category, setCategory] = useState<ProductCategory>(
    initialProduct?.category ?? baseCategories[0] ?? 'E-books & PDFs'
  );
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryDraft, setNewCategoryDraft] = useState('');
  const [newCategoryError, setNewCategoryError] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);
  const [localAddedCategories, setLocalAddedCategories] = useState<string[]>([]);
  const [kind, setKind] = useState<ListingKind>(initialProduct?.kind ?? 'product');
  const [pricingMode, setPricingMode] = useState<'paid' | 'free' | 'negotiable'>(initialPricingMode);
  const [priceTzsInput, setPriceTzsInput] = useState(
    initialProduct?.priceTzs ? String(initialProduct.priceTzs) : '10000'
  );
  const [status, setStatus] = useState<ListingStatus>(initialStatus);
  const [ctaLabel, setCtaLabel] = useState(initialProduct?.ctaLabel ?? 'Buy Now');
  const [trendingRank, setTrendingRank] = useState<string>(
    initialProduct?.trendingRank ? String(initialProduct.trendingRank) : 'none'
  );
  const [shortDescription, setShortDescription] = useState(
    initialProduct?.shortDescription ?? ''
  );
  const [fullDescription, setFullDescription] = useState(
    initialProduct?.fullDescription ?? ''
  );
  const [fileInfo, setFileInfo] = useState(
    initialProduct?.fileInfo ?? 'PDF Package · Instant Digital Download'
  );
  const [coverImage, setCoverImage] = useState(initialProduct?.coverImage ?? '');
  const [motif, setMotif] = useState<Product['coverTheme']['motif']>(
    initialProduct?.coverTheme.motif ?? 'book'
  );
  const [bgFrom, setBgFrom] = useState(initialProduct?.coverTheme.bgFrom ?? '#FFF7ED');
  const [bgTo, setBgTo] = useState(initialProduct?.coverTheme.bgTo ?? '#FDE8EA');
  const [accent, setAccent] = useState(initialProduct?.coverTheme.accent ?? '#7A1424');

  const initialDeliveryType: 'file' | 'link' | 'both' = initialProduct
    ? initialProduct.deliveredContent.deliveryType ??
      (initialProduct.deliveredContent.externalUrl &&
      initialProduct.deliveredContent.files.length > 0
        ? 'both'
        : initialProduct.deliveredContent.externalUrl
          ? 'link'
          : 'file')
    : 'file';

  const [deliveredHeadline, setDeliveredHeadline] = useState(
    initialProduct?.deliveredContent.headline ?? ''
  );
  const [deliveredSummary, setDeliveredSummary] = useState(
    initialProduct?.deliveredContent.summary ??
      'Thank you for purchasing on Ibnstore. Access your download or link below.'
  );
  const [deliveryType, setDeliveryType] = useState<'file' | 'link' | 'both'>(initialDeliveryType);
  const [externalUrl, setExternalUrl] = useState(
    initialProduct?.deliveredContent.externalUrl ?? ''
  );
  const [externalLinkLabel, setExternalLinkLabel] = useState(
    initialProduct?.deliveredContent.externalLinkLabel ?? ''
  );
  const [files, setFiles] = useState<DeliveredFile[]>(
    initialProduct?.deliveredContent.files ?? []
  );
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const targetListingId = initialProduct?.id ?? generateSecureId('draft');

  const handleProductFileUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadingFiles(true);
    try {
      for (const file of Array.from(fileList)) {
        const fileCheck = await validateProductUploadFile(file);
        if (!fileCheck.valid) {
          setErrors((prev) => ({
            ...prev,
            files: fileCheck.error || 'Selected product file is blocked.',
          }));
          continue;
        }
        const size = formatFileSize(file.size);
        const format = extractFileFormat(file.name);
        if (isSupabaseConfigured) {
          const uploaded = await uploadProductFile(file, creatorHandle, targetListingId);
          if (uploaded) {
            setFiles((prev) => [
              ...prev,
              {
                name: file.name,
                size,
                format,
                storageBucket: uploaded.storageBucket,
                storagePath: uploaded.storagePath,
              },
            ]);
            continue;
          }
        }
        if (file.size <= 2 * 1024 * 1024) {
          const dataUrl = await new Promise<string | null>((resolve) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve(typeof reader.result === 'string' ? reader.result : null);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(file);
          });
          if (dataUrl) {
            setFiles((prev) => [...prev, { name: file.name, size, format, dataUrl }]);
          }
        } else {
          const objectUrl = URL.createObjectURL(file);
          setFiles((prev) => [...prev, { name: file.name, size, format, dataUrl: objectUrl }]);
        }
      }
      setErrors((prev) => {
        const next = { ...prev };
        delete next.files;
        return next;
      });
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        files: err instanceof Error ? err.message : 'File upload failed.',
      }));
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleAddFileRow = () => {
    setFiles((prev) => [...prev, { name: 'Bonus-Guide.pdf', size: '1.8 MB', format: 'PDF' }]);
  };

  const handleRemoveFileRow = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateAdminProductForm({
      title,
      creatorHandle,
      category,
      kind,
      pricingMode,
      priceTzsInput,
      shortDescription,
      fullDescription: fullDescription.trim() || shortDescription,
    });

    const deliveryCheck = validateDeliveryConfig({
      deliveryType,
      externalUrl,
      files,
    });

    if (!validation.valid || !deliveryCheck.valid) {
      setErrors({
        ...(validation.errors as Record<string, string>),
        ...(deliveryCheck.errors as Record<string, string>),
      });
      return;
    }

    const slugBase = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    const id = initialProduct?.id ?? `${slugBase || 'listing'}-${generateSecureId('p').slice(2, 10)}`;

    const includeLink = deliveryType === 'link' || deliveryType === 'both';
    const includeFiles = deliveryType === 'file' || deliveryType === 'both';

    const isSvc = isServiceListingKind(kind);

    const builtProduct: Product = {
      id,
      title: title.trim(),
      category,
      kind,
      priceTzs: validation.parsedPrice,
      isFree: pricingMode === 'free',
      negotiable: pricingMode === 'negotiable',
      initialStatus: status,
      ctaLabel: ctaLabel.trim() || (isSvc ? 'Request Service' : 'Buy Now'),
      shortDescription: shortDescription.trim(),
      fullDescription: fullDescription.trim() || shortDescription.trim(),
      fileInfo: fileInfo.trim() || undefined,
      creatorHandle,
      views: initialProduct?.views ?? 1,
      trendingRank:
        trendingRank === 'none' ? undefined : (Number(trendingRank) as PopularRank),
      coverImage: coverImage.trim() || undefined,
      coverTheme: {
        bgFrom,
        bgTo,
        accent,
        label: category,
        motif,
      },
      deliveredContent: {
        headline: deliveredHeadline.trim() || `${title.trim()} — Ready`,
        summary:
          deliveredSummary.trim() ||
          (includeLink && !includeFiles
            ? 'Payment confirmed. Open your access link below.'
            : 'Ready for immediate download.'),
        deliveryType,
        externalUrl: includeLink ? externalUrl.trim() : undefined,
        externalLinkLabel: includeLink
          ? externalLinkLabel.trim() ||
            (isSvc ? 'Open Service Link' : 'Open Product Link')
          : undefined,
        files: includeFiles ? files.filter((f) => f.name.trim().length > 0) : [],
      },
      comments: initialProduct?.comments ?? [],
    };

    onSave(builtProduct, status);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-product-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl">
        <div className="sticky top-0 z-10 px-6 py-4 bg-white dark:bg-[#151B26] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2
              id="admin-product-modal-title"
              className="text-lg font-bold text-[#21252C] dark:text-white"
            >
              {mode === 'create' ? 'Add New Product or Service' : 'Edit Product Listing'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Changes sync immediately to the Ibnstore storefront.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product editor"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="admin-prod-title"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Product or Service Title
              </label>
              <input
                id="admin-prod-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Swahili Financial Modeling Toolkit 2026"
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
              {errors.title && (
                <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.title}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-prod-creator"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Creator / Seller
              </label>
              <select
                id="admin-prod-creator"
                value={creatorHandle}
                onChange={(e) => setCreatorHandle(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                {creators.map((c) => (
                  <option key={c.handle} value={c.handle}>
                    {c.name} (@{c.handle})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="admin-prod-category"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Category
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setAddingCategory((prev) => !prev);
                    setNewCategoryError('');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{addingCategory ? 'Close' : 'New Category'}</span>
                </button>
              </div>
              <select
                id="admin-prod-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                {Array.from(
                  new Set([
                    ...baseCategories,
                    ...localAddedCategories,
                    ...(category ? [category] : []),
                  ])
                ).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              {addingCategory && (
                <div className="mt-2 flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newCategoryDraft}
                    onChange={(e) => {
                      setNewCategoryDraft(e.target.value);
                      setNewCategoryError('');
                    }}
                    placeholder="New category name..."
                    aria-label="New category name"
                    className="flex-1 h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                  />
                  <button
                    type="button"
                    disabled={savingCategory}
                    onClick={async () => {
                      const clean = normalizeCategoryName(newCategoryDraft);
                      if (clean.length < 2) {
                        setNewCategoryError('Enter at least 2 characters.');
                        return;
                      }
                      if (onAddCategory) {
                        setSavingCategory(true);
                        try {
                          const res = await onAddCategory(clean);
                          if (!res.valid) {
                            setNewCategoryError(res.error || 'Could not add category.');
                            return;
                          }
                        } finally {
                          setSavingCategory(false);
                        }
                      }
                      setLocalAddedCategories((prev) =>
                        prev.includes(clean) ? prev : [...prev, clean]
                      );
                      setCategory(clean);
                      setNewCategoryDraft('');
                      setNewCategoryError('');
                      setAddingCategory(false);
                    }}
                    className="h-9 px-3 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold whitespace-nowrap disabled:opacity-60 cursor-pointer"
                  >
                    {savingCategory ? 'Saving...' : 'Add'}
                  </button>
                </div>
              )}
              {newCategoryError && (
                <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {newCategoryError}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-prod-kind"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Listing Type
              </label>
              <select
                id="admin-prod-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as ListingKind)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                {LISTING_KIND_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="admin-prod-status"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Visibility Status
              </label>
              <select
                id="admin-prod-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ListingStatus)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                <option value="active">Active (Live on Storefront)</option>
                <option value="pending">Pending Moderation</option>
                <option value="hidden">Hidden from Storefront</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="admin-prod-pricing"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Pricing Mode
              </label>
              <select
                id="admin-prod-pricing"
                value={pricingMode}
                onChange={(e) =>
                  setPricingMode(e.target.value as 'paid' | 'free' | 'negotiable')
                }
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                <option value="paid">Paid (TZS)</option>
                <option value="free">Free</option>
                <option value="negotiable">Negotiable</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="admin-prod-price"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Price (TZS)
              </label>
              <input
                id="admin-prod-price"
                type="text"
                disabled={pricingMode !== 'paid'}
                value={pricingMode === 'paid' ? priceTzsInput : pricingMode === 'free' ? '0' : 'Negotiable'}
                onChange={(e) => setPriceTzsInput(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums text-[#21252C] dark:text-white disabled:opacity-50 focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
              {errors.priceTzsInput && (
                <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.priceTzsInput}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-prod-cta"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Button Label
              </label>
              <input
                id="admin-prod-cta"
                type="text"
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                placeholder="Buy Now"
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-prod-trending"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Browse &ldquo;Most Popular Post&rdquo; Slot
              </label>
              <select
                id="admin-prod-trending"
                value={trendingRank}
                onChange={(e) => setTrendingRank(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                <option value="none">Not Featured</option>
                {POPULAR_RANK_OPTIONS.map((rank) => (
                  <option key={rank} value={String(rank)}>
                    Most Popular #{rank}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-prod-short"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Short Card Description
            </label>
            <textarea
              id="admin-prod-short"
              rows={2}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Concise summary displayed on Browse and Home cards..."
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            />
            {errors.shortDescription && (
              <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.shortDescription}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="admin-prod-full"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Full Product Page Description
            </label>
            <textarea
              id="admin-prod-full"
              rows={4}
              value={fullDescription}
              onChange={(e) => setFullDescription(e.target.value)}
              placeholder="Detailed product features, syllabus, or service turnaround instructions..."
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            />
            {errors.fullDescription && (
              <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.fullDescription}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <label
                htmlFor="admin-prod-motif"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Cover Theme Motif
              </label>
              <select
                id="admin-prod-motif"
                value={motif}
                onChange={(e) => setMotif(e.target.value as Product['coverTheme']['motif'])}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                <option value="book">E-Book</option>
                <option value="video">Video / Course</option>
                <option value="code">Code / Script</option>
                <option value="app">App / Software</option>
                <option value="game">Game</option>
                <option value="prompt">Prompt Pack</option>
                <option value="package">Package / Service</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="admin-prod-palette"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Fallback Cover Palette
              </label>
              <select
                id="admin-prod-palette"
                value={`${bgFrom}|${bgTo}|${accent}`}
                onChange={(e) => {
                  const [from, to, acc] = e.target.value.split('|');
                  setBgFrom(from);
                  setBgTo(to);
                  setAccent(acc);
                }}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                {COVER_PALETTES.map((pal) => (
                  <option key={pal.label} value={`${pal.bgFrom}|${pal.bgTo}|${pal.accent}`}>
                    {pal.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="admin-prod-fileinfo"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                File Info Meta
              </label>
              <input
                id="admin-prod-fileinfo"
                type="text"
                value={fileInfo}
                onChange={(e) => setFileInfo(e.target.value)}
                placeholder="PDF · 120 pages · 14 MB"
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>

            <div className="sm:col-span-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="admin-prod-coverurl"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Cover Image Path / URL or Upload (optional)
                </label>
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-xs font-semibold cursor-pointer hover:opacity-90">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{uploadingCover ? 'Uploading Cover...' : 'Upload Cover'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    disabled={uploadingCover}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const check = await validateImageUploadFile(file);
                      if (!check.valid) {
                        setErrors((prev) => ({
                          ...prev,
                          coverImage: check.error || 'Unsupported cover image file.',
                        }));
                        return;
                      }
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next.coverImage;
                        return next;
                      });
                      if (isSupabaseConfigured) {
                        setUploadingCover(true);
                        try {
                          const publicUrl = await uploadCoverImage(file, `products/${creatorHandle}`);
                          if (publicUrl) {
                            setCoverImage(publicUrl);
                            return;
                          }
                        } catch (err) {
                          setErrors((prev) => ({
                            ...prev,
                            coverImage:
                              err instanceof Error ? err.message : 'Cover upload failed.',
                          }));
                        } finally {
                          setUploadingCover(false);
                        }
                      } else {
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setCoverImage(reader.result);
                          }
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
              <input
                id="admin-prod-coverurl"
                type="text"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="/assets/images/... or https://..."
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
              {errors.coverImage && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                  {errors.coverImage}
                </p>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-[#21252C] dark:text-white">
                  Product / Service Delivery (Upload File or External Link)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Customers unlock and receive these downloads or external links immediately after payment.
                </p>
              </div>
            </div>

            {/* Delivery Mode Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  { id: 'file', label: 'Upload File', icon: FileUp },
                  { id: 'link', label: 'External Link', icon: Link2 },
                  { id: 'both', label: 'File & Link', icon: ExternalLink },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = deliveryType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDeliveryType(opt.id)}
                    className={`h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#7A1424] border-[#7A1424] text-white'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#7A1424]/40'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                aria-label="Delivery headline"
                value={deliveredHeadline}
                onChange={(e) => setDeliveredHeadline(e.target.value)}
                placeholder="Delivery headline (e.g. Course Access Ready)"
                className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-[#21252C] dark:text-white"
              />
              <input
                type="text"
                aria-label="Delivery summary"
                value={deliveredSummary}
                onChange={(e) => setDeliveredSummary(e.target.value)}
                placeholder="Delivery instructions for unlocked buyers"
                className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-[#21252C] dark:text-white"
              />
            </div>

            {(deliveryType === 'link' || deliveryType === 'both') && (
              <div className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-8">
                    <label
                      htmlFor="admin-prod-external-url"
                      className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      External Product / Service Link (URL)
                    </label>
                    <input
                      id="admin-prod-external-url"
                      type="url"
                      value={externalUrl}
                      onChange={(e) => setExternalUrl(e.target.value)}
                      placeholder="https://drive.google.com/... or https://t.me/..."
                      className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs font-mono text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                    />
                    {errors.externalUrl && (
                      <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {errors.externalUrl}
                      </p>
                    )}
                  </div>
                  <div className="sm:col-span-4">
                    <label
                      htmlFor="admin-prod-external-label"
                      className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Button Label (optional)
                    </label>
                    <input
                      id="admin-prod-external-label"
                      type="text"
                      value={externalLinkLabel}
                      onChange={(e) => setExternalLinkLabel(e.target.value)}
                      placeholder="Open Product Link"
                      className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                    />
                  </div>
                </div>
              </div>
            )}

            {(deliveryType === 'file' || deliveryType === 'both') && (
              <div className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingFiles ? 'Uploading...' : 'Upload Product / Service File'}</span>
                    <input
                      id="admin-prod-file-upload"
                      type="file"
                      multiple
                      disabled={uploadingFiles}
                      accept=".pdf,.zip,.rar,.7z,.png,.jpg,.jpeg,.webp,.gif,.mp4,.mp3,.wav,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.apk,.txt,.csv,.epub"
                      onChange={(e) => void handleProductFileUpload(e.target.files)}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleAddFileRow}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add manual file entry</span>
                  </button>
                </div>

                {errors.files && (
                  <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                    {errors.files}
                  </p>
                )}

                {files.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No files uploaded yet. Click &ldquo;Upload Product / Service File&rdquo; above to attach PDF, ZIP, APK, Video, or Documents.
                  </p>
                ) : (
                  <div className="space-y-2.5 sm:space-y-2">
                    {files.map((file, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 sm:p-0 rounded-lg sm:rounded-none bg-white/80 sm:bg-transparent dark:bg-[#151B26]/80 sm:dark:bg-transparent border sm:border-0 border-slate-200 dark:border-slate-800 grid grid-cols-12 gap-2 items-center"
                      >
                        <div className="col-span-12 sm:col-span-6 flex items-center gap-1.5">
                          <input
                            type="text"
                            aria-label={`File name ${idx + 1}`}
                            value={file.name}
                            onChange={(e) =>
                              setFiles((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, name: e.target.value } : item
                                )
                              )
                            }
                            placeholder="Filename"
                            className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs text-[#21252C] dark:text-white"
                          />
                          {(file.dataUrl || file.storagePath) && (
                            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                              {file.storagePath ? 'Stored' : 'Uploaded'}
                            </span>
                          )}
                        </div>
                        <input
                          type="text"
                          aria-label={`File size ${idx + 1}`}
                          value={file.size}
                          onChange={(e) =>
                            setFiles((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, size: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Size"
                          className="col-span-6 sm:col-span-3 h-9 px-3 rounded-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs text-[#21252C] dark:text-white"
                        />
                        <input
                          type="text"
                          aria-label={`File format ${idx + 1}`}
                          value={file.format}
                          onChange={(e) =>
                            setFiles((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, format: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Format"
                          className="col-span-4 sm:col-span-2 h-9 px-3 rounded-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs text-[#21252C] dark:text-white"
                        />
                        <button
                          type="button"
                          aria-label={`Remove file ${idx + 1}`}
                          onClick={() => handleRemoveFileRow(idx)}
                          className="col-span-2 sm:col-span-1 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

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
              {mode === 'create' ? 'Publish Product' : 'Save Product Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
