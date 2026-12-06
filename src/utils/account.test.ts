import test from 'node:test';
import assert from 'node:assert/strict';
import type { CreatorRequest, DirectMessage, UserSession } from '../types/marketplace';
import {
  buildAdminDirectContactRecipients,
  canUserPublishToMarketplace,
  countUnreadAdminRepliesForUser,
  deriveUserHandle,
  getCreatorRequestStatusForUser,
  groupDirectMessageThreads,
  validateAccountSettings,
  validateCreatorRequestForm,
} from './account';

const SAMPLE_CUSTOMER: UserSession = {
  id: 'usr-joha@example.com',
  name: 'Joha Mkima',
  email: 'johamkima@gmail.com',
  isSeller: false,
};

test('new customers require admin approval before publishing to marketplace', () => {
  assert.equal(canUserPublishToMarketplace(null, [], {}), false);
  assert.equal(canUserPublishToMarketplace(SAMPLE_CUSTOMER, [], {}), false);
  assert.equal(getCreatorRequestStatusForUser(SAMPLE_CUSTOMER, [], {}), 'none');

  const pendingReq: CreatorRequest = {
    id: 'req-1',
    userId: SAMPLE_CUSTOMER.id,
    userEmail: SAMPLE_CUSTOMER.email,
    userName: SAMPLE_CUSTOMER.name,
    handle: deriveUserHandle(SAMPLE_CUSTOMER.email),
    tagline: 'Swahili AI Guides',
    reason: 'I want to publish digital PDF guides and courses on Ibnstore.',
    status: 'pending',
    createdAt: '2026-11-30T10:00:00.000Z',
  };

  assert.equal(getCreatorRequestStatusForUser(SAMPLE_CUSTOMER, [pendingReq], {}), 'pending');
  assert.equal(canUserPublishToMarketplace(SAMPLE_CUSTOMER, [pendingReq], {}), false);

  const approvedReq: CreatorRequest = { ...pendingReq, status: 'approved' };
  assert.equal(getCreatorRequestStatusForUser(SAMPLE_CUSTOMER, [approvedReq], {}), 'approved');
  assert.equal(canUserPublishToMarketplace(SAMPLE_CUSTOMER, [approvedReq], {}), true);

  // Admin sellerStatuses override takes immediate precedence
  assert.equal(
    canUserPublishToMarketplace(SAMPLE_CUSTOMER, [pendingReq], {
      [deriveUserHandle(SAMPLE_CUSTOMER.email)]: 'approved',
    }),
    true
  );
  assert.equal(
    getCreatorRequestStatusForUser(SAMPLE_CUSTOMER, [approvedReq], {
      [deriveUserHandle(SAMPLE_CUSTOMER.email)]: 'suspended',
    }),
    'rejected'
  );
});

test('validateAccountSettings enforces display name, optional phone format, and optional password length', () => {
  assert.equal(
    validateAccountSettings({
      displayName: 'Joha Mkima',
      phone: '0652146418',
      newPassword: '',
    }).valid,
    true
  );

  const badPhone = validateAccountSettings({
    displayName: 'Joha Mkima',
    phone: '12345',
  });
  assert.equal(badPhone.valid, false);
  assert.ok(badPhone.errors.phone);

  const shortPassword = validateAccountSettings({
    displayName: 'Joha Mkima',
    phone: '',
    newPassword: '123',
  });
  assert.equal(shortPassword.valid, false);
  assert.ok(shortPassword.errors.newPassword);

  const badName = validateAccountSettings({
    displayName: 'A',
    phone: '0712345678',
  });
  assert.equal(badName.valid, false);
  assert.ok(badName.errors.displayName);
});

test('validateCreatorRequestForm requires meaningful tagline and reason', () => {
  const invalid = validateCreatorRequestForm({ tagline: 'ab', reason: 'short' });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.tagline);
  assert.ok(invalid.errors.reason);

  const valid = validateCreatorRequestForm({
    tagline: 'Graphic Design & E-books',
    reason: 'I create Swahili graphic design templates and tutorials.',
  });
  assert.equal(valid.valid, true);
});

test('groupDirectMessageThreads organizes messages per customer and tracks unread admin counts', () => {
  const messages: DirectMessage[] = [
    {
      id: 'm1',
      userEmail: 'johamkima@gmail.com',
      userName: 'Joha Mkima',
      sender: 'user',
      body: 'Habari Admin Ibn rashidy',
      createdAt: '2026-11-30T08:00:00.000Z',
      readByAdmin: false,
    },
    {
      id: 'm2',
      userEmail: 'amani@example.com',
      userName: 'Amani Juma',
      sender: 'user',
      body: 'Naomba msaada wa malipo',
      createdAt: '2026-11-30T09:00:00.000Z',
      readByAdmin: true,
    },
    {
      id: 'm3',
      userEmail: 'johamkima@gmail.com',
      userName: 'Ibn rashidy (Admin)',
      sender: 'admin',
      body: 'Karibu Joha! Nakusaidiaje?',
      createdAt: '2026-11-30T09:30:00.000Z',
      readByAdmin: true,
    },
  ];

  const allThreads = groupDirectMessageThreads(messages);
  assert.equal(allThreads.length, 2);
  assert.equal(allThreads[0].userEmail, 'johamkima@gmail.com');
  assert.equal(allThreads[0].userName, 'Joha Mkima');
  assert.equal(allThreads[0].unreadForAdmin, 1);
  assert.equal(allThreads[0].messages.length, 2);

  const filtered = groupDirectMessageThreads(messages, 'malipo');
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].userEmail, 'amani@example.com');
});

test('countUnreadAdminRepliesForUser and buildAdminDirectContactRecipients link users and admin threads', () => {
  const messages: DirectMessage[] = [
    {
      id: 'm1',
      userEmail: 'johamkima@gmail.com',
      userName: 'Joha Mkima',
      sender: 'admin',
      body: 'Tumepokea ujumbe wako.',
      createdAt: '2026-12-01T10:00:00.000Z',
      readByAdmin: true,
      readByUser: false,
    },
    {
      id: 'm2',
      userEmail: 'johamkima@gmail.com',
      userName: 'Joha Mkima',
      sender: 'admin',
      body: 'Tayari imekamilika.',
      createdAt: '2026-12-01T10:05:00.000Z',
      readByAdmin: true,
      readByUser: true,
    },
  ];
  assert.equal(countUnreadAdminRepliesForUser(messages, 'johamkima@gmail.com'), 1);
  assert.equal(countUnreadAdminRepliesForUser(messages, 'other@example.com'), 0);

  const threads = groupDirectMessageThreads(messages);
  const recipients = buildAdminDirectContactRecipients(
    [
      {
        handle: 'salim',
        name: 'Salim Studio',
        tagline: 'Design',
        bio: 'Bio',
        initials: 'SS',
        accentColor: '#7A1424',
        verified: true,
        followersCount: 12,
        email: 'salim@example.com',
      },
    ],
    [],
    threads,
    SAMPLE_CUSTOMER
  );
  assert.equal(recipients.length, 2);
  assert.equal(recipients[0].email, 'johamkima@gmail.com');
  assert.equal(recipients[1].email, 'salim@example.com');
});
