import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_PRIMARY_EMAIL,
  buildOrderPlacedAdminEmail,
  buildOrderPlacedCustomerEmail,
  buildOrderStatusUpdatedEmail,
  buildRawMimeMessage,
  buildWebsiteContactAdminEmail,
  deriveInitialOrderStatus,
  escapeHtml,
  isValidOrderStatus,
  normalizeLegacyOrderStatus,
  sanitizeEmailHeader,
} from './orderStatus';
import type { OrderRecord } from '../types';

const SAMPLE_ORDER: OrderRecord = {
  id: 'ord-1',
  orderCode: 'MNB-26123456',
  customerName: 'Ayşe <script>alert(1)</script>',
  customerEmail: 'customer@example.com',
  customerPhone: '0533 000 00 00',
  city: 'İstanbul',
  district: 'Kadıköy',
  address: 'Moda Cad. No: 12',
  postalCode: '34710',
  cargoProvider: 'yurtici',
  trackingNumber: 'YT-998877',
  paymentMethod: 'cash_on_delivery',
  paymentStatus: 'cash_on_delivery',
  orderStatus: 'processing',
  productionStatus: 'new_order',
  requiresApproval: false,
  items: [
    {
      id: 'item-1',
      kind: 'standard',
      name: 'Miniba Masal Müslin Set',
      unitPrice: 1290,
      quantity: 1,
      size: '70x130',
      image: '/img.jpg',
    },
  ],
  subtotal: 1290,
  discountAmount: 0,
  shippingCost: 89,
  vatIncludedAmount: 117.27,
  total: 1379,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

test('validates WooCommerce order statuses and derives initial status properly', () => {
  assert.equal(isValidOrderStatus('processing'), true);
  assert.equal(isValidOrderStatus('completed'), true);
  assert.equal(isValidOrderStatus('refunded'), true);
  assert.equal(isValidOrderStatus('not_a_status'), false);

  assert.equal(
    deriveInitialOrderStatus({
      paymentMethod: 'cash_on_delivery',
      paymentStatus: 'cash_on_delivery',
      requiresApproval: false,
    }),
    'processing'
  );
  assert.equal(
    deriveInitialOrderStatus({
      paymentMethod: 'bank_transfer',
      paymentStatus: 'awaiting_transfer',
      requiresApproval: false,
    }),
    'on_hold'
  );
  assert.equal(
    deriveInitialOrderStatus({
      paymentMethod: 'wave',
      paymentStatus: 'awaiting_wave_integration',
      requiresApproval: false,
    }),
    'pending'
  );
  assert.equal(
    normalizeLegacyOrderStatus({ productionStatus: 'delivered' }),
    'completed'
  );
});

test('routes admin notifications to mohsin13awan@gmail.com and escapes HTML safely', () => {
  assert.equal(ADMIN_PRIMARY_EMAIL, 'mohsin13awan@gmail.com');

  const custEmail = buildOrderPlacedCustomerEmail(SAMPLE_ORDER);
  assert.equal(custEmail.recipientEmail, 'customer@example.com');
  assert.match(custEmail.subject, /MNB-26123456/);
  assert.equal(custEmail.htmlBody.includes('<script>'), false);
  assert.equal(custEmail.htmlBody.includes('&lt;script&gt;'), true);

  const adminEmail = buildOrderPlacedAdminEmail(SAMPLE_ORDER);
  assert.equal(adminEmail.recipientEmail, 'mohsin13awan@gmail.com');
  assert.match(adminEmail.subject, /\[New Order\]/);

  const statusEmail = buildOrderStatusUpdatedEmail({
    order: { ...SAMPLE_ORDER, orderStatus: 'completed' },
    previousStatus: 'processing',
    newStatus: 'completed',
    note: 'Shipped with care <b>today</b>',
  });
  assert.equal(statusEmail.recipientEmail, 'customer@example.com');
  assert.match(statusEmail.subject, /Completed/);
  assert.equal(statusEmail.htmlBody.includes('&lt;b&gt;today&lt;/b&gt;'), true);

  const contactEmail = buildWebsiteContactAdminEmail({
    name: 'Visitor\r\nBcc: evil@attacker.com',
    email: 'visitor@example.com',
    message: 'Hello atelier!',
  });
  assert.equal(contactEmail.recipientEmail, 'mohsin13awan@gmail.com');
  assert.equal(contactEmail.subject.includes('\r'), false);
  assert.equal(contactEmail.subject.includes('\n'), false);
});

test('sanitizes headers and builds base64url MIME payloads for Gmail API', () => {
  assert.equal(sanitizeEmailHeader('Hello\r\nInjected: yes'), 'Hello Injected: yes');
  assert.equal(escapeHtml('A & B <C>'), 'A &amp; B &lt;C&gt;');

  const encoded = buildRawMimeMessage({
    to: 'customer@example.com',
    from: ADMIN_PRIMARY_EMAIL,
    subject: 'Order Status Updated — MNB-26123456',
    textBody: 'Your order is completed.',
    htmlBody: '<p>Your order is completed.</p>',
  });

  // Must be strict base64url (no +, /, or =)
  assert.equal(/[+/=]/.test(encoded), false);

  const decoded = Buffer.from(encoded.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  assert.match(decoded, /To: customer@example\.com/);
  assert.match(decoded, /From: Miniba Atelier <mohsin13awan@gmail\.com>/);
  assert.match(decoded, /MIME-Version: 1\.0/);
});
