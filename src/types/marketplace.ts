export type ProductCategory = string;

export type ListingKind =
  | 'product'
  | 'service'
  | 'course'
  | 'software'
  | 'template'
  | 'package'
  | 'consultation';

export type PopularRank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type MobileMoneyProvider = 'M-Pesa' | 'Airtel Money' | 'Mixx by Yas' | 'Halotel';

export type ListingStatus = 'active' | 'pending' | 'hidden';
export type SellerStatus = 'approved' | 'pending' | 'suspended';
export type PayoutStatus = 'paid' | 'pending' | 'refunded';

export interface Creator {
  handle: string;
  name: string;
  tagline: string;
  bio: string;
  initials: string;
  accentColor: string;
  verified: boolean;
  followersCount: number;
  initialStatus?: SellerStatus;
  email?: string;
  phone?: string;
  businessCategory?: string;
}

export interface ProductReply {
  id: string;
  author: string;
  date: string;
  body: string;
  likes: number;
}

export interface ProductComment {
  id: string;
  author: string;
  date: string;
  body: string;
  likes: number;
  replies: ProductReply[];
}

export interface DeliveredFile {
  name: string;
  size: string;
  format: string;
  dataUrl?: string;
  externalUrl?: string;
  storageBucket?: string;
  storagePath?: string;
}

export interface Product {
  id: string;
  title: string;
  category: ProductCategory;
  kind: ListingKind;
  priceTzs: number | null; // null when free (0) or negotiable
  negotiable?: boolean;
  isFree?: boolean;
  initialStatus?: ListingStatus;
  ctaLabel?: string; // e.g. "Jiunge Sasa", "Buy Now", "Request Service"
  shortDescription: string;
  fullDescription: string;
  fileInfo?: string;
  creatorHandle: string;
  views: number;
  trendingRank?: PopularRank;
  coverImage?: string;
  coverTheme: {
    bgFrom: string;
    bgTo: string;
    accent: string;
    label: string;
    motif: 'book' | 'code' | 'app' | 'game' | 'video' | 'prompt' | 'package';
  };
  deliveredContent: {
    headline: string;
    summary: string;
    deliveryType?: 'file' | 'link' | 'both';
    externalUrl?: string;
    externalLinkLabel?: string;
    files: DeliveredFile[];
  };
  comments: ProductComment[];
}

export type PostStatus = 'published' | 'draft' | 'hidden';
export type PostCategory = 'Announcement' | 'Creator Guide' | 'Promotion' | 'Community';

export interface MarketplacePost {
  id: string;
  title: string;
  category: PostCategory;
  authorHandle: string; // creator handle or 'admin'
  authorName: string;
  excerpt: string;
  body: string;
  status: PostStatus;
  pinned?: boolean;
  publishedAt: string;
  updatedAt?: string;
}

export interface AdminOrder {
  id: string;
  receiptCode: string;
  productId: string;
  productTitle: string;
  creatorHandle: string;
  buyerPhone: string;
  provider: MobileMoneyProvider;
  grossTzs: number;
  feeTzs: number;
  netPayoutTzs: number;
  payoutStatus: PayoutStatus;
  createdAt: string;
}

export type CreatorRequestStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface CreatorRequest {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  handle: string;
  tagline: string;
  reason: string;
  status: Exclude<CreatorRequestStatus, 'none'>;
  createdAt: string;
  reviewedAt?: string;
}

export interface DirectMessage {
  id: string;
  userEmail: string;
  userName: string;
  sender: 'user' | 'admin';
  body: string;
  createdAt: string;
  readByAdmin?: boolean;
  readByUser?: boolean;
}

export interface UserSession {
  id: string;
  name: string;
  email: string;
  isSeller: boolean;
  phone?: string;
  bio?: string;
  avatarDataUrl?: string;
  preferredNetwork?: MobileMoneyProvider;
  notifyOrders?: boolean;
  notifyAdminReplies?: boolean;
  passwordUpdatedAt?: string;
}

export interface AdminSession {
  userId: string;
  email: string;
  name: string;
  role: 'Super Admin';
  signedInAt: string;
}

export type AdminDashboardTabId =
  | 'overview'
  | 'listings'
  | 'posts'
  | 'carousel'
  | 'pages'
  | 'sellers'
  | 'orders'
  | 'messages'
  | 'settings';

export interface AdminSettingsConfig {
  displayName: string;
  email: string;
  roleLabel: string;
  supportBio: string;
  platformFeePercent: number;
  requireListingApproval: boolean;
  allowCreatorRequests: boolean;
  allowProductComments: boolean;
  requireSignInOnVisit: boolean;
  defaultAdminTab: AdminDashboardTabId;
  passwordUpdatedAt?: string;
}

export interface CarouselSlide {
  id: string;
  title: string;
  subtitle?: string;
  category?: string;
  priceLabel?: string;
  ctaLabel?: string;
  imageUrl: string;
  productId?: string;
  authorName?: string;
  active: boolean;
}

export type FooterSection = 'marketplace' | 'support' | 'legal';

export interface FooterLinkConfig {
  id: string;
  label: string;
  path: string;
  section: FooterSection;
  visible: boolean;
  builtIn?: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export type SocialPlatform =
  | 'instagram'
  | 'youtube'
  | 'tiktok'
  | 'telegram'
  | 'facebook'
  | 'x'
  | 'website';

export interface SocialLinkConfig {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
  visible: boolean;
}

export interface SiteContentConfig {
  footerLinks: FooterLinkConfig[];
  moreTitle: string;
  moreSubtitle: string;
  updatesTitle: string;
  updatesSubtitle: string;
  aboutTitle: string;
  aboutBody: string;
  contactTitle: string;
  contactSubtitle: string;
  contactEmail: string;
  supportPhone: string;
  whatsappNumber: string;
  supportHours: string;
  supportLocation: string;
  socialLinks: SocialLinkConfig[];
  faqTitle: string;
  faqs: FaqItem[];
  termsTitle: string;
  termsBody: string;
  privacyTitle: string;
  privacyBody: string;
}



