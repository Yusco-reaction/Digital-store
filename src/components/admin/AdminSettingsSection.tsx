import {
  CheckCircle2,
  Database,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Moon,
  RotateCcw,
  Save,
  ShieldCheck,
  Sliders,
  Sun,
  Upload,
  UserCog,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useMarketplace } from '../../context/MarketplaceContext';
import {
  downloadLegacyBackupJson,
  hasLegacyLocalStorageData,
  importLegacyBackupToSupabase,
  readLegacyLocalStorageJson,
  type LegacyMigrationResult,
} from '../../services/legacyMigration';
import type { AdminDashboardTabId } from '../../types/marketplace';
import {
  enrollAdminTotpFactor,
  getAdminMfaStatus,
  unenrollAdminTotpFactor,
  verifyAdminTotpCode,
} from '../../services/supabaseData';
import { calculatePlatformFee, validateAdminProfileSettings } from '../../utils/admin';
import { validateJsonBackupFile } from '../../utils/security';

interface AdminSettingsSectionProps {
  onOpenContactSettings?: () => void;
}

export function AdminSettingsSection({ onOpenContactSettings }: AdminSettingsSectionProps) {
  const {
    adminSettings,
    siteContent,
    updateAdminSettings,
    changeAdminPassword,
    resetAdminPreferences,
    adminSignOut,
    refreshMarketplaceData,
    notify,
    theme,
    toggleTheme,
  } = useMarketplace();

  // Profile & Identity state
  const [displayName, setDisplayName] = useState(adminSettings.displayName);
  const [email, setEmail] = useState(adminSettings.email);
  const [roleLabel, setRoleLabel] = useState(adminSettings.roleLabel);
  const [supportBio, setSupportBio] = useState(adminSettings.supportBio);
  const [profileErrors, setProfileErrors] = useState<{
    displayName?: string;
    email?: string;
    roleLabel?: string;
  }>({});
  const [profileSaved, setProfileSaved] = useState(false);

  // Security & Password state
  const [currentPasscode, setCurrentPasscode] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<{
    currentPasscode?: string;
    newPasscode?: string;
    confirmPasscode?: string;
  }>({});
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  // Marketplace & Dashboard governance state
  const [platformFeeInput, setPlatformFeeInput] = useState(
    String(adminSettings.platformFeePercent)
  );
  const [defaultAdminTab, setDefaultAdminTab] = useState<AdminDashboardTabId>(
    adminSettings.defaultAdminTab
  );
  const [requireListingApproval, setRequireListingApproval] = useState(
    adminSettings.requireListingApproval
  );
  const [allowCreatorRequests, setAllowCreatorRequests] = useState(
    adminSettings.allowCreatorRequests
  );
  const [allowProductComments, setAllowProductComments] = useState(
    adminSettings.allowProductComments
  );
  const [requireSignInOnVisit, setRequireSignInOnVisit] = useState(
    adminSettings.requireSignInOnVisit
  );
  const [govErrors, setGovErrors] = useState<{ platformFeePercent?: string }>({});
  const [govSaved, setGovSaved] = useState(false);

  // Phase 6: Legacy localStorage migration state
  const [hasLegacyData] = useState(() => hasLegacyLocalStorageData());
  const [migrationJson, setMigrationJson] = useState('');
  const [migrating, setMigrating] = useState(false);
  const [migrationResult, setMigrationResult] = useState<LegacyMigrationResult | null>(null);

  // Two-Factor Authentication (TOTP) state
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState<string | undefined>(undefined);
  const [mfaEnrollDraft, setMfaEnrollDraft] = useState<{
    factorId: string;
    qrCodeSvg: string;
    secret: string;
  } | null>(null);
  const [mfaVerifyCode, setMfaVerifyCode] = useState('');
  const [mfaBusy, setMfaBusy] = useState(false);
  const [mfaError, setMfaError] = useState('');

  useEffect(() => {
    void getAdminMfaStatus()
      .then((res) => {
        setMfaEnabled(res.enabled);
        setMfaFactorId(res.factorId);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setDisplayName(adminSettings.displayName);
    setEmail(adminSettings.email);
    setRoleLabel(adminSettings.roleLabel);
    setSupportBio(adminSettings.supportBio);
    setPlatformFeeInput(String(adminSettings.platformFeePercent));
    setDefaultAdminTab(adminSettings.defaultAdminTab);
    setRequireListingApproval(adminSettings.requireListingApproval);
    setAllowCreatorRequests(adminSettings.allowCreatorRequests);
    setAllowProductComments(adminSettings.allowProductComments);
    setRequireSignInOnVisit(adminSettings.requireSignInOnVisit);
  }, [adminSettings]);

  const parsedFee = Number(platformFeeInput);
  const sampleSplit = calculatePlatformFee(
    10000,
    Number.isFinite(parsedFee) ? Math.min(0.35, Math.max(0, parsedFee / 100)) : 0.1
  );

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateAdminProfileSettings({
      displayName,
      email,
      roleLabel,
      platformFeePercent: adminSettings.platformFeePercent,
    });
    if (!check.valid) {
      setProfileErrors(check.errors);
      setProfileSaved(false);
      return;
    }
    setProfileErrors({});
    updateAdminSettings(
      {
        displayName: displayName.trim(),
        email: email.trim().toLowerCase(),
        roleLabel: roleLabel.trim(),
        supportBio: supportBio.trim() || 'Super Admin · Direct Ibnstore Support',
      },
      'Admin name & profile settings saved'
    );
    setProfileSaved(true);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingPassword(true);
    try {
      const result = await changeAdminPassword({
        currentPasscode,
        newPasscode,
        confirmPasscode,
      });
      if (!result.valid) {
        setPasswordErrors(result.errors);
        setPasswordSuccess(false);
        return;
      }
      setPasswordErrors({});
      setCurrentPasscode('');
      setNewPasscode('');
      setConfirmPasscode('');
      setPasswordSuccess(true);
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleSaveGovernance = (e: React.FormEvent) => {
    e.preventDefault();
    const feeVal = Number(platformFeeInput);
    const check = validateAdminProfileSettings({
      displayName: adminSettings.displayName,
      email: adminSettings.email,
      roleLabel: adminSettings.roleLabel,
      platformFeePercent: feeVal,
    });
    if (!check.valid && check.errors.platformFeePercent) {
      setGovErrors({ platformFeePercent: check.errors.platformFeePercent });
      setGovSaved(false);
      return;
    }
    setGovErrors({});
    updateAdminSettings(
      {
        platformFeePercent: Math.round(feeVal),
        defaultAdminTab,
        requireListingApproval,
        allowCreatorRequests,
        allowProductComments,
        requireSignInOnVisit,
      },
      'Marketplace & dashboard controls saved'
    );
    setGovSaved(true);
  };

  const handleImportLegacyJson = async (raw: string) => {
    if (!raw.trim()) {
      notify('Paste backup JSON or load from browser storage first.', 'error');
      return;
    }
    setMigrating(true);
    try {
      const result = await importLegacyBackupToSupabase(raw);
      setMigrationResult(result);
      if (result.ok) {
        await refreshMarketplaceData();
        notify('Legacy data imported into Supabase successfully', 'success');
      } else if (result.error) {
        notify(result.error, 'error');
      }
    } finally {
      setMigrating(false);
    }
  };

  const handleStartMfaEnrollment = async () => {
    setMfaError('');
    setMfaBusy(true);
    try {
      const enrolled = await enrollAdminTotpFactor(`Ibnstore Admin (${email})`);
      setMfaEnrollDraft(enrolled);
      setMfaVerifyCode('');
    } catch (err) {
      setMfaError(err instanceof Error ? err.message : 'Unable to start 2FA setup.');
    } finally {
      setMfaBusy(false);
    }
  };

  const handleConfirmMfaEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaEnrollDraft) return;
    setMfaError('');
    setMfaBusy(true);
    try {
      await verifyAdminTotpCode(mfaEnrollDraft.factorId, mfaVerifyCode);
      setMfaEnabled(true);
      setMfaFactorId(mfaEnrollDraft.factorId);
      setMfaEnrollDraft(null);
      setMfaVerifyCode('');
      notify('Authenticator 2FA enabled for Admin login.', 'success');
    } catch (err) {
      setMfaError(err instanceof Error ? err.message : 'Verification code invalid.');
    } finally {
      setMfaBusy(false);
    }
  };

  const handleDisableMfa = async () => {
    if (!mfaFactorId) return;
    setMfaError('');
    setMfaBusy(true);
    try {
      await unenrollAdminTotpFactor(mfaFactorId);
      setMfaEnabled(false);
      setMfaFactorId(undefined);
      notify('Two-factor authentication disabled.', 'info');
    } catch (err) {
      setMfaError(err instanceof Error ? err.message : 'Unable to disable 2FA.');
    } finally {
      setMfaBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {/* Card 1: Admin Profile & Identity */}
        <section className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] flex items-center justify-center shrink-0">
                <UserCog className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#21252C] dark:text-white">
                  Admin Profile &amp; Name
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Update your display name, sign-in email, and public admin support identity.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label
                htmlFor="admin-set-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Admin Display Name
              </label>
              <input
                id="admin-set-name"
                type="text"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  setProfileSaved(false);
                }}
                placeholder="Ibn rashidy"
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
              {profileErrors.displayName && (
                <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {profileErrors.displayName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-set-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Administrator Sign-In Email
              </label>
              <input
                id="admin-set-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setProfileSaved(false);
                }}
                placeholder="admin@yourdomain.com"
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-mono text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
              {profileErrors.email && (
                <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {profileErrors.email}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="admin-set-role"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Admin Role Title
                </label>
                <input
                  id="admin-set-role"
                  type="text"
                  value={roleLabel}
                  onChange={(e) => {
                    setRoleLabel(e.target.value);
                    setProfileSaved(false);
                  }}
                  placeholder="Super Admin"
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                />
                {profileErrors.roleLabel && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {profileErrors.roleLabel}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="admin-set-bio"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Direct Support Tagline
                </label>
                <input
                  id="admin-set-bio"
                  type="text"
                  value={supportBio}
                  onChange={(e) => {
                    setSupportBio(e.target.value);
                    setProfileSaved(false);
                  }}
                  placeholder="Super Admin · Direct Ibnstore Support"
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5 text-xs">
                <p className="font-semibold text-[#21252C] dark:text-white">
                  User Portal (/more) Help Desk Channels
                </p>
                <p className="text-slate-500 dark:text-slate-400 truncate">
                  Phone: {siteContent.supportPhone || 'None'} · WhatsApp: {siteContent.whatsappNumber || 'None'} · {siteContent.socialLinks.filter((s) => s.visible).length} Socials
                </p>
              </div>
              {onOpenContactSettings && (
                <button
                  type="button"
                  onClick={onOpenContactSettings}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151B26] text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap self-start sm:self-auto cursor-pointer"
                >
                  Edit Phone, WhatsApp &amp; Socials
                </button>
              )}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              {profileSaved ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  Profile changes saved
                </span>
              ) : (
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Updates Admin Portal header, direct chat, More help desk, and admin posts.
                </span>
              )}
              <button
                type="submit"
                className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save Admin Profile</span>
              </button>
            </div>
          </form>
        </section>

        {/* Card 2: Security & Password */}
        <section className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#21252C] dark:text-white">
                  Security &amp; Admin Password
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {adminSettings.passwordUpdatedAt
                    ? `Password updated ${new Date(adminSettings.passwordUpdatedAt).toLocaleDateString()}`
                    : 'Managed securely via Supabase Auth.'}
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div>
              <label
                htmlFor="admin-sec-current"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Current Admin Password
              </label>
              <div className="relative">
                <input
                  id="admin-sec-current"
                  type={showCurrentPass ? 'text' : 'password'}
                  value={currentPasscode}
                  onChange={(e) => {
                    setCurrentPasscode(e.target.value);
                    setPasswordSuccess(false);
                  }}
                  placeholder="Enter current password"
                  className="w-full h-10 pl-3.5 pr-10 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPass((v) => !v)}
                  aria-label={showCurrentPass ? 'Hide current password' : 'Show current password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {passwordErrors.currentPasscode && (
                <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {passwordErrors.currentPasscode}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="admin-sec-new"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="admin-sec-new"
                    type={showNewPass ? 'text' : 'password'}
                    value={newPasscode}
                    onChange={(e) => {
                      setNewPasscode(e.target.value);
                      setPasswordSuccess(false);
                    }}
                    placeholder="At least 8 characters (letters + numbers)"
                    className="w-full h-10 pl-3.5 pr-10 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass((v) => !v)}
                    aria-label={showNewPass ? 'Hide new password' : 'Show new password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {passwordErrors.newPasscode && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {passwordErrors.newPasscode}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="admin-sec-confirm"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Confirm New Password
                </label>
                <input
                  id="admin-sec-confirm"
                  type={showNewPass ? 'text' : 'password'}
                  value={confirmPasscode}
                  onChange={(e) => {
                    setConfirmPasscode(e.target.value);
                    setPasswordSuccess(false);
                  }}
                  placeholder="Repeat new password"
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                />
                {passwordErrors.confirmPasscode && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {passwordErrors.confirmPasscode}
                  </p>
                )}
              </div>
            </div>

            {passwordSuccess && (
              <p
                role="status"
                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                Password updated. Future Admin sign-ins require the new password.
              </p>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => void adminSignOut()}
                className="px-3.5 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Lock &amp; Sign Out Now</span>
              </button>

              <button
                type="submit"
                disabled={updatingPassword}
                className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                <span>{updatingPassword ? 'Updating...' : 'Update Password'}</span>
              </button>
            </div>
          </form>

          {/* Authenticator 2FA Panel */}
          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-[#21252C] dark:text-white">
                  Two-Factor Authentication (Authenticator App)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {mfaEnabled
                    ? 'Active: every Admin sign-in requires a 6-digit single-use TOTP code.'
                    : 'Protect Admin login with Google Authenticator, Authy, or 1Password.'}
                </p>
              </div>
              {mfaEnabled ? (
                <button
                  type="button"
                  disabled={mfaBusy}
                  onClick={() => void handleDisableMfa()}
                  className="px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer disabled:opacity-60"
                >
                  {mfaBusy ? 'Updating...' : 'Disable 2FA'}
                </button>
              ) : (
                !mfaEnrollDraft && (
                  <button
                    type="button"
                    disabled={mfaBusy}
                    onClick={() => void handleStartMfaEnrollment()}
                    className="px-3 py-1.5 rounded-lg bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-xs font-semibold hover:opacity-90 cursor-pointer disabled:opacity-60"
                  >
                    {mfaBusy ? 'Loading...' : 'Enable 2FA'}
                  </button>
                )
              )}
            </div>

            {mfaEnrollDraft && (
              <form
                onSubmit={handleConfirmMfaEnrollment}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <img
                    src={mfaEnrollDraft.qrCodeSvg}
                    alt="Scan QR code with your authenticator app"
                    className="w-28 h-28 rounded-lg bg-white p-1.5 border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0 space-y-1 text-xs">
                    <p className="font-semibold text-[#21252C] dark:text-white">
                      Scan with your authenticator app
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Or enter setup key manually:
                    </p>
                    <p className="font-mono text-[11px] break-all text-[#7A1424] dark:text-[#F8951E]">
                      {mfaEnrollDraft.secret}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    value={mfaVerifyCode}
                    onChange={(e) => setMfaVerifyCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    aria-label="Authenticator verification code"
                    className="flex-1 min-w-[140px] h-9 px-3 rounded-lg bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-700 text-xs font-mono tracking-widest text-[#21252C] dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={mfaBusy || mfaVerifyCode.trim().length < 6}
                    className="h-9 px-3.5 rounded-lg bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    Verify &amp; Activate
                  </button>
                  <button
                    type="button"
                    onClick={() => setMfaEnrollDraft(null)}
                    className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {mfaError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {mfaError}
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Card 3: Marketplace & Dashboard Controls */}
      <section className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] flex items-center justify-center shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#21252C] dark:text-white">
                Dashboard &amp; Marketplace Controls
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configure platform commission rate, portal access behavior, and storefront moderation rules.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#21252C] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[#F8951E]" />
                <span>Switch to Light Theme</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#7A1424]" />
                <span>Switch to Dark Theme</span>
              </>
            )}
          </button>
        </div>

        <form onSubmit={handleSaveGovernance} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="admin-set-fee"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Platform Commission Rate (%)
              </label>
              <input
                id="admin-set-fee"
                type="number"
                min={0}
                max={35}
                value={platformFeeInput}
                onChange={(e) => {
                  setPlatformFeeInput(e.target.value);
                  setGovSaved(false);
                }}
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
              <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                Sample TZS 10,000 sale: Admin TZS {sampleSplit.feeTzs.toLocaleString('en-US')} · Seller TZS{' '}
                {sampleSplit.netPayoutTzs.toLocaleString('en-US')}
              </p>
              {govErrors.platformFeePercent && (
                <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {govErrors.platformFeePercent}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-set-default-tab"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Default Admin Landing Section
              </label>
              <select
                id="admin-set-default-tab"
                value={defaultAdminTab}
                onChange={(e) => {
                  setDefaultAdminTab(e.target.value as AdminDashboardTabId);
                  setGovSaved(false);
                }}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              >
                <option value="overview">Overview</option>
                <option value="listings">Products &amp; Services</option>
                <option value="posts">Posts &amp; Comments</option>
                <option value="carousel">Home Carousel</option>
                <option value="pages">More &amp; Pages</option>
                <option value="sellers">Sellers &amp; Requests</option>
                <option value="orders">Orders &amp; Payouts</option>
                <option value="messages">Direct Messages</option>
                <option value="settings">Admin Settings</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={requireSignInOnVisit}
                onChange={(e) => {
                  setRequireSignInOnVisit(e.target.checked);
                  setGovSaved(false);
                }}
                className="mt-0.5 w-4 h-4 accent-[#7A1424] rounded cursor-pointer"
              />
              <div>
                <p className="text-xs font-bold text-[#21252C] dark:text-white">
                  Require password sign-in on every visit
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Enforces strict Admin re-authentication rules across Admin portal sessions.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={requireListingApproval}
                onChange={(e) => {
                  setRequireListingApproval(e.target.checked);
                  setGovSaved(false);
                }}
                className="mt-0.5 w-4 h-4 accent-[#7A1424] rounded cursor-pointer"
              />
              <div>
                <p className="text-xs font-bold text-[#21252C] dark:text-white">
                  Require Admin approval for new seller listings
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  New products posted from Creator Studio wait in Pending Approvals before going live.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={allowCreatorRequests}
                onChange={(e) => {
                  setAllowCreatorRequests(e.target.checked);
                  setGovSaved(false);
                }}
                className="mt-0.5 w-4 h-4 accent-[#7A1424] rounded cursor-pointer"
              />
              <div>
                <p className="text-xs font-bold text-[#21252C] dark:text-white">
                  Accept creator &amp; publisher applications
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Allow registered customers to request publishing access from their Profile page.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={allowProductComments}
                onChange={(e) => {
                  setAllowProductComments(e.target.checked);
                  setGovSaved(false);
                }}
                className="mt-0.5 w-4 h-4 accent-[#7A1424] rounded cursor-pointer"
              />
              <div>
                <p className="text-xs font-bold text-[#21252C] dark:text-white">
                  Enable customer comments on product pages
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Show the public comments composer on Storefront product detail pages.
                </p>
              </div>
            </label>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={resetAdminPreferences}
                className="px-3.5 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Preferences</span>
              </button>
              {govSaved && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  Saved
                </span>
              )}
            </div>

            <button
              type="submit"
              className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Dashboard Settings</span>
            </button>
          </div>
        </form>
      </section>

      {/* Card 4: Legacy localStorage Export & Supabase Import Migration */}
      <section className="bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#21252C] dark:text-white">
                Legacy Browser Data Export &amp; Migration
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Safely export pre-Supabase localStorage marketplace records and import them without duplicates.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasLegacyData && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const ok = downloadLegacyBackupJson();
                    notify(ok ? 'Downloaded legacy JSON backup' : 'No local backup found', ok ? 'success' : 'error');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#21252C] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Backup JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const raw = readLegacyLocalStorageJson();
                    if (raw) setMigrationJson(raw);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#7A1424]/10 dark:bg-[#F8951E]/15 text-[#7A1424] dark:text-[#F8951E] text-xs font-semibold cursor-pointer"
                >
                  Load From Browser
                </button>
              </>
            )}
            <label className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#21252C] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Load .JSON File</span>
              <input
                type="file"
                accept="application/json,.json"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  const checked = await validateJsonBackupFile(file);
                  if (!checked.valid || checked.data === undefined) {
                    notify(checked.error || 'Invalid JSON backup file.', 'error');
                    return;
                  }
                  setMigrationJson(JSON.stringify(checked.data, null, 2));
                }}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <textarea
          rows={3}
          aria-label="Legacy JSON backup payload"
          value={migrationJson}
          onChange={(e) => setMigrationJson(e.target.value)}
          placeholder="Paste legacy ibnstore_marketplace_state_v1 JSON or load a .json backup file to import into Supabase..."
          className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424]"
        />

        {migrationResult && (
          <div
            role="status"
            className={`p-3 rounded-xl text-xs border ${
              migrationResult.ok
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300'
                : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
            }`}
          >
            {migrationResult.ok ? (
              <span>
                Imported {migrationResult.imported.creators} creators,{' '}
                {migrationResult.imported.products} products,{' '}
                {migrationResult.imported.posts} posts,{' '}
                {migrationResult.imported.requests} seller requests,{' '}
                {migrationResult.imported.messages} messages,{' '}
                {migrationResult.imported.slides} slides ({migrationResult.skippedDuplicates} duplicates skipped).
              </span>
            ) : (
              <span>{migrationResult.error}</span>
            )}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            disabled={migrating || !migrationJson.trim()}
            onClick={() => void handleImportLegacyJson(migrationJson)}
            className="px-4 py-2 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <Database className="w-4 h-4" />
            <span>{migrating ? 'Migrating...' : 'Import Into Supabase'}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
