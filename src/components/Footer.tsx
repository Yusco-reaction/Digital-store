import { useMarketplace } from '../context/MarketplaceContext';
import { getVisibleFooterLinksBySection } from '../utils/siteContent';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const { navigate, user, siteContent } = useMarketplace();

  const handleNav = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    if (path.startsWith('http')) {
      window.location.href = path;
      return;
    }
    navigate(path);
  };

  const marketplaceExtraLinks = getVisibleFooterLinksBySection(
    siteContent.footerLinks,
    'marketplace'
  );
  const supportLinks = getVisibleFooterLinksBySection(siteContent.footerLinks, 'support');
  const legalLinks = getVisibleFooterLinksBySection(siteContent.footerLinks, 'legal');

  return (
    <footer className="bg-white dark:bg-[#0F141F] border-t border-slate-200/80 dark:border-slate-800/80 mt-20 pb-20 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-3">
            <a href="/store" onClick={(e) => handleNav(e, '/store')} className="inline-block">
              <BrandLogo />
            </a>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xs">
              The premium marketplace for digital products in East Africa. Buy &amp; sell with mobile money.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#21252C] dark:text-white mb-3.5">Marketplace</h4>
            <div className="flex flex-col gap-2.5 text-sm text-slate-600 dark:text-slate-400">
              <a
                href="/browse"
                onClick={(e) => handleNav(e, '/browse')}
                className="hover:text-[#21252C] dark:hover:text-white transition-colors w-fit"
              >
                Browse Products
              </a>
              <a
                href="/browse"
                onClick={(e) => handleNav(e, '/browse')}
                className="hover:text-[#21252C] dark:hover:text-white transition-colors w-fit"
              >
                Categories
              </a>
              <button
                type="button"
                onClick={() => navigate(user ? '/sell' : '/auth?mode=signup&next=%2Fsell')}
                className="text-left hover:text-[#21252C] dark:hover:text-white transition-colors w-fit cursor-pointer"
              >
                Become a Seller
              </button>
              {marketplaceExtraLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.path}
                  onClick={(e) => handleNav(e, link.path)}
                  className="hover:text-[#21252C] dark:hover:text-white transition-colors w-fit"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>

          {supportLinks.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-[#21252C] dark:text-white mb-3.5">Support</h4>
              <div className="flex flex-col gap-2.5 text-sm text-slate-600 dark:text-slate-400">
                {supportLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.path}
                    onClick={(e) => handleNav(e, link.path)}
                    className="hover:text-[#21252C] dark:hover:text-white transition-colors w-fit"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
          )}

          {legalLinks.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-[#21252C] dark:text-white mb-3.5">Legal</h4>
              <div className="flex flex-col gap-2.5 text-sm text-slate-600 dark:text-slate-400">
                {legalLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.path}
                    onClick={(e) => handleNav(e, link.path)}
                    className="hover:text-[#21252C] dark:hover:text-white transition-colors w-fit"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200/70 dark:border-slate-800/70 text-center text-xs text-slate-500 dark:text-slate-400">
          © 2026 Ibnstore. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

