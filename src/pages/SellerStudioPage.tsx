import { Clock, FileText, MessageCircle, PlusCircle, Sparkles, Upload } from 'lucide-react';
import { useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { uploadProductFile } from '../services/supabaseData';
import type {
  DeliveredFile,
  ListingKind,
  MarketplacePost,
  PostCategory,
  Product,
  ProductCategory,
} from '../types/marketplace';
import { deriveUserHandle, validateCreatorRequestForm } from '../utils/account';
import {
  extractFileFormat,
  formatFileSize,
  isValidExternalUrl,
  validateAdminPostForm,
} from '../utils/admin';
import {
  isServiceListingKind,
  LISTING_KIND_OPTIONS,
  validateNewListing,
} from '../utils/marketplace';
import { generateSecureId, validateProductUploadFile } from '../utils/security';

export function SellerStudioPage() {
  const {
    user,
    creators,
    navigate,
    categories,
    publishProduct,
    createPost,
    userCreatorStatus,
    submitCreatorRequest,
    setAdminChatOpen,
  } = useMarketplace();

  const [studioTab, setStudioTab] = useState<'product' | 'post'>('product');

  // Product / Service form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProductCategory>('E-books & PDFs');
  const [kind, setKind] = useState<ListingKind>('product');
  const [pricingMode, setPricingMode] = useState<'paid' | 'free' | 'negotiable'>('paid');
  const [priceTzsInput, setPriceTzsInput] = useState('5000');
  const [shortDescription, setShortDescription] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<DeliveredFile[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Website Post form state
  const [postTitle, setPostTitle] = useState('');
  const [postCategory, setPostCategory] = useState<PostCategory>('Creator Guide');
  const [postExcerpt, setPostExcerpt] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postErrors, setPostErrors] = useState<Record<string, string>>({});

  // Inline creator request state for unapproved users
  const [reqTagline, setReqTagline] = useState('');
  const [reqReason, setReqReason] = useState('');
  const [reqErrors, setReqErrors] = useState<{ tagline?: string; reason?: string }>({});

  if (!user) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#21252C] dark:text-white">
          Sign in to sell on Ibnstore
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Create an Ibnstore account and request creator access to publish e-books, courses, templates, software, posts, or services.
        </p>
        <button
          type="button"
          onClick={() => navigate('/auth?mode=signup&next=%2Fprofile')}
          className="px-6 py-3 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold cursor-pointer"
        >
          Sign In or Create Account
        </button>
      </main>
    );
  }

  if (userCreatorStatus !== 'approved') {
    const handleApply = (e: React.FormEvent) => {
      e.preventDefault();
      const check = validateCreatorRequestForm({ tagline: reqTagline, reason: reqReason });
      if (!check.valid) {
        setReqErrors(check.errors);
        return;
      }
      setReqErrors({});
      submitCreatorRequest({ tagline: reqTagline, reason: reqReason });
    };

    return (
      <main className="max-w-xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] flex items-center justify-center">
            {userCreatorStatus === 'pending' ? (
              <Clock className="w-6 h-6" />
            ) : (
              <Sparkles className="w-6 h-6" />
            )}
          </div>

          <div className="space-y-1.5">
            <h1 className="text-xl font-bold text-[#21252C] dark:text-white">
              {userCreatorStatus === 'pending'
                ? 'Creator Approval Pending'
                : 'Become an Approved Ibnstore Creator'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {userCreatorStatus === 'pending'
                ? 'Your request to publish products and posts has been received. Once Admin Ibn rashidy approves your account, Seller Dashboard & publishing unlock automatically.'
                : 'Publishing digital products and posts requires approval from Admin Ibn rashidy. Submit your request below or message the Admin directly.'}
            </p>
          </div>

          {userCreatorStatus !== 'pending' && (
            <form onSubmit={handleApply} className="space-y-4 pt-2">
              <div>
                <label
                  htmlFor="sell-req-tagline"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Creator Specialty / Niche
                </label>
                <input
                  id="sell-req-tagline"
                  type="text"
                  value={reqTagline}
                  onChange={(e) => setReqTagline(e.target.value)}
                  placeholder="e.g. Digital Courses & E-books"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                />
                {reqErrors.tagline && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {reqErrors.tagline}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="sell-req-reason"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  What do you plan to publish?
                </label>
                <textarea
                  id="sell-req-reason"
                  rows={3}
                  value={reqReason}
                  onChange={(e) => setReqReason(e.target.value)}
                  placeholder="Tell Admin Ibn rashidy about your digital products or posts..."
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
                />
                {reqErrors.reason && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {reqErrors.reason}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold cursor-pointer"
              >
                Request Creator Access
              </button>
            </form>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="flex-1 h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#21252C] dark:text-white cursor-pointer"
            >
              Back to Profile
            </button>
            <button
              type="button"
              onClick={() => setAdminChatOpen(true)}
              className="flex-1 h-10 px-4 rounded-xl bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Message Admin</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  const matchedCreator = creators.find(
    (c) => c.email && c.email.toLowerCase() === user.email.toLowerCase()
  );
  const creatorHandle = matchedCreator?.handle ?? deriveUserHandle(user.email);

  const handleSubmitProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateNewListing({
      title,
      category,
      kind,
      pricingMode,
      priceTzsInput,
      shortDescription,
    });

    if (externalUrl.trim() && !isValidExternalUrl(externalUrl)) {
      setErrors({ externalUrl: 'Enter a valid external URL starting with https:// or http://' });
      return;
    }

    if (!result.valid) {
      setErrors(result.errors as Record<string, string>);
      return;
    }

    setErrors({});
    const slugPart = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    const newProductId = `${slugPart || 'listing'}-${generateSecureId('p').slice(2, 10)}`;

    const cleanExternal = externalUrl.trim();
    const deliveryFiles: DeliveredFile[] =
      uploadedFiles.length > 0
        ? uploadedFiles
        : cleanExternal
          ? []
          : [
              {
                name: `${newProductId}.pdf`,
                size: '4.2 MB',
                format: 'PDF',
              },
            ];

    const isSvc = isServiceListingKind(kind);
    const resolvedMotif: Product['coverTheme']['motif'] =
      kind === 'course'
        ? 'video'
        : kind === 'software'
          ? 'app'
          : isSvc
            ? 'package'
            : 'book';

    const newProduct: Product = {
      id: newProductId,
      title: title.trim(),
      category,
      kind,
      priceTzs: result.parsedPrice,
      isFree: pricingMode === 'free',
      negotiable: pricingMode === 'negotiable',
      ctaLabel: isSvc ? 'Request Service' : 'Buy Now',
      shortDescription: shortDescription.trim(),
      fullDescription: shortDescription.trim(),
      fileInfo: isSvc ? 'Digital Service · Fast Turnaround' : 'Instant Digital Download',
      creatorHandle,
      views: 1,
      coverTheme: {
        bgFrom: '#7A1424',
        bgTo: '#3D0811',
        accent: '#F8951E',
        label: category,
        motif: resolvedMotif,
      },
      deliveredContent: {
        headline: `${title.trim()} — Ready`,
        summary: cleanExternal
          ? 'Your product access link and files from Ibnstore Creator Studio are ready.'
          : 'Your digital package from Ibnstore Creator Studio is ready for download.',
        deliveryType:
          deliveryFiles.length > 0 && cleanExternal
            ? 'both'
            : cleanExternal
              ? 'link'
              : 'file',
        externalUrl: cleanExternal || undefined,
        externalLinkLabel: cleanExternal
          ? isSvc
            ? 'Open Service Link'
            : 'Open Product Link'
          : undefined,
        files: deliveryFiles,
      },
      comments: [],
    };

    publishProduct(newProduct);
    navigate(`/product/${newProduct.id}`);
  };

  const handleSubmitPost = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateAdminPostForm({
      title: postTitle,
      excerpt: postExcerpt,
      body: postBody,
    });
    if (!check.valid) {
      setPostErrors(check.errors as Record<string, string>);
      return;
    }
    setPostErrors({});
    const now = new Date().toISOString().slice(0, 10);
    const newPost: MarketplacePost = {
      id: generateSecureId('post'),
      title: postTitle.trim(),
      category: postCategory,
      authorHandle: creatorHandle,
      authorName: user.name,
      excerpt: postExcerpt.trim(),
      body: postBody.trim(),
      status: 'published',
      publishedAt: now,
    };
    createPost(newPost);
    navigate('/profile');
  };

  return (
    <main className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#21252C] dark:text-white">
            Creator Studio
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Publish digital products, services, or website posts as an approved Ibnstore creator.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 w-fit shrink-0">
          <button
            type="button"
            onClick={() => setStudioTab('product')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              studioTab === 'product'
                ? 'bg-[#7A1424] text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Product / Service
          </button>
          <button
            type="button"
            onClick={() => setStudioTab('post')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              studioTab === 'post'
                ? 'bg-[#7A1424] text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Website Post
          </button>
        </div>
      </div>

      {studioTab === 'product' ? (
        <form
          onSubmit={handleSubmitProduct}
          className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5"
        >
          <div>
            <label
              htmlFor="listing-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Product or Service Title
            </label>
            <input
              id="listing-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Swahili Business Plan Template Pack"
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            />
            {errors.title && (
              <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.title}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="listing-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Category
              </label>
              <select
                id="listing-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="listing-kind"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Listing Type
              </label>
              <select
                id="listing-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as ListingKind)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                {LISTING_KIND_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Pricing Model
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'paid', label: 'Paid (TZS)' },
                  { id: 'free', label: 'Free' },
                  { id: 'negotiable', label: 'Negotiable' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPricingMode(opt.id)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    pricingMode === opt.id
                      ? 'border-[#7A1424] bg-[#7A1424]/10 text-[#7A1424] dark:border-[#F8951E] dark:bg-[#F8951E]/15 dark:text-[#F8951E]'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {pricingMode === 'paid' && (
              <div className="pt-2">
                <label
                  htmlFor="listing-price"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Price in TZS
                </label>
                <input
                  id="listing-price"
                  type="text"
                  value={priceTzsInput}
                  onChange={(e) => setPriceTzsInput(e.target.value)}
                  placeholder="10000"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white tabular-nums focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                />
                {errors.priceTzsInput && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.priceTzsInput}
                  </p>
                )}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="listing-desc"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Description
            </label>
            <textarea
              id="listing-desc"
              rows={4}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Describe what buyers receive, file formats, and key benefits..."
              className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            />
            {errors.shortDescription && (
              <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.shortDescription}
              </p>
            )}
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <p className="text-xs font-bold text-[#21252C] dark:text-white">
              Delivery File or External Link (after payment)
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload File</span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.zip,.rar,.7z,.png,.jpg,.jpeg,.webp,.gif,.mp4,.mp3,.wav,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.apk,.txt,.csv,.epub"
                  onChange={async (e) => {
                    const list = e.target.files;
                    if (!list) return;
                    const tempId = generateSecureId('studio');
                    for (const file of Array.from(list)) {
                      const fileCheck = await validateProductUploadFile(file);
                      if (!fileCheck.valid) {
                        setErrors((prev) => ({
                          ...prev,
                          externalUrl: fileCheck.error || 'Invalid product file.',
                        }));
                        continue;
                      }
                      const size = formatFileSize(file.size);
                      const format = extractFileFormat(file.name);
                      if (isSupabaseConfigured) {
                        try {
                          const uploaded = await uploadProductFile(file, creatorHandle, tempId);
                          if (uploaded) {
                            setUploadedFiles((prev) => [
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
                        } catch (err) {
                          setErrors((prev) => ({
                            ...prev,
                            externalUrl:
                              err instanceof Error ? err.message : 'File upload failed.',
                          }));
                        }
                      } else if (file.size <= 2 * 1024 * 1024) {
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setUploadedFiles((prev) => [
                              ...prev,
                              {
                                name: file.name,
                                size,
                                format,
                                dataUrl: reader.result as string,
                              },
                            ]);
                          }
                        };
                        reader.readAsDataURL(file);
                      } else {
                        const objectUrl = URL.createObjectURL(file);
                        setUploadedFiles((prev) => [
                          ...prev,
                          { name: file.name, size, format, dataUrl: objectUrl },
                        ]);
                      }
                    }
                  }}
                  className="sr-only"
                />
              </label>
              {uploadedFiles.length > 0 && (
                <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                  {uploadedFiles.map((f) => f.name).join(', ')}
                </span>
              )}
            </div>
            <div>
              <label
                htmlFor="studio-external-url"
                className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                Or External Product / Service Link (optional)
              </label>
              <input
                id="studio-external-url"
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://drive.google.com/... or https://..."
                className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs font-mono text-[#21252C] dark:text-white"
              />
              {errors.externalUrl && (
                <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.externalUrl}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Publish Listing</span>
          </button>
        </form>
      ) : (
        <form
          onSubmit={handleSubmitPost}
          className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5"
        >
          <div>
            <label
              htmlFor="creator-post-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Post Headline
            </label>
            <input
              id="creator-post-title"
              type="text"
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder="e.g. Jinsi ya Kuuza Vitabu vya Kidijitali Tanzania"
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            />
            {postErrors.title && (
              <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                {postErrors.title}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="creator-post-category"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Post Category
            </label>
            <select
              id="creator-post-category"
              value={postCategory}
              onChange={(e) => setPostCategory(e.target.value as PostCategory)}
              className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
            >
              <option value="Creator Guide">Creator Guide</option>
              <option value="Announcement">Announcement</option>
              <option value="Promotion">Promotion</option>
              <option value="Community">Community</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="creator-post-excerpt"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Short Summary
            </label>
            <input
              id="creator-post-excerpt"
              type="text"
              value={postExcerpt}
              onChange={(e) => setPostExcerpt(e.target.value)}
              placeholder="A brief summary of your post..."
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
            />
            {postErrors.excerpt && (
              <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                {postErrors.excerpt}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="creator-post-body"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Post Content
            </label>
            <textarea
              id="creator-post-body"
              rows={5}
              value={postBody}
              onChange={(e) => setPostBody(e.target.value)}
              placeholder="Write your full article, tutorial, or creator update..."
              className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
            />
            {postErrors.body && (
              <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                {postErrors.body}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Publish Website Post</span>
          </button>
        </form>
      )}
    </main>
  );
}
