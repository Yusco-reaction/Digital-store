import { Check, KeyRound, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import type { MobileMoneyProvider } from '../types/marketplace';
import { validateAccountSettings } from '../utils/account';
import { validateStrongPassword } from '../utils/security';

export function AccountSettingsModal() {
  const {
    user,
    accountModalOpen,
    setAccountModalOpen,
    updateUserAccount,
    userCreatorStatus,
    theme,
    toggleTheme,
    navigate,
  } = useMarketplace();

  const [newPassword, setNewPassword] = useState('');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [displayName, setDisplayName] = useState(user?.name ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [preferredNetwork, setPreferredNetwork] = useState<MobileMoneyProvider>(
    user?.preferredNetwork ?? 'M-Pesa'
  );
  const [notifyOrders, setNotifyOrders] = useState(user?.notifyOrders ?? true);
  const [notifyAdminReplies, setNotifyAdminReplies] = useState(user?.notifyAdminReplies ?? true);
  const [errors, setErrors] = useState<{
    displayName?: string;
    phone?: string;
    newPassword?: string;
  }>({});
  const [passwordSaved, setPasswordSaved] = useState(false);

  useEffect(() => {
    if (accountModalOpen && user) {
      setNewPassword('');
      setPhone(user.phone ?? '');
      setDisplayName(user.name ?? '');
      setBio(user.bio ?? '');
      setPreferredNetwork(user.preferredNetwork ?? 'M-Pesa');
      setNotifyOrders(user.notifyOrders ?? true);
      setNotifyAdminReplies(user.notifyAdminReplies ?? true);
      setErrors({});
      setPasswordSaved(false);
    }
  }, [accountModalOpen, user]);

  if (!accountModalOpen || !user) return null;

  const handleSavePassword = async () => {
    const strength = validateStrongPassword(newPassword.trim());
    if (!strength.valid) {
      setErrors((prev) => ({
        ...prev,
        newPassword: strength.error || 'Use a stronger password.',
      }));
      return;
    }
    setErrors((prev) => ({ ...prev, newPassword: undefined }));
    const res = await updateUserAccount({ newPassword: newPassword.trim() });
    if (!res.valid) {
      setErrors((prev) => ({
        ...prev,
        newPassword: res.error || 'Unable to update password.',
      }));
      return;
    }
    setNewPassword('');
    setPasswordSaved(true);
  };

  const handleSavePhone = async () => {
    const check = validateAccountSettings({
      displayName: displayName || user.name,
      phone,
    });
    if (check.errors.phone) {
      setErrors((prev) => ({ ...prev, phone: check.errors.phone }));
      return;
    }
    setErrors((prev) => ({ ...prev, phone: undefined }));
    await updateUserAccount({ phone });
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateAccountSettings({
      displayName,
      phone,
      newPassword,
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    if (newPassword.trim().length > 0) {
      const strength = validateStrongPassword(newPassword.trim());
      if (!strength.valid) {
        setErrors({ newPassword: strength.error });
        return;
      }
    }
    setErrors({});
    const res = await updateUserAccount({
      name: displayName,
      phone,
      bio,
      preferredNetwork,
      notifyOrders,
      notifyAdminReplies,
      newPassword: newPassword.trim().length > 0 ? newPassword.trim() : undefined,
    });
    if (!res.valid) {
      setErrors({ newPassword: res.error });
      return;
    }
    setAccountModalOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="my-account-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md max-h-[88vh] overflow-y-auto bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl">
        {/* Header matching Screenshot 3 */}
        <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#151B26]/95 backdrop-blur px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
          <span className="w-8" aria-hidden="true" />
          <h2
            id="my-account-modal-title"
            className="text-lg font-bold text-[#21252C] dark:text-white"
          >
            My Account
          </h2>
          <button
            type="button"
            onClick={() => setAccountModalOpen(false)}
            aria-label="Close My Account settings"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSaveAll} className="p-6 space-y-5">
          {/* Email (read-only as in Screenshot 3) */}
          <div>
            <label
              htmlFor="account-email"
              className="block text-sm font-medium text-[#21252C] dark:text-slate-200 mb-1.5"
            >
              Email
            </label>
            <input
              id="account-email"
              type="email"
              readOnly
              value={user.email}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400 cursor-not-allowed"
            />
          </div>

          {/* Change Password + Key Button (Screenshot 3) */}
          <div>
            <label
              htmlFor="account-new-password"
              className="block text-sm font-medium text-[#21252C] dark:text-slate-200 mb-1.5"
            >
              Change Password
            </label>
            <div className="flex items-center gap-2">
              <input
                id="account-new-password"
                type="password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setPasswordSaved(false);
                }}
                placeholder="At least 8 chars (letters + numbers)"
                className="flex-1 h-11 px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
              <button
                type="button"
                onClick={handleSavePassword}
                aria-label="Update password"
                className="h-11 px-4 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                {passwordSaved ? <Check className="w-4 h-4" /> : <KeyRound className="w-4 h-4" />}
              </button>
            </div>
            {errors.newPassword && (
              <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.newPassword}
              </p>
            )}
          </div>

          {/* Phone Number + Save Button (Screenshot 3) */}
          <div>
            <label
              htmlFor="account-phone"
              className="block text-sm font-medium text-[#21252C] dark:text-slate-200 mb-1.5"
            >
              Phone Number
            </label>
            <div className="flex items-center gap-2">
              <input
                id="account-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0652146418"
                className="flex-1 h-11 px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#21252C] dark:text-white tabular-nums focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
              <button
                type="button"
                onClick={handleSavePhone}
                className="h-11 px-4 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold shrink-0 transition-colors cursor-pointer"
              >
                Save
              </button>
            </div>
            {errors.phone && (
              <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.phone}
              </p>
            )}
          </div>

          {/* Display Name (Screenshot 3) */}
          <div>
            <label
              htmlFor="account-display-name"
              className="block text-sm font-medium text-[#21252C] dark:text-slate-200 mb-1.5"
            >
              Display Name
            </label>
            <input
              id="account-display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Joha Mkima"
              className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
            />
            {errors.displayName && (
              <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.displayName}
              </p>
            )}
          </div>

          {/* Extended Account Options ("na nyingine nyingi") */}
          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Additional Account Preferences
            </h3>

            <div>
              <label
                htmlFor="account-bio"
                className="block text-sm font-medium text-[#21252C] dark:text-slate-200 mb-1.5"
              >
                Profile Bio
              </label>
              <textarea
                id="account-bio"
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell buyers or creators a little about you..."
                className="w-full p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>

            <div>
              <label
                htmlFor="account-network"
                className="block text-sm font-medium text-[#21252C] dark:text-slate-200 mb-1.5"
              >
                Preferred Mobile Money Network
              </label>
              <select
                id="account-network"
                value={preferredNetwork}
                onChange={(e) => setPreferredNetwork(e.target.value as MobileMoneyProvider)}
                className="w-full h-11 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                <option value="M-Pesa">M-Pesa</option>
                <option value="Airtel Money">Airtel Money</option>
                <option value="Mixx by Yas">Mixx by Yas</option>
                <option value="Halotel">Halotel</option>
              </select>
            </div>

            <div className="space-y-2.5">
              <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                <span className="text-sm text-[#21252C] dark:text-slate-200">
                  Order &amp; download alerts
                </span>
                <input
                  type="checkbox"
                  checked={notifyOrders}
                  onChange={(e) => setNotifyOrders(e.target.checked)}
                  className="w-4 h-4 accent-[#7A1424] rounded cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                <span className="text-sm text-[#21252C] dark:text-slate-200">
                  Admin chat &amp; creator status updates
                </span>
                <input
                  type="checkbox"
                  checked={notifyAdminReplies}
                  onChange={(e) => setNotifyAdminReplies(e.target.checked)}
                  className="w-4 h-4 accent-[#7A1424] rounded cursor-pointer"
                />
              </label>
            </div>

            <div className="flex items-center justify-between py-2 border-t border-slate-100 dark:border-slate-800/80">
              <span className="text-sm text-[#21252C] dark:text-slate-200">
                Interface Theme
              </span>
              <button
                type="button"
                onClick={toggleTheme}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#21252C] dark:text-white inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-[#F8951E]" />
                    <span>Light Mode</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-[#7A1424]" />
                    <span>Dark Mode</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="w-4 h-4 text-[#7A1424] dark:text-[#F8951E] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#21252C] dark:text-white">
                    Publishing Access
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {userCreatorStatus === 'approved'
                      ? 'Approved Creator'
                      : userCreatorStatus === 'pending'
                        ? 'Pending Admin Approval'
                        : 'Customer Account'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAccountModalOpen(false);
                  navigate('/profile');
                }}
                className="text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:underline whitespace-nowrap cursor-pointer"
              >
                View Profile
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Save Account Changes
          </button>
        </form>
      </div>
    </div>
  );
}
