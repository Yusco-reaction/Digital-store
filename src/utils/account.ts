import type {
  CreatorRequest,
  CreatorRequestStatus,
  DirectMessage,
  SellerStatus,
  UserSession,
} from '../types/marketplace';
import { validateMobileMoneyPhone } from './marketplace';

export function deriveUserHandle(email: string): string {
  return email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '') || 'creator';
}

export function getCreatorRequestStatusForUser(
  user: UserSession | null,
  creatorRequests: CreatorRequest[],
  sellerStatuses: Record<string, SellerStatus>
): CreatorRequestStatus {
  if (!user) return 'none';
  const handle = deriveUserHandle(user.email);
  const directSellerStatus = sellerStatuses[handle];
  if (directSellerStatus === 'approved') return 'approved';
  if (directSellerStatus === 'suspended') return 'rejected';

  const matching = creatorRequests.find(
    (req) => req.userEmail.toLowerCase() === user.email.toLowerCase()
  );
  if (matching) {
    return matching.status;
  }

  return user.isSeller ? 'approved' : 'none';
}

export function canUserPublishToMarketplace(
  user: UserSession | null,
  creatorRequests: CreatorRequest[],
  sellerStatuses: Record<string, SellerStatus>
): boolean {
  if (!user) return false;
  return getCreatorRequestStatusForUser(user, creatorRequests, sellerStatuses) === 'approved';
}

export function validateAccountSettings(input: {
  displayName: string;
  phone: string;
  newPassword?: string;
}): {
  valid: boolean;
  errors: {
    displayName?: string;
    phone?: string;
    newPassword?: string;
  };
} {
  const errors: {
    displayName?: string;
    phone?: string;
    newPassword?: string;
  } = {};

  if (input.displayName.trim().length < 2) {
    errors.displayName = 'Display name must be at least 2 characters.';
  }

  const trimmedPhone = input.phone.trim();
  if (trimmedPhone.length > 0) {
    const phoneCheck = validateMobileMoneyPhone(trimmedPhone);
    if (!phoneCheck.valid) {
      errors.phone =
        phoneCheck.error ||
        'Enter a valid Tanzania phone number (e.g. 0712345678 or 0652146418).';
    }
  }

  const trimmedPassword = (input.newPassword ?? '').trim();
  if (trimmedPassword.length > 0 && trimmedPassword.length < 6) {
    errors.newPassword = 'New password must be at least 6 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateCreatorRequestForm(input: {
  tagline: string;
  reason: string;
}): {
  valid: boolean;
  errors: {
    tagline?: string;
    reason?: string;
  };
} {
  const errors: {
    tagline?: string;
    reason?: string;
  } = {};

  if (input.tagline.trim().length < 3) {
    errors.tagline = 'Enter your creator niche or specialty (at least 3 characters).';
  }
  if (input.reason.trim().length < 10) {
    errors.reason = 'Briefly describe what you plan to publish (at least 10 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface DirectMessageThread {
  userEmail: string;
  userName: string;
  messages: DirectMessage[];
  lastMessage: DirectMessage;
  unreadForAdmin: number;
}

export function groupDirectMessageThreads(
  messages: DirectMessage[],
  query = ''
): DirectMessageThread[] {
  const byEmail = new Map<string, DirectMessage[]>();
  for (const msg of messages) {
    const key = msg.userEmail.toLowerCase();
    const list = byEmail.get(key) ?? [];
    list.push(msg);
    byEmail.set(key, list);
  }

  const threads: DirectMessageThread[] = [];
  for (const [, msgs] of byEmail.entries()) {
    const sorted = [...msgs].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const lastMessage = sorted[sorted.length - 1];
    const latestUserMsg = [...sorted].reverse().find((m) => m.sender === 'user');
    const userName = latestUserMsg?.userName ?? lastMessage.userName;
    const unreadForAdmin = sorted.filter((m) => m.sender === 'user' && !m.readByAdmin).length;
    threads.push({
      userEmail: lastMessage.userEmail,
      userName,
      messages: sorted,
      lastMessage,
      unreadForAdmin,
    });
  }

  threads.sort((a, b) => b.lastMessage.createdAt.localeCompare(a.lastMessage.createdAt));

  const q = query.trim().toLowerCase();
  if (!q) return threads;

  return threads.filter(
    (t) =>
      t.userName.toLowerCase().includes(q) ||
      t.userEmail.toLowerCase().includes(q) ||
      t.messages.some((m) => m.body.toLowerCase().includes(q))
  );
}
