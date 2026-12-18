import { CheckCircle2, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import type { MobileMoneyProvider, Product } from '../types/marketplace';
import { formatPriceTzs, validateMobileMoneyPhone } from '../utils/marketplace';
import { generateReceiptCode } from '../utils/security';

interface MobileMoneyModalProps {
  product: Product;
  onClose: () => void;
  onSuccess: (provider: MobileMoneyProvider, phone: string) => void;
}

const PROVIDERS: Array<{ id: MobileMoneyProvider; label: string; color: string }> = [
  { id: 'M-Pesa', label: 'M-Pesa (Vodacom)', color: '#E11D48' },
  { id: 'Airtel Money', label: 'Airtel Money', color: '#DC2626' },
  { id: 'Mixx by Yas', label: 'Mixx by Yas (Tigo)', color: '#2563EB' },
  { id: 'Halotel', label: 'Halotel (HaloPesa)', color: '#F97316' },
];

export function MobileMoneyModal({ product, onClose, onSuccess }: MobileMoneyModalProps) {
  const { user } = useMarketplace();
  const [provider, setProvider] = useState<MobileMoneyProvider>(
    user?.preferredNetwork ?? 'M-Pesa'
  );
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [error, setError] = useState('');
  const [step, setStep] = useState<'form' | 'confirmed'>('form');
  const [orderRef] = useState(() => generateReceiptCode());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateMobileMoneyPhone(phone);
    if (!check.valid) {
      setError(check.error ?? 'Invalid phone number.');
      return;
    }
    setError('');
    setStep('confirmed');
    onSuccess(provider, check.normalized);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
    >
      <div className="w-full max-w-md bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <h2 id="checkout-dialog-title" className="text-base font-semibold text-[#21252C] dark:text-white">
            {step === 'form' ? 'Mobile Money Checkout' : 'Payment Confirmed'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout dialog"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === 'form' ? (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">{product.category}</p>
                <p className="text-sm font-semibold text-[#21252C] dark:text-white truncate">
                  {product.title}
                </p>
              </div>
              <p className="text-base font-bold text-[#7A1424] dark:text-[#F8951E] tabular-nums shrink-0">
                {product.negotiable ? 'TZS 5,000' : formatPriceTzs(product)}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                Choose Mobile Money Network
              </label>
              <div className="grid grid-cols-1 gap-2">
                {PROVIDERS.map((p) => {
                  const active = provider === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setProvider(p.id)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? 'border-[#7A1424] bg-[#7A1424]/5 dark:border-[#F8951E] dark:bg-[#F8951E]/15 text-[#21252C] dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span className="text-sm font-medium">{p.label}</span>
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: active ? p.color : '#CBD5E1' }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="mobile-money-phone"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Phone Number for USSD Push
              </label>
              <div className="relative">
                <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="mobile-money-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="0754 123 456"
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                />
              </div>
              {error && (
                <p role="alert" className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                  {error}
                </p>
              )}
            </div>

            <div className="pt-1 flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 px-4 text-sm font-medium rounded-[10px] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 px-4 text-sm font-semibold rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white cursor-pointer"
              >
                Confirm Payment
              </button>
            </div>
          </form>
        ) : (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#21252C] dark:text-white">
                Unlocked Instantly
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Receipt <span className="font-mono font-semibold text-[#21252C] dark:text-white">{orderRef}</span> via {provider}. Your digital files are now available in your Library and on this page.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 px-4 text-sm font-semibold rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white cursor-pointer"
            >
              Access Files Now
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
