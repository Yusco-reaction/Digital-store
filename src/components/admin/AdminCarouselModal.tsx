import { ImagePlus, X } from 'lucide-react';
import { useState } from 'react';
import { isSupabaseConfigured } from '../../lib/supabase';
import { uploadCoverImage } from '../../services/supabaseData';
import type { CarouselSlide, Creator, Product } from '../../types/marketplace';
import { ADMIN_DISPLAY_NAME, validateCarouselSlideForm } from '../../utils/admin';
import { formatPriceTzs } from '../../utils/marketplace';
import { generateSecureId, validateImageUploadFile } from '../../utils/security';

interface AdminCarouselModalProps {
  mode: 'create' | 'edit';
  initialSlide?: CarouselSlide;
  products: Product[];
  creatorsByHandle: Record<string, Creator>;
  onClose: () => void;
  onSave: (slide: CarouselSlide) => void;
}

export function AdminCarouselModal({
  mode,
  initialSlide,
  products,
  creatorsByHandle,
  onClose,
  onSave,
}: AdminCarouselModalProps) {
  const [productId, setProductId] = useState(initialSlide?.productId ?? '');
  const [title, setTitle] = useState(initialSlide?.title ?? '');
  const [subtitle, setSubtitle] = useState(initialSlide?.subtitle ?? '');
  const [category, setCategory] = useState(initialSlide?.category ?? 'Featured');
  const [priceLabel, setPriceLabel] = useState(initialSlide?.priceLabel ?? '');
  const [ctaLabel, setCtaLabel] = useState(initialSlide?.ctaLabel ?? 'Explore Item');
  const [authorName, setAuthorName] = useState(initialSlide?.authorName ?? ADMIN_DISPLAY_NAME);
  const [imageUrl, setImageUrl] = useState(initialSlide?.imageUrl ?? '');
  const [active, setActive] = useState(initialSlide?.active ?? true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleProductPick = (selectedId: string) => {
    setProductId(selectedId);
    const chosen = products.find((p) => p.id === selectedId);
    if (!chosen) return;
    setTitle(chosen.title);
    setSubtitle(chosen.shortDescription);
    setCategory(chosen.category);
    setPriceLabel(formatPriceTzs(chosen));
    setCtaLabel(chosen.ctaLabel || 'Explore Item');
    setAuthorName(creatorsByHandle[chosen.creatorHandle]?.name ?? ADMIN_DISPLAY_NAME);
    if (chosen.coverImage) {
      setImageUrl(chosen.coverImage);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const check = await validateImageUploadFile(file);
    if (!check.valid) {
      setErrors((prev) => ({
        ...prev,
        imageUrl: check.error || 'Unsupported slide image file.',
      }));
      return;
    }
    setErrors((prev) => {
      const next = { ...prev };
      delete next.imageUrl;
      return next;
    });
    if (isSupabaseConfigured) {
      setUploadingImage(true);
      try {
        const publicUrl = await uploadCoverImage(file, 'carousel');
        if (publicUrl) {
          setImageUrl(publicUrl);
          return;
        }
      } catch (err) {
        setErrors((prev) => ({
          ...prev,
          imageUrl: err instanceof Error ? err.message : 'Slide image upload failed.',
        }));
      } finally {
        setUploadingImage(false);
      }
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImageUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCarouselSlideForm({ title, imageUrl });
    if (!validation.valid) {
      setErrors(validation.errors as Record<string, string>);
      return;
    }

    const slide: CarouselSlide = {
      id: initialSlide?.id ?? generateSecureId('slide'),
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      category: category.trim() || undefined,
      priceLabel: priceLabel.trim() || undefined,
      ctaLabel: ctaLabel.trim() || 'Explore Item',
      imageUrl: imageUrl.trim(),
      productId: productId || undefined,
      authorName: authorName.trim() || ADMIN_DISPLAY_NAME,
      active,
    };
    onSave(slide);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-carousel-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl">
        <div className="sticky top-0 z-10 px-5 sm:px-6 py-4 bg-white dark:bg-[#151B26] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2
              id="admin-carousel-modal-title"
              className="text-lg font-bold text-[#21252C] dark:text-white"
            >
              {mode === 'create' ? 'Add Home Carousel Slide' : 'Edit Home Carousel Slide'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Updates the featured image carousel at the top of the Ibnstore Home page.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close carousel slide editor"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          <div>
            <label
              htmlFor="carousel-linked-product"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Quick-Fill from Existing Product (optional)
            </label>
            <select
              id="carousel-linked-product"
              value={productId}
              onChange={(e) => handleProductPick(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            >
              <option value="">Custom Banner (Links to Browse)</option>
              {products.map((prod) => (
                <option key={prod.id} value={prod.id}>
                  {prod.title} ({formatPriceTzs(prod)})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="carousel-image-url"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Slide Image (Upload or Paste Image URL / Path)
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-xs font-semibold cursor-pointer hover:opacity-90">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  disabled={uploadingImage}
                  onChange={(e) => void handleFileUpload(e)}
                  className="sr-only"
                />
              </label>
            </div>

            <input
              id="carousel-image-url"
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="/assets/images/banner.jpg or https://..."
              className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            />
            {errors.imageUrl && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {errors.imageUrl}
              </p>
            )}

            {imageUrl && (
              <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 aspect-[21/9]">
                <img
                  src={imageUrl}
                  alt={title || 'Carousel slide preview'}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 text-white text-xs font-semibold truncate">
                  {title || 'Slide Preview'}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="carousel-title"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Slide Headline
              </label>
              <input
                id="carousel-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. New Season Digital Creator Bundles"
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
              {errors.title && (
                <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.title}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="carousel-subtitle"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Subtitle (optional)
              </label>
              <input
                id="carousel-subtitle"
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Short summary displayed below headline on desktop"
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>

            <div>
              <label
                htmlFor="carousel-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Category / Tag
              </label>
              <input
                id="carousel-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Featured"
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>

            <div>
              <label
                htmlFor="carousel-price"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Price / Badge Label (optional)
              </label>
              <input
                id="carousel-price"
                type="text"
                value={priceLabel}
                onChange={(e) => setPriceLabel(e.target.value)}
                placeholder="e.g. TZS 5,000 or FREE"
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>

            <div>
              <label
                htmlFor="carousel-cta"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Button Label
              </label>
              <input
                id="carousel-cta"
                type="text"
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                placeholder="Explore Item"
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>

            <div>
              <label
                htmlFor="carousel-author"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Author / Seller Display
              </label>
              <input
                id="carousel-author"
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder={ADMIN_DISPLAY_NAME}
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-1 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-[#7A1424] focus:ring-[#7A1424]"
            />
            <span>Visible on Home Image Carousel immediately</span>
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
              {mode === 'create' ? 'Add Carousel Slide' : 'Save Slide'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
