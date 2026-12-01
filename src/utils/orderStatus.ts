import type {
  Language,
  OrderRecord,
  OrderStatus,
} from '../types.ts';

export const ADMIN_PRIMARY_EMAIL = 'mohsin13awan@gmail.com';

export const ORDER_STATUS_LIST: OrderStatus[] = [
  'pending',
  'processing',
  'on_hold',
  'completed',
  'cancelled',
  'refunded',
  'failed',
];

export interface OrderStatusMeta {
  status: OrderStatus;
  tr: string;
  en: string;
  fr: string;
  descriptionTr: string;
  descriptionEn: string;
  descriptionFr: string;
  badgeClass: string;
  dotClass: string;
}

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  pending: {
    status: 'pending',
    tr: 'Ödeme Bekleniyor',
    en: 'Pending Payment',
    fr: 'En attente de paiement',
    descriptionTr: 'Sipariş oluşturuldu, ödeme onayı bekleniyor.',
    descriptionEn: 'Order received, awaiting payment confirmation.',
    descriptionFr: 'Commande reçue, en attente de confirmation de paiement.',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    dotClass: 'bg-amber-500',
  },
  processing: {
    status: 'processing',
    tr: 'İşleniyor / Hazırlanıyor',
    en: 'Processing',
    fr: 'En cours de traitement',
    descriptionTr: 'Siparişiniz atölyemizde hazırlanıyor ve üretim sürecinde.',
    descriptionEn: 'Your order is confirmed and being prepared in our atelier.',
    descriptionFr: 'Votre commande est confirmée et en cours de préparation.',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-300',
    dotClass: 'bg-sky-500',
  },
  on_hold: {
    status: 'on_hold',
    tr: 'Beklemede (On Hold)',
    en: 'On Hold',
    fr: 'En attente',
    descriptionTr: 'Havale onayı veya atölye tasarım incelemesi bekleniyor.',
    descriptionEn: 'Awaiting bank transfer confirmation or atelier design review.',
    descriptionFr: 'En attente de virement ou de validation atelier.',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-300',
    dotClass: 'bg-orange-500',
  },
  completed: {
    status: 'completed',
    tr: 'Tamamlandı',
    en: 'Completed',
    fr: 'Terminée',
    descriptionTr: 'Siparişiniz tamamlandı ve teslim edildi.',
    descriptionEn: 'Your order is complete and fulfilled.',
    descriptionFr: 'Votre commande est terminée et livrée.',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    dotClass: 'bg-emerald-600',
  },
  cancelled: {
    status: 'cancelled',
    tr: 'İptal Edildi',
    en: 'Cancelled',
    fr: 'Annulée',
    descriptionTr: 'Sipariş iptal edildi.',
    descriptionEn: 'This order has been cancelled.',
    descriptionFr: 'Cette commande a été annulée.',
    badgeClass: 'bg-stone-100 text-stone-700 border-stone-300',
    dotClass: 'bg-stone-500',
  },
  refunded: {
    status: 'refunded',
    tr: 'İade Edildi (Refunded)',
    en: 'Refunded',
    fr: 'Remboursée',
    descriptionTr: 'Sipariş tutarı müşteriye iade edildi.',
    descriptionEn: 'Order payment has been refunded.',
    descriptionFr: 'Le paiement de la commande a été remboursé.',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-300',
    dotClass: 'bg-purple-600',
  },
  failed: {
    status: 'failed',
    tr: 'Başarısız',
    en: 'Failed',
    fr: 'Échouée',
    descriptionTr: 'Ödeme veya işlem tamamlanamadı.',
    descriptionEn: 'Payment failed or was declined.',
    descriptionFr: 'Le paiement a échoué ou a été refusé.',
    badgeClass: 'bg-red-50 text-red-800 border-red-300',
    dotClass: 'bg-red-600',
  },
};

export function isValidOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && ORDER_STATUS_LIST.includes(value as OrderStatus);
}

export function localizeOrderStatus(status: OrderStatus | undefined, lang: Language = 'en'): string {
  const safe = status && ORDER_STATUS_META[status] ? status : 'pending';
  return ORDER_STATUS_META[safe][lang] || ORDER_STATUS_META[safe].en;
}

export function localizeOrderStatusDescription(
  status: OrderStatus | undefined,
  lang: Language = 'en'
): string {
  const safe = status && ORDER_STATUS_META[status] ? status : 'pending';
  if (lang === 'tr') return ORDER_STATUS_META[safe].descriptionTr;
  if (lang === 'fr') return ORDER_STATUS_META[safe].descriptionFr;
  return ORDER_STATUS_META[safe].descriptionEn;
}

export function deriveInitialOrderStatus(params: {
  paymentMethod: OrderRecord['paymentMethod'];
  paymentStatus: OrderRecord['paymentStatus'];
  requiresApproval?: boolean;
}): OrderStatus {
  if (params.requiresApproval) return 'on_hold';
  if (params.paymentMethod === 'cash_on_delivery') return 'processing';
  if (params.paymentStatus === 'paid') return 'processing';
  if (params.paymentMethod === 'bank_transfer') return 'on_hold';
  return 'pending';
}

export function normalizeLegacyOrderStatus(order: Partial<OrderRecord>): OrderStatus {
  if (isValidOrderStatus(order.orderStatus)) return order.orderStatus;
  if (order.productionStatus === 'delivered') return 'completed';
  if (order.productionStatus === 'awaiting_approval') return 'on_hold';
  if (
    order.productionStatus === 'printing' ||
    order.productionStatus === 'quality_control' ||
    order.productionStatus === 'shipped' ||
    order.productionStatus === 'production_pending' ||
    order.paymentStatus === 'paid' ||
    order.paymentMethod === 'cash_on_delivery'
  ) {
    return 'processing';
  }
  if (order.paymentMethod === 'bank_transfer') return 'on_hold';
  return 'pending';
}

export function sanitizeEmailHeader(value: string): string {
  return String(value || '')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

export function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatAmountTry(amount: number): string {
  return `${Number(amount || 0).toFixed(2)} TRY`;
}

function buildItemsHtml(order: OrderRecord): string {
  return order.items
    .map(
      (it) =>
        `<tr>
          <td style="padding:8px 10px;border-bottom:1px solid #e6ead9;">${escapeHtml(it.name)}${it.size ? ` (${escapeHtml(it.size)})` : ''}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e6ead9;text-align:center;">${it.quantity}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e6ead9;text-align:right;">${formatAmountTry(it.unitPrice * it.quantity)}</td>
        </tr>`
    )
    .join('');
}

function buildItemsText(order: OrderRecord): string {
  return order.items
    .map(
      (it) =>
        `- ${it.name}${it.size ? ` (${it.size})` : ''} x ${it.quantity}: ${formatAmountTry(it.unitPrice * it.quantity)}`
    )
    .join('\n');
}

function wrapAtelierEmailHtml(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#FAFBF6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#263214;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #DDE3CE;border-radius:18px;overflow:hidden;">
      <div style="background:#587223;color:#FAFBF6;padding:20px 24px;">
        <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;opacity:0.85;">Miniba Atelier</p>
        <h1 style="margin:6px 0 0;font-size:20px;font-weight:600;">${escapeHtml(title)}</h1>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.6;">
        ${bodyHtml}
      </div>
      <div style="padding:16px 24px;background:#F4F6EE;border-top:1px solid #DDE3CE;font-size:12px;color:#5E684B;">
        Miniba Atelier · Questions? Reply to ${escapeHtml(ADMIN_PRIMARY_EMAIL)}
      </div>
    </div>
  </body>
</html>`;
}

export function buildOrderPlacedCustomerEmail(order: OrderRecord): {
  recipientEmail: string;
  subject: string;
  textBody: string;
  htmlBody: string;
} {
  const statusEn = localizeOrderStatus(order.orderStatus, 'en');
  const statusTr = localizeOrderStatus(order.orderStatus, 'tr');
  const subject = `Miniba Atelier — Order Confirmed (${order.orderCode})`;
  const paymentLabel =
    order.paymentMethod === 'cash_on_delivery'
      ? 'Cash on Delivery'
      : order.paymentMethod === 'wave'
        ? 'Wave Payment'
        : 'Bank Transfer / EFT';

  const approvalText = order.requiresApproval
    ? '\nNote: Your custom uploaded design is queued for atelier review. If not approved, cashback is instant.\n'
    : '';

  const textBody = [
    `Hello ${order.customerName},`,
    '',
    `Thank you for your order with Miniba Atelier!`,
    `Order Code: ${order.orderCode}`,
    `Order Status: ${statusEn} (${statusTr})`,
    `Payment Method: ${paymentLabel}`,
    '',
    'Order Summary:',
    buildItemsText(order),
    '',
    `Total: ${formatAmountTry(order.total)}`,
    approvalText,
    'You can view live order status updates anytime in your Miniba Customer Dashboard or Order Tracking page.',
  ].join('\n');

  const htmlBody = wrapAtelierEmailHtml(
    `Thank you for your order, ${order.customerName}`,
    `
      <p>We have received your order <strong>${escapeHtml(order.orderCode)}</strong>.</p>
      <p>
        <strong>Current Order Status:</strong>
        <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#F2F4EB;border:1px solid #C9D29F;color:#263214;font-weight:600;">
          ${escapeHtml(statusEn)}
        </span>
      </p>
      <p><strong>Payment Method:</strong> ${escapeHtml(paymentLabel)}</p>
      ${
        order.requiresApproval
          ? `<div style="padding:12px 14px;background:#FFFBEB;border:1px solid #FCD34D;border-radius:12px;margin:12px 0;font-size:13px;">
              <strong>Atelier Design Review:</strong> Your custom artwork is pending atelier approval. If not approved, your cashback is instant.
            </div>`
          : ''
      }
      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:13px;">
        <thead>
          <tr style="background:#F4F6EE;text-align:left;">
            <th style="padding:8px 10px;">Item</th>
            <th style="padding:8px 10px;text-align:center;">Qty</th>
            <th style="padding:8px 10px;text-align:right;">Total</th>
          </tr>
        </thead>
        <tbody>${buildItemsHtml(order)}</tbody>
      </table>
      <p style="font-size:16px;font-weight:700;text-align:right;">Total: ${formatAmountTry(order.total)}</p>
      <p style="font-size:13px;color:#5E684B;">Sign in to your customer dashboard anytime to follow live order status updates.</p>
    `
  );

  return {
    recipientEmail: order.customerEmail,
    subject,
    textBody,
    htmlBody,
  };
}

export function buildOrderPlacedAdminEmail(
  order: OrderRecord,
  adminEmail: string = ADMIN_PRIMARY_EMAIL
): {
  recipientEmail: string;
  subject: string;
  textBody: string;
  htmlBody: string;
} {
  const statusEn = localizeOrderStatus(order.orderStatus, 'en');
  const subject = `[New Order] ${order.orderCode} — ${order.customerName} (${formatAmountTry(order.total)})`;
  const textBody = [
    `New order received on Miniba Atelier!`,
    '',
    `Order Code: ${order.orderCode}`,
    `Status: ${statusEn}`,
    `Customer: ${order.customerName}`,
    `Email: ${order.customerEmail}`,
    `Phone: ${order.customerPhone}`,
    `Shipping: ${order.address}, ${order.district} / ${order.city}`,
    `Payment Method: ${order.paymentMethod}`,
    `Requires Atelier Approval: ${order.requiresApproval ? 'Yes' : 'No'}`,
    '',
    'Items:',
    buildItemsText(order),
    '',
    `Total: ${formatAmountTry(order.total)}`,
  ].join('\n');

  const htmlBody = wrapAtelierEmailHtml(
    `New Order Received: ${order.orderCode}`,
    `
      <p><strong>Customer:</strong> ${escapeHtml(order.customerName)} (${escapeHtml(order.customerEmail)} · ${escapeHtml(order.customerPhone)})</p>
      <p><strong>Address:</strong> ${escapeHtml(order.address)}, ${escapeHtml(order.district)} / ${escapeHtml(order.city)}</p>
      <p><strong>Order Status:</strong> ${escapeHtml(statusEn)} · <strong>Payment:</strong> ${escapeHtml(order.paymentMethod)}</p>
      ${order.orderNote ? `<p><strong>Customer Note:</strong> ${escapeHtml(order.orderNote)}</p>` : ''}
      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:13px;">
        <thead>
          <tr style="background:#F4F6EE;text-align:left;">
            <th style="padding:8px 10px;">Item</th>
            <th style="padding:8px 10px;text-align:center;">Qty</th>
            <th style="padding:8px 10px;text-align:right;">Total</th>
          </tr>
        </thead>
        <tbody>${buildItemsHtml(order)}</tbody>
      </table>
      <p style="font-size:16px;font-weight:700;text-align:right;">Total: ${formatAmountTry(order.total)}</p>
    `
  );

  return {
    recipientEmail: adminEmail,
    subject,
    textBody,
    htmlBody,
  };
}

export function buildOrderStatusUpdatedEmail(params: {
  order: OrderRecord;
  previousStatus: OrderStatus;
  newStatus: OrderStatus;
  note?: string;
}): {
  recipientEmail: string;
  subject: string;
  textBody: string;
  htmlBody: string;
} {
  const { order, previousStatus, newStatus, note } = params;
  const prevLabel = localizeOrderStatus(previousStatus, 'en');
  const nextLabel = localizeOrderStatus(newStatus, 'en');
  const nextLabelTr = localizeOrderStatus(newStatus, 'tr');
  const descEn = localizeOrderStatusDescription(newStatus, 'en');

  const subject = `Miniba Atelier — Order ${order.orderCode} Status: ${nextLabel}`;
  const textBody = [
    `Hello ${order.customerName},`,
    '',
    `The status of your Miniba Atelier order (${order.orderCode}) has been updated.`,
    `Previous Status: ${prevLabel}`,
    `New Status: ${nextLabel} (${nextLabelTr})`,
    descEn,
    note ? `\nNote from Atelier: ${note}` : '',
    order.trackingNumber
      ? `\nCarrier Tracking (${order.cargoProvider.toUpperCase()}): ${order.trackingNumber}`
      : '',
    '',
    `Order Total: ${formatAmountTry(order.total)}`,
    'You can check all details inside your Customer Dashboard.',
  ]
    .filter(Boolean)
    .join('\n');

  const htmlBody = wrapAtelierEmailHtml(
    `Order ${order.orderCode} is now ${nextLabel}`,
    `
      <p>Hello <strong>${escapeHtml(order.customerName)}</strong>,</p>
      <p>Your order status has been updated by the Miniba Atelier team:</p>
      <p style="margin:14px 0;">
        <span style="color:#5E684B;text-decoration:line-through;">${escapeHtml(prevLabel)}</span>
        &nbsp;→&nbsp;
        <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:#587223;color:#FAFBF6;font-weight:600;">
          ${escapeHtml(nextLabel)}
        </span>
      </p>
      <p style="color:#4A5438;">${escapeHtml(descEn)}</p>
      ${
        note
          ? `<div style="padding:12px 14px;background:#F2F4EB;border:1px solid #C9D29F;border-radius:12px;margin:14px 0;">
              <strong>Atelier Note:</strong> ${escapeHtml(note)}
            </div>`
          : ''
      }
      ${
        order.trackingNumber
          ? `<p><strong>Tracking Number (${escapeHtml(order.cargoProvider.toUpperCase())}):</strong> <code>${escapeHtml(order.trackingNumber)}</code></p>`
          : ''
      }
      <p style="font-size:13px;color:#5E684B;margin-top:16px;">Log in to your customer dashboard to view your complete order timeline.</p>
    `
  );

  return {
    recipientEmail: order.customerEmail,
    subject,
    textBody,
    htmlBody,
  };
}

export function buildWebsiteContactAdminEmail(params: {
  name: string;
  email: string;
  message: string;
  adminEmail?: string;
}): {
  recipientEmail: string;
  subject: string;
  textBody: string;
  htmlBody: string;
} {
  const adminEmail = params.adminEmail || ADMIN_PRIMARY_EMAIL;
  const subject = `[Website Contact] New message from ${sanitizeEmailHeader(params.name)}`;
  const textBody = [
    `New website contact form message:`,
    '',
    `From: ${params.name}`,
    `Email: ${params.email}`,
    '',
    'Message:',
    params.message,
  ].join('\n');

  const htmlBody = wrapAtelierEmailHtml(
    `New Website Message from ${params.name}`,
    `
      <p><strong>Sender:</strong> ${escapeHtml(params.name)} (${escapeHtml(params.email)})</p>
      <div style="padding:14px;background:#FAFBF6;border:1px solid #DDE3CE;border-radius:12px;white-space:pre-line;">
        ${escapeHtml(params.message)}
      </div>
    `
  );

  return {
    recipientEmail: adminEmail,
    subject,
    textBody,
    htmlBody,
  };
}

export function buildWebsiteReviewAdminEmail(params: {
  authorName: string;
  rating: number;
  productName?: string;
  comment: string;
  adminEmail?: string;
}): {
  recipientEmail: string;
  subject: string;
  textBody: string;
  htmlBody: string;
} {
  const adminEmail = params.adminEmail || ADMIN_PRIMARY_EMAIL;
  const subject = `[Website Review] ${params.rating}/5 stars from ${sanitizeEmailHeader(params.authorName)}`;
  const textBody = [
    `New customer review awaiting moderation:`,
    `Author: ${params.authorName}`,
    `Rating: ${params.rating}/5`,
    params.productName ? `Product: ${params.productName}` : '',
    '',
    params.comment,
  ]
    .filter(Boolean)
    .join('\n');

  const htmlBody = wrapAtelierEmailHtml(
    `New ${params.rating}/5 Customer Review`,
    `
      <p><strong>Author:</strong> ${escapeHtml(params.authorName)}</p>
      ${params.productName ? `<p><strong>Product:</strong> ${escapeHtml(params.productName)}</p>` : ''}
      <p><strong>Rating:</strong> ${params.rating} / 5</p>
      <div style="padding:14px;background:#FAFBF6;border:1px solid #DDE3CE;border-radius:12px;">
        ${escapeHtml(params.comment)}
      </div>
    `
  );

  return {
    recipientEmail: adminEmail,
    subject,
    textBody,
    htmlBody,
  };
}

/**
 * Encodes a UTF-8 HTML+Text multipart MIME message as base64url for Gmail API users.messages.send.
 */
export function buildRawMimeMessage(params: {
  to: string;
  from?: string;
  subject: string;
  textBody: string;
  htmlBody: string;
}): string {
  const safeTo = sanitizeEmailHeader(params.to);
  const safeFrom = params.from ? sanitizeEmailHeader(params.from) : ADMIN_PRIMARY_EMAIL;
  const safeSubject = sanitizeEmailHeader(params.subject);
  const encodedSubject = `=?UTF-8?B?${Buffer.from(safeSubject, 'utf8').toString('base64')}?=`;
  const boundary = `miniba_alt_${Date.now().toString(36)}`;

  const mimeLines = [
    `From: Miniba Atelier <${safeFrom}>`,
    `To: ${safeTo}`,
    `Subject: ${encodedSubject}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(params.textBody || '', 'utf8').toString('base64'),
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(params.htmlBody || '', 'utf8').toString('base64'),
    '',
    `--${boundary}--`,
  ];

  const raw = mimeLines.join('\r\n');
  return Buffer.from(raw, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}
