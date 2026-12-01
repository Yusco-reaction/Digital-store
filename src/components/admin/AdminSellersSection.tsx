import {
  ArrowUpRight,
  BadgeCheck,
  Ban,
  CheckCircle2,
  Clock,
  Inbox,
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Search,
  Store,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useMarketplace } from '../../context/MarketplaceContext';
import type {
  Creator,
  CreatorRequest,
  CreatorRequestStatus,
  SellerStatus,
} from '../../types/marketplace';
import {
  computeSellerBusinessMetrics,
  filterAdminSellers,
  filterCreatorRequests,
  getEffectiveSellerStatus,
} from '../../utils/admin';

interface AdminSellersSectionProps {
  onAddSeller: () => void;
  onEditSeller: (seller: Creator) => void;
  onRequestDeleteSeller: (seller: Creator) => void;
  onRequestDeleteRequest: (request: CreatorRequest) => void;
  onMessageApplicant: (email: string, name: string) => void;
}

function RequestStatusBadge({
  status,
}: {
  status: Exclude<CreatorRequestStatus, 'none'>;
}) {
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold">
        <CheckCircle2 className="w-3 h-3" />
        <span>Approved</span>
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 text-[11px] font-semibold">
        <XCircle className="w-3 h-3" />
        <span>Rejected</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[11px] font-semibold">
      <Clock className="w-3 h-3" />
      <span>Pending Review</span>
    </span>
  );
}

function SellerAccountBadge({ status }: { status: SellerStatus }) {
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>Approved</span>
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
        <Clock className="w-3.5 h-3.5" />
        <span>Pending</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400">
      <Ban className="w-3.5 h-3.5" />
      <span>Suspended</span>
    </span>
  );
}

export function AdminSellersSection({
  onAddSeller,
  onEditSeller,
  onRequestDeleteSeller,
  onRequestDeleteRequest,
  onMessageApplicant,
}: AdminSellersSectionProps) {
  const {
    creators,
    allProducts,
    orders,
    productStatuses,
    sellerStatuses,
    creatorRequests,
    adminSettings,
    reviewCreatorRequest,
    setSellerStatus,
    toggleSellerVerified,
    navigate,
  } = useMarketplace();

  const [requestQuery, setRequestQuery] = useState('');
  const [requestStatusFilter, setRequestStatusFilter] = useState<
    'all' | Exclude<CreatorRequestStatus, 'none'>
  >('all');

  const [sellerQuery, setSellerQuery] = useState('');
  const [sellerStatusFilter, setSellerStatusFilter] = useState<'all' | SellerStatus>('all');

  const filteredRequests = useMemo(
    () =>
      filterCreatorRequests(creatorRequests, {
        query: requestQuery,
        status: requestStatusFilter,
      }),
    [creatorRequests, requestQuery, requestStatusFilter]
  );

  const filteredSellers = useMemo(
    () =>
      filterAdminSellers(creators, sellerStatuses, {
        query: sellerQuery,
        status: sellerStatusFilter,
      }),
    [creators, sellerStatuses, sellerQuery, sellerStatusFilter]
  );

  const requestCounts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const req of creatorRequests) {
      if (req.status === 'pending') pending += 1;
      else if (req.status === 'approved') approved += 1;
      else rejected += 1;
    }
    return { total: creatorRequests.length, pending, approved, rejected };
  }, [creatorRequests]);

  const sellerOverview = useMemo(() => {
    let approved = 0;
    let pending = 0;
    let suspended = 0;
    let totalGrossTzs = 0;

    for (const seller of creators) {
      const st = getEffectiveSellerStatus(seller, sellerStatuses);
      if (st === 'approved') approved += 1;
      else if (st === 'pending') pending += 1;
      else suspended += 1;

      const biz = computeSellerBusinessMetrics(
        seller.handle,
        allProducts,
        orders,
        productStatuses,
        adminSettings.platformFeePercent
      );
      totalGrossTzs += biz.grossRevenueTzs;
    }

    return { approved, pending, suspended, totalGrossTzs };
  }, [creators, sellerStatuses, allProducts, orders, productStatuses, adminSettings.platformFeePercent]);

  return (
    <div className="space-y-6">
      {/* Top Business Seller KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setRequestStatusFilter('pending')}
          className="text-left bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 hover:border-[#7A1424]/40 dark:hover:border-[#F8951E]/40 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Seller Requests Pending
          </p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#7A1424] dark:text-[#F8951E]">
            {requestCounts.pending}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {requestCounts.total} total applications
          </p>
        </button>

        <button
          type="button"
          onClick={() => setSellerStatusFilter('approved')}
          className="text-left bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active Business Sellers
          </p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#21252C] dark:text-white">
            {sellerOverview.approved}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Live storefronts &amp; publishers
          </p>
        </button>

        <button
          type="button"
          onClick={() => setSellerStatusFilter('suspended')}
          className="text-left bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 hover:border-red-400/40 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Suspended / Rejected
          </p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#21252C] dark:text-white">
            {sellerOverview.suspended}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {requestCounts.rejected} rejected requests
          </p>
        </button>

        <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Seller Gross Volume
          </p>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#21252C] dark:text-white truncate">
            TZS {sellerOverview.totalGrossTzs.toLocaleString('en-US')}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Fee split: {adminSettings.platformFeePercent}% platform
          </p>
        </div>
      </div>

      {/* SECTION 1: CUSTOMER SELLER REQUESTS QUEUE (Always Visible) */}
      <section className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 bg-[#7A1424]/[0.04] dark:bg-[#F8951E]/[0.06] border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] flex items-center justify-center shrink-0 mt-0.5">
              <UserCheck className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-[#21252C] dark:text-white">
                  Seller Access Requests
                </h2>
                {requestCounts.pending > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-[#7A1424] text-white text-[11px] font-semibold">
                    {requestCounts.pending} Pending
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Review requests submitted from the User Portal — approve, reject, message, or delete applications.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={requestQuery}
                onChange={(e) => setRequestQuery(e.target.value)}
                placeholder="Search requests..."
                aria-label="Search seller requests"
                className="h-9 w-44 sm:w-52 pl-8 pr-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>

            <div className="inline-flex items-center p-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setRequestStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize transition-colors cursor-pointer ${
                    requestStatusFilter === st
                      ? 'bg-[#21252C] text-white dark:bg-white dark:text-[#21252C]'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#21252C] dark:hover:text-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <div className="w-10 h-10 mx-auto rounded-xl bg-slate-100 dark:bg-slate-800/80 text-slate-400 flex items-center justify-center">
              <Inbox className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[#21252C] dark:text-white">
              {creatorRequests.length === 0
                ? 'No seller requests yet'
                : 'No requests match this filter'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              When customers tap “Request Creator Access” in the User Portal, their applications appear here for instant approval, rejection, or removal.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
            {filteredRequests.map((req) => (
              <div
                key={req.id}
                className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/60 dark:hover:bg-slate-800/20"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-[#21252C] dark:text-white">
                      {req.userName}
                    </p>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      @{req.handle}
                    </span>
                    <RequestStatusBadge status={req.status} />
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    <span>{req.userEmail}</span>
                    <span>·</span>
                    <span>Applied {new Date(req.createdAt).toLocaleDateString()}</span>
                  </p>

                  <p className="text-xs font-semibold text-[#7A1424] dark:text-[#F8951E]">
                    {req.tagline}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                    {req.reason}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {req.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => reviewCreatorRequest(req.id, 'approved')}
                      className="px-3.5 py-2 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{req.status === 'rejected' ? 'Re-approve Seller' : 'Approve'}</span>
                    </button>
                  )}

                  {req.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => reviewCreatorRequest(req.id, 'rejected')}
                      className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onMessageApplicant(req.userEmail, req.userName)}
                    aria-label={`Message applicant ${req.userName}`}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Message</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRequestDeleteRequest(req)}
                    aria-label={`Delete request from ${req.userName}`}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 2: BUSINESS SELLERS MANAGEMENT DIRECTORY */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#21252C] dark:text-white flex items-center gap-2">
              <Store className="w-4 h-4 text-[#7A1424] dark:text-[#F8951E]" />
              <span>Business Sellers Management ({creators.length})</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add new sellers, edit business profiles, toggle verification badges, monitor sales &amp; earnings, or suspend/delete sellers.
            </p>
          </div>

          <button
            type="button"
            onClick={onAddSeller}
            className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 self-start lg:self-auto whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Seller</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={sellerQuery}
              onChange={(e) => setSellerQuery(e.target.value)}
              placeholder="Search business sellers by name, @handle, niche, or email..."
              aria-label="Search admin sellers"
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            />
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 w-fit">
            {(['all', 'approved', 'pending', 'suspended'] as const).map((statusOpt) => (
              <button
                key={statusOpt}
                type="button"
                onClick={() => setSellerStatusFilter(statusOpt)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap cursor-pointer ${
                  sellerStatusFilter === statusOpt
                    ? 'bg-[#21252C] text-white dark:bg-white dark:text-[#21252C]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-[#21252C] dark:hover:text-white'
                }`}
              >
                {statusOpt}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {filteredSellers.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No business sellers match this filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">Business Seller</th>
                    <th className="py-3 px-3 text-right">Catalog</th>
                    <th className="py-3 px-3 text-right">Sales &amp; Net Earnings</th>
                    <th className="py-3 px-3 text-right">Followers</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-sm">
                  {filteredSellers.map((seller) => {
                    const effStatus = getEffectiveSellerStatus(seller, sellerStatuses);
                    const biz = computeSellerBusinessMetrics(
                      seller.handle,
                      allProducts,
                      orders,
                      productStatuses,
                      adminSettings.platformFeePercent
                    );

                    return (
                      <tr
                        key={seller.handle}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-start gap-3">
                            <span
                              className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 mt-0.5"
                              style={{ backgroundColor: seller.accentColor }}
                            >
                              {seller.initials}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="font-semibold text-[#21252C] dark:text-white">
                                  {seller.name}
                                </p>
                                {seller.verified && (
                                  <BadgeCheck
                                    aria-label="Verified seller"
                                    className="w-4 h-4 text-[#7A1424] dark:text-[#F8951E] shrink-0"
                                  />
                                )}
                              </div>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                @{seller.handle}
                                {seller.businessCategory ? ` · ${seller.businessCategory}` : ''}
                              </p>
                              {(seller.email || seller.phone) && (
                                <p className="mt-0.5 text-[11px] text-slate-400 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                                  {seller.email && (
                                    <span className="inline-flex items-center gap-1">
                                      <Mail className="w-3 h-3" />
                                      <span>{seller.email}</span>
                                    </span>
                                  )}
                                  {seller.phone && (
                                    <span className="inline-flex items-center gap-1 font-mono">
                                      <Phone className="w-3 h-3" />
                                      <span>{seller.phone}</span>
                                    </span>
                                  )}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 text-right whitespace-nowrap">
                          <p className="font-mono tabular-nums text-xs font-semibold text-[#21252C] dark:text-white">
                            {biz.totalListings} {biz.totalListings === 1 ? 'item' : 'items'}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {biz.activeListings} active
                          </p>
                        </td>

                        <td className="py-3.5 px-3 text-right whitespace-nowrap">
                          <p className="font-mono tabular-nums text-xs font-semibold text-[#21252C] dark:text-white">
                            TZS {biz.grossRevenueTzs.toLocaleString('en-US')}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            {biz.ordersCount} orders · Net {biz.netEarningsTzs.toLocaleString('en-US')}
                          </p>
                        </td>

                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                          {seller.followersCount}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <SellerAccountBadge status={effStatus} />
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleSellerVerified(seller.handle)}
                              aria-label={
                                seller.verified
                                  ? `Remove verified badge from ${seller.name}`
                                  : `Verify ${seller.name}`
                              }
                              title={seller.verified ? 'Remove verified badge' : 'Verify seller'}
                              className={`px-2 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                                seller.verified
                                  ? 'border-[#7A1424]/30 dark:border-[#F8951E]/40 bg-[#7A1424]/5 dark:bg-[#F8951E]/10 text-[#7A1424] dark:text-[#F8951E]'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <BadgeCheck className="w-3.5 h-3.5" />
                              <span className="hidden xl:inline">
                                {seller.verified ? 'Verified' : 'Verify'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onEditSeller(seller)}
                              aria-label={`Edit ${seller.name}`}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#21252C] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>

                            {effStatus !== 'approved' ? (
                              <button
                                type="button"
                                onClick={() => setSellerStatus(seller.handle, 'approved')}
                                className="px-2.5 py-1 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold cursor-pointer"
                              >
                                {effStatus === 'pending' ? 'Approve' : 'Restore'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setSellerStatus(seller.handle, 'suspended')}
                                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                Suspend
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => navigate(`/creator/${seller.handle}`)}
                              aria-label={`View storefront for ${seller.name}`}
                              title="View seller storefront"
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[#7A1424] dark:hover:text-[#F8951E] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => onRequestDeleteSeller(seller)}
                              aria-label={`Delete seller ${seller.name}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
