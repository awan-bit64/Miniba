import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';
import {
  SEED_ARTWORKS,
  SEED_DISCOUNTS,
  SEED_FAQS,
  SEED_FONTS,
  SEED_LEGAL_DOCS,
  SEED_LIBRARY_PICTURES,
  SEED_PRICING,
  SEED_PRODUCTS,
  SEED_SITE_CONTENT,
  SEED_TEMPLATES,
} from './src/data/seedData.ts';
import {
  calculateCartTotals,
  evaluateDesignApproval,
  evaluateDiscountCode,
  roundCurrency,
} from './src/utils/pricing.ts';
import {
  ADMIN_PRIMARY_EMAIL,
  buildOrderPlacedAdminEmail,
  buildOrderPlacedCustomerEmail,
  buildOrderStatusUpdatedEmail,
  buildRawMimeMessage,
  buildWebsiteContactAdminEmail,
  buildWebsiteReviewAdminEmail,
  deriveInitialOrderStatus,
  isValidOrderStatus,
  normalizeLegacyOrderStatus,
} from './src/utils/orderStatus.ts';
import type {
  ApprovalStatus,
  ArtworkItem,
  CraftMethod,
  Currency,
  CustomerReview,
  DesignTemplate,
  DiscountCode,
  EmailNotificationRecord,
  EmailNotificationType,
  FaqItem,
  FontOption,
  GarmentType,
  LegalDocument,
  LibraryPictureItem,
  OrderProductionStatus,
  OrderRecord,
  OrderStatus,
  PricingConfig,
  Product,
  SiteContent,
  TShirtColor,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function resolveWritableDataDir(): string {
  const preferred = path.resolve(__dirname, 'data');
  try {
    fs.mkdirSync(path.resolve(preferred, 'uploads'), { recursive: true });
    fs.mkdirSync(path.resolve(preferred, 'production'), { recursive: true });
    return preferred;
  } catch {
    const fallback = path.join(os.tmpdir(), 'miniba-atelier-data');
    fs.mkdirSync(path.resolve(fallback, 'uploads'), { recursive: true });
    fs.mkdirSync(path.resolve(fallback, 'production'), { recursive: true });
    return fallback;
  }
}

const DATA_DIR = resolveWritableDataDir();
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const PRODUCTION_DIR = path.resolve(DATA_DIR, 'production');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

interface StoredCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  createdAt: string;
}

interface StoreSchema {
  products: Product[];
  pricing: PricingConfig;
  artworks: ArtworkItem[];
  libraryPictures: LibraryPictureItem[];
  templates: DesignTemplate[];
  fonts: FontOption[];
  discounts: DiscountCode[];
  faqs: FaqItem[];
  legalDocs: LegalDocument[];
  siteContent: SiteContent;
  orders: OrderRecord[];
  reviews: CustomerReview[];
  customers: StoredCustomer[];
  emailNotifications: EmailNotificationRecord[];
  adminCredentialHash?: string;
}

function createInitialStore(): StoreSchema {
  return {
    products: SEED_PRODUCTS,
    pricing: SEED_PRICING,
    artworks: SEED_ARTWORKS,
    libraryPictures: SEED_LIBRARY_PICTURES,
    templates: SEED_TEMPLATES,
    fonts: SEED_FONTS,
    discounts: SEED_DISCOUNTS,
    faqs: SEED_FAQS,
    legalDocs: SEED_LEGAL_DOCS,
    siteContent: SEED_SITE_CONTENT,
    orders: [],
    reviews: [],
    customers: [],
    emailNotifications: [],
  };
}

function loadStore(): StoreSchema {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<StoreSchema>;
      const initial = createInitialStore();
      const mergedSiteContent: SiteContent = {
        ...initial.siteContent,
        ...(parsed.siteContent || {}),
      };
      if (
        !mergedSiteContent.adminNotificationEmail ||
        mergedSiteContent.adminNotificationEmail === 'iletisim@minibaatelier.com'
      ) {
        mergedSiteContent.adminNotificationEmail = ADMIN_PRIMARY_EMAIL;
      }
      if (mergedSiteContent.contactEmail === 'iletisim@minibaatelier.com') {
        mergedSiteContent.contactEmail = ADMIN_PRIMARY_EMAIL;
      }
      const normalizedOrders: OrderRecord[] = Array.isArray(parsed.orders)
        ? parsed.orders.map((ord) => {
            const orderStatus = normalizeLegacyOrderStatus(ord);
            const statusHistory =
              Array.isArray(ord.statusHistory) && ord.statusHistory.length > 0
                ? ord.statusHistory
                : [
                    {
                      id: `hist-${ord.id}`,
                      status: orderStatus,
                      changedBy: 'System',
                      createdAt: ord.createdAt || new Date().toISOString(),
                    },
                  ];
            return {
              ...ord,
              orderStatus,
              statusHistory,
            };
          })
        : [];
      return {
        ...initial,
        ...parsed,
        orders: normalizedOrders,
        emailNotifications: Array.isArray(parsed.emailNotifications)
          ? parsed.emailNotifications
          : [],
        libraryPictures:
          Array.isArray(parsed.libraryPictures) && parsed.libraryPictures.length > 0
            ? parsed.libraryPictures
            : initial.libraryPictures,
        pricing: {
          ...initial.pricing,
          ...(parsed.pricing || {}),
          garmentSurcharges: {
            ...initial.pricing.garmentSurcharges,
            ...(parsed.pricing?.garmentSurcharges || {}),
          },
          sizeSurcharges: {
            ...initial.pricing.sizeSurcharges,
            ...(parsed.pricing?.sizeSurcharges || {}),
          },
          exchangeRates: {
            ...initial.pricing.exchangeRates,
            ...(parsed.pricing?.exchangeRates || {}),
          },
        },
        siteContent: mergedSiteContent,
      };
    }
  } catch (err) {
    console.error('Store read error, initializing default seed store:', err);
  }
  const fresh = createInitialStore();
  saveStore(fresh);
  return fresh;
}

function saveStore(data: StoreSchema): void {
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

let store: StoreSchema = loadStore();

// Password hashing via Node scrypt
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function timingSafeStringCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// In-memory opaque Bearer token sessions
interface SessionInfo {
  role: 'admin' | 'customer';
  userId: string;
  email: string;
  expiresAt: number;
}
const sessions = new Map<string, SessionInfo>();

function createSession(role: 'admin' | 'customer', userId: string, email: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {
    role,
    userId,
    email,
    expiresAt: Date.now() + 1000 * 60 * 60 * 12,
  });
  return token;
}

function getBearerSession(req: Request): SessionInfo | null {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  const sess = sessions.get(token);
  if (!sess) return null;
  if (sess.expiresAt < Date.now()) {
    sessions.delete(token);
    return null;
  }
  return sess;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const sess = getBearerSession(req);
  if (!sess || sess.role !== 'admin') {
    res.status(401).json({ error: 'Yönetici oturumu gerekli.' });
    return;
  }
  next();
}

function requireCustomer(req: Request, res: Response, next: NextFunction) {
  const sess = getBearerSession(req);
  if (!sess || sess.role !== 'customer') {
    res.status(401).json({ error: 'Üye girişi gerekli.' });
    return;
  }
  next();
}

function getAdminNotificationEmail(): string {
  const fromEnv = process.env.ADMIN_NOTIFICATION_EMAIL?.trim().toLowerCase();
  if (fromEnv && fromEnv.includes('@')) return fromEnv;
  const fromStore = store.siteContent.adminNotificationEmail?.trim().toLowerCase();
  if (fromStore && fromStore.includes('@')) return fromStore;
  return ADMIN_PRIMARY_EMAIL;
}

function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

let smtpTransport: ReturnType<typeof nodemailer.createTransport> | null = null;
function getSmtpTransporter(): ReturnType<typeof nodemailer.createTransport> | null {
  if (!isSmtpConfigured()) return null;
  if (!smtpTransport) {
    const port = Number(process.env.SMTP_PORT) || 587;
    smtpTransport = nodemailer.createTransport({
      host: process.env.SMTP_HOST!.trim(),
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER!.trim(),
        pass: process.env.SMTP_PASS!.trim(),
      },
    });
  }
  return smtpTransport;
}

async function createAndDispatchEmailNotification(params: {
  type: EmailNotificationType;
  recipientEmail: string;
  recipientRole: 'customer' | 'admin';
  orderId?: string;
  orderCode?: string;
  subject: string;
  textBody: string;
  htmlBody: string;
}): Promise<EmailNotificationRecord> {
  const now = new Date().toISOString();
  const record: EmailNotificationRecord = {
    id: `mail-${crypto.randomUUID().slice(0, 10)}`,
    type: params.type,
    recipientEmail: params.recipientEmail.trim().toLowerCase(),
    recipientRole: params.recipientRole,
    orderId: params.orderId,
    orderCode: params.orderCode,
    subject: params.subject,
    textBody: params.textBody,
    htmlBody: params.htmlBody,
    status: 'queued_for_gmail',
    deliveryChannel: 'pending',
    createdAt: now,
  };

  const transporter = getSmtpTransporter();
  if (transporter) {
    try {
      const fromAddr = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER!.trim();
      const info = await transporter.sendMail({
        from: `Miniba Atelier <${fromAddr}>`,
        to: record.recipientEmail,
        subject: record.subject,
        text: record.textBody,
        html: record.htmlBody,
      });
      record.status = 'sent';
      record.deliveryChannel = 'smtp';
      record.gmailMessageId = info.messageId;
      record.sentAt = new Date().toISOString();
    } catch (err) {
      record.status = 'failed';
      record.deliveryChannel = 'smtp';
      record.errorMessage = err instanceof Error ? err.message : 'SMTP delivery failed';
    }
  }

  store.emailNotifications.unshift(record);
  if (store.emailNotifications.length > 250) {
    store.emailNotifications = store.emailNotifications.slice(0, 250);
  }
  saveStore(store);
  return record;
}

function getIntegrationStatus() {
  return {
    waveConfigured: Boolean(process.env.WAVE_API_KEY),
    cargoApiConfigured: Boolean(process.env.CARGO_API_KEY),
    cargoProviderName: process.env.CARGO_PROVIDER || 'Yurtiçi / Aras / MNG Kargo',
    adminEmail: getAdminNotificationEmail(),
    smtpConfigured: isSmtpConfigured(),
    gmailOAuthConfigured: fs.existsSync(path.resolve(__dirname, 'firebase-applet-config.json')),
  };
}

// Validate image magic bytes (PNG, JPEG, WebP)
function detectImageExtension(buffer: Buffer): 'png' | 'jpg' | 'webp' | null {
  if (buffer.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function resolveConfinedPath(baseDir: string, rawFilename: string): string | null {
  const cleanName = path.basename(rawFilename);
  if (!cleanName || cleanName !== rawFilename) return null;
  const resolved = path.resolve(baseDir, cleanName);
  if (!resolved.startsWith(baseDir + path.sep)) return null;
  return resolved;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '18mb' }));

  // --- SEO Routes ---
  app.get('/robots.txt', (_req, res) => {
    const baseUrl = (process.env.APP_URL || 'https://minibaatelier.com').replace(/\/$/, '');
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (_req, res) => {
    const baseUrl = (process.env.APP_URL || 'https://minibaatelier.com').replace(/\/$/, '');
    const staticRoutes = [
      '/',
      '/miniba-bebek',
      '/kisiye-ozel-tisortler',
      '/kendin-tasarla',
      '/hazir-tasarimlar',
      '/hakkimizda',
      '/iletisim',
      '/siparis-takip',
    ];
    const productRoutes = store.products.map((p) => `/urun/${p.slug}`);
    const urls = [...staticRoutes, ...productRoutes]
      .map((u) => `  <url><loc>${baseUrl}${u}</loc></url>`)
      .join('\n');
    res
      .type('application/xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
  });

  // --- Public Bootstrap ---
  app.get('/api/bootstrap', (_req, res) => {
    res.json({
      products: store.products,
      pricing: store.pricing,
      artworks: store.artworks,
      libraryPictures: store.libraryPictures,
      templates: store.templates,
      fonts: store.fonts,
      discounts: store.discounts.filter((d) => d.active),
      faqs: store.faqs,
      legalDocs: store.legalDocs,
      siteContent: store.siteContent,
      reviews: store.reviews.filter((r) => r.status === 'approved'),
      integrations: getIntegrationStatus(),
    });
  });

  // --- Artwork Upload (PNG, JPG, JPEG, WebP up to 10MB) ---
  app.post('/api/uploads/artwork', (req, res) => {
    try {
      const { dataUrl } = req.body as { dataUrl?: string };
      if (!dataUrl || typeof dataUrl !== 'string') {
        res.status(400).json({ error: 'Görsel verisi bulunamadı.' });
        return;
      }
      const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
      if (!match) {
        res.status(400).json({ error: 'Yalnızca PNG, JPG, JPEG veya WebP dosyaları desteklenir.' });
        return;
      }
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 10 * 1024 * 1024) {
        res.status(400).json({ error: 'Dosya boyutu en fazla 10 MB olabilir.' });
        return;
      }
      const verifiedExt = detectImageExtension(buffer);
      if (!verifiedExt) {
        res.status(400).json({ error: 'Geçersiz veya bozuk görsel dosyası.' });
        return;
      }
      const fileName = `art-${crypto.randomUUID()}.${verifiedExt}`;
      const target = resolveConfinedPath(UPLOADS_DIR, fileName);
      if (!target) {
        res.status(400).json({ error: 'Dosya adı geçersiz.' });
        return;
      }
      fs.writeFileSync(target, buffer);
      res.json({ url: `/api/uploads/${fileName}`, sizeBytes: buffer.length });
    } catch (err) {
      console.error('Upload error:', err);
      res.status(500).json({ error: 'Görsel yüklenirken hata oluştu.' });
    }
  });

  app.get('/api/uploads/:filename', (req, res) => {
    const target = resolveConfinedPath(UPLOADS_DIR, req.params.filename);
    if (!target || !fs.existsSync(target)) {
      res.status(404).json({ error: 'Dosya bulunamadı.' });
      return;
    }
    res.sendFile(target);
  });

  // --- Production PNG Download (Admin Protected) ---
  app.get('/api/production/:filename', requireAdmin, (req, res) => {
    const target = resolveConfinedPath(PRODUCTION_DIR, req.params.filename);
    if (!target || !fs.existsSync(target)) {
      res.status(404).json({ error: 'Üretim dosyası bulunamadı.' });
      return;
    }
    res.download(target, path.basename(target));
  });

  // --- Discount Code Validation ---
  app.post('/api/discounts/validate', (req, res) => {
    const { code, subtotal } = req.body as { code?: string; subtotal?: number };
    const result = evaluateDiscountCode(
      Number(subtotal) || 0,
      String(code || ''),
      store.discounts
    );
    res.json(result);
  });

  // --- Orders Creation & Tracking ---
  app.post('/api/orders', async (req, res) => {
    try {
      const body = req.body as {
        customerName?: string;
        customerEmail?: string;
        customerPhone?: string;
        city?: string;
        district?: string;
        address?: string;
        postalCode?: string;
        orderNote?: string;
        cargoProvider?: 'yurtici' | 'aras' | 'mng' | 'surat';
        paymentMethod?: 'wave' | 'bank_transfer' | 'cash_on_delivery';
        currency?: Currency;
        discountCode?: string;
        acceptedDistanceSales?: boolean;
        acceptedCustomReturnTerms?: boolean;
        items?: Array<{
          id: string;
          kind: 'standard' | 'custom-tshirt';
          productId?: string;
          name: string;
          unitPrice: number;
          quantity: number;
          size?: string;
          color?: TShirtColor;
          customColorHex?: string;
          garmentType?: GarmentType;
          craftMethod?: CraftMethod;
          image: string;
          customDesign?: OrderRecord['items'][number]['customDesign'];
          frontProductionPng?: string;
          backProductionPng?: string;
          leftArmProductionPng?: string;
          rightArmProductionPng?: string;
        }>;
      };

      if (
        !body.customerName?.trim() ||
        !body.customerEmail?.trim() ||
        !body.customerPhone?.trim() ||
        !body.city?.trim() ||
        !body.address?.trim()
      ) {
        res.status(400).json({ error: 'Lütfen ad, e-posta, telefon, şehir ve açık adres alanlarını doldurun.' });
        return;
      }

      if (!body.acceptedDistanceSales) {
        res.status(400).json({ error: 'Mesafeli Satış Sözleşmesi ve Ön Bilgilendirme Formu onayı zorunludur.' });
        return;
      }

      if (!Array.isArray(body.items) || body.items.length === 0) {
        res.status(400).json({ error: 'Sepetinizde sipariş verilecek ürün bulunmuyor.' });
        return;
      }

      const hasCustom = body.items.some((i) => i.kind === 'custom-tshirt');
      if (hasCustom && !body.acceptedCustomReturnTerms) {
        res.status(400).json({
          error: 'Kişiye özel üretilen ürünler için iade/değişim bilgilendirme onayı gereklidir.',
        });
        return;
      }

      const orderId = crypto.randomUUID();
      const orderCode = `MNB-${new Date().getFullYear().toString().slice(-2)}${Math.floor(
        100000 + Math.random() * 900000
      )}`;

      let orderRequiresApproval = false;

      // Save any high-res transparent PNG production files to disk
      const normalizedItems: OrderRecord['items'] = body.items.map((item, idx) => {
        const cleanItem: OrderRecord['items'][number] = {
          id: item.id || `${orderId}-${idx}`,
          kind: item.kind,
          productId: item.productId,
          name: String(item.name).slice(0, 140),
          unitPrice: Math.max(0, roundCurrency(Number(item.unitPrice) || 0)),
          quantity: Math.max(1, Math.min(200, Math.floor(Number(item.quantity) || 1))),
          size: item.size,
          color: item.color,
          customColorHex: item.customColorHex,
          garmentType: item.garmentType,
          craftMethod: item.craftMethod,
          image: item.image,
          customDesign: item.customDesign ? { ...item.customDesign } : undefined,
        };

        const saveProductionPng = (
          dataUrl: string | undefined,
          side: 'front' | 'back' | 'left-arm' | 'right-arm'
        ) => {
          if (!dataUrl || typeof dataUrl !== 'string') return undefined;
          const m = dataUrl.match(/^data:image\/png;base64,(.+)$/);
          if (!m) return undefined;
          const buf = Buffer.from(m[1], 'base64');
          if (detectImageExtension(buf) !== 'png') return undefined;
          const fname = `${orderCode}-item${idx + 1}-${side}-print.png`;
          const target = resolveConfinedPath(PRODUCTION_DIR, fname);
          if (!target) return undefined;
          fs.writeFileSync(target, buf);
          return `/api/production/${fname}`;
        };

        if (cleanItem.customDesign) {
          const frontUrl = saveProductionPng(item.frontProductionPng, 'front');
          const backUrl = saveProductionPng(item.backProductionPng, 'back');
          const leftArmUrl = saveProductionPng(item.leftArmProductionPng, 'left-arm');
          const rightArmUrl = saveProductionPng(item.rightArmProductionPng, 'right-arm');
          if (frontUrl) cleanItem.customDesign.frontProductionUrl = frontUrl;
          if (backUrl) cleanItem.customDesign.backProductionUrl = backUrl;
          if (leftArmUrl) cleanItem.customDesign.leftArmProductionUrl = leftArmUrl;
          if (rightArmUrl) cleanItem.customDesign.rightArmProductionUrl = rightArmUrl;

          const approvalCheck = evaluateDesignApproval({
            color: cleanItem.customDesign.color,
            frontElements: cleanItem.customDesign.frontElements,
            backElements: cleanItem.customDesign.backElements,
            leftArmElements: cleanItem.customDesign.leftArmElements,
            rightArmElements: cleanItem.customDesign.rightArmElements,
          });
          cleanItem.customDesign.requiresApproval = approvalCheck.requiresApproval;
          cleanItem.customDesign.approvalReasons = approvalCheck.reasons;
          if (approvalCheck.requiresApproval) {
            orderRequiresApproval = true;
          }
        }

        // Decrement stock for standard catalog items
        if (cleanItem.kind === 'standard' && cleanItem.productId) {
          const prod = store.products.find((p) => p.id === cleanItem.productId);
          if (prod) {
            prod.stock = Math.max(0, prod.stock - cleanItem.quantity);
          }
        }
        return cleanItem;
      });

      const rawSubtotal = normalizedItems.reduce(
        (sum, it) => sum + it.unitPrice * it.quantity,
        0
      );

      let discountAmount = 0;
      let appliedCode: string | undefined;
      if (body.discountCode) {
        const check = evaluateDiscountCode(rawSubtotal, body.discountCode, store.discounts);
        if (check.valid) {
          discountAmount = check.discountAmount;
          appliedCode = check.appliedCode?.code;
        }
      }

      const totals = calculateCartTotals(normalizedItems, store.pricing, discountAmount);
      const paymentMethod: 'wave' | 'bank_transfer' | 'cash_on_delivery' =
        body.paymentMethod === 'wave'
          ? 'wave'
          : body.paymentMethod === 'cash_on_delivery'
            ? 'cash_on_delivery'
            : 'bank_transfer';
      const integrations = getIntegrationStatus();

      let paymentStatus: OrderRecord['paymentStatus'] = 'awaiting_transfer';
      if (paymentMethod === 'wave') {
        paymentStatus = integrations.waveConfigured
          ? 'awaiting_transfer'
          : 'awaiting_wave_integration';
      } else if (paymentMethod === 'cash_on_delivery') {
        paymentStatus = 'cash_on_delivery';
      }

      const customerSession = getBearerSession(req);
      const now = new Date().toISOString();
      const hasProductionFiles = normalizedItems.some(
        (i) =>
          i.customDesign?.frontProductionUrl ||
          i.customDesign?.backProductionUrl ||
          i.customDesign?.leftArmProductionUrl ||
          i.customDesign?.rightArmProductionUrl
      );

      const approvalStatus: ApprovalStatus = orderRequiresApproval
        ? 'pending_approval'
        : 'not_required';
      const initialProductionStatus: OrderProductionStatus = orderRequiresApproval
        ? 'awaiting_approval'
        : hasProductionFiles
          ? 'design_ready'
          : 'new_order';

      const initialOrderStatus = deriveInitialOrderStatus({
        paymentMethod,
        paymentStatus,
        requiresApproval: orderRequiresApproval,
      });

      const newOrder: OrderRecord = {
        id: orderId,
        orderCode,
        customerId: customerSession?.role === 'customer' ? customerSession.userId : undefined,
        customerName: body.customerName.trim().slice(0, 120),
        customerEmail: body.customerEmail.trim().toLowerCase().slice(0, 160),
        customerPhone: body.customerPhone.trim().slice(0, 32),
        city: body.city.trim().slice(0, 64),
        district: (body.district || '').trim().slice(0, 64),
        address: body.address.trim().slice(0, 400),
        postalCode: (body.postalCode || '').trim().slice(0, 16),
        orderNote: (body.orderNote || '').trim().slice(0, 400),
        cargoProvider: body.cargoProvider || 'yurtici',
        paymentMethod,
        paymentStatus,
        orderStatus: initialOrderStatus,
        statusHistory: [
          {
            id: `hist-${crypto.randomUUID().slice(0, 8)}`,
            status: initialOrderStatus,
            note: orderRequiresApproval
              ? 'Order placed — queued for custom design approval.'
              : 'Order placed by customer.',
            changedBy: 'System',
            createdAt: now,
          },
        ],
        productionStatus: initialProductionStatus,
        requiresApproval: orderRequiresApproval,
        approvalStatus,
        currency: body.currency || 'TRY',
        items: normalizedItems,
        subtotal: totals.subtotal,
        discountAmount: totals.discountAmount,
        discountCode: appliedCode,
        shippingCost: totals.shippingCost,
        vatIncludedAmount: totals.vatIncludedAmount,
        total: totals.total,
        createdAt: now,
        updatedAt: now,
      };

      store.orders.unshift(newOrder);
      saveStore(store);

      const adminEmail = getAdminNotificationEmail();
      const customerEmailPayload = buildOrderPlacedCustomerEmail(newOrder);
      const adminEmailPayload = buildOrderPlacedAdminEmail(newOrder, adminEmail);

      const [customerNotification, adminNotification] = await Promise.all([
        createAndDispatchEmailNotification({
          type: 'order_placed_customer',
          recipientRole: 'customer',
          orderId: newOrder.id,
          orderCode: newOrder.orderCode,
          ...customerEmailPayload,
        }),
        createAndDispatchEmailNotification({
          type: 'order_placed_admin',
          recipientRole: 'admin',
          orderId: newOrder.id,
          orderCode: newOrder.orderCode,
          ...adminEmailPayload,
        }),
      ]);

      const approvalSuffix = orderRequiresApproval
        ? ' Özel tasarım / özel renk seçiminiz atölye onay kuyruğuna iletildi; onaylanmazsa ödemeniz anında iade (cashback) edilir.'
        : '';

      res.status(201).json({
        order: newOrder,
        emailNotifications: {
          customer: {
            id: customerNotification.id,
            recipientEmail: customerNotification.recipientEmail,
            status: customerNotification.status,
            deliveryChannel: customerNotification.deliveryChannel,
          },
          admin: {
            id: adminNotification.id,
            recipientEmail: adminNotification.recipientEmail,
            status: adminNotification.status,
            deliveryChannel: adminNotification.deliveryChannel,
          },
        },
        gatewayNotice:
          paymentMethod === 'wave'
            ? `Siparişiniz Wave ödeme tercihiyle kaydedildi (Wave API entegrasyonu bağlandığında canlı ödeme linki otomatik aktif olacaktır).${approvalSuffix}`
            : paymentMethod === 'cash_on_delivery'
              ? `Siparişiniz Kapıda Ödeme (Cash on Delivery) tercihiyle kaydedildi. Ödemenizi teslimat sırasında kapıda güvenle yapabilirsiniz.${approvalSuffix}`
              : `Siparişiniz başarıyla kaydedildi. Havale/EFT onayı sonrası üretim başlatılacaktır.${approvalSuffix}`,
      });
    } catch (err) {
      console.error('Order creation error:', err);
      res.status(500).json({ error: 'Sipariş kaydedilirken bir hata oluştu.' });
    }
  });

  app.get('/api/orders/track/:code', (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const email = String(req.query.email || '').trim().toLowerCase();
    const order = store.orders.find((o) => o.orderCode.toUpperCase() === code);
    if (!order) {
      res.status(404).json({ error: 'Bu sipariş numarasına ait kayıt bulunamadı.' });
      return;
    }
    if (email && order.customerEmail.toLowerCase() !== email) {
      res.status(403).json({ error: 'E-posta adresi bu sipariş ile eşleşmiyor.' });
      return;
    }
    res.json({
      order: {
        orderCode: order.orderCode,
        customerName: order.customerName,
        city: order.city,
        cargoProvider: order.cargoProvider,
        trackingNumber: order.trackingNumber,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        orderStatus: order.orderStatus || normalizeLegacyOrderStatus(order),
        statusHistory: order.statusHistory || [],
        productionStatus: order.productionStatus,
        requiresApproval: order.requiresApproval,
        approvalStatus: order.approvalStatus,
        approvalNote: order.approvalNote,
        currency: order.currency,
        items: order.items,
        subtotal: order.subtotal,
        discountAmount: order.discountAmount,
        shippingCost: order.shippingCost,
        total: order.total,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      },
    });
  });

  // --- Website Contact Form (Notifies Admin Email) ---
  app.post('/api/contact', async (req, res) => {
    const { name, email, message } = req.body as {
      name?: string;
      email?: string;
      message?: string;
    };
    const cleanName = String(name || '').trim().slice(0, 120);
    const cleanEmail = String(email || '').trim().toLowerCase().slice(0, 160);
    const cleanMessage = String(message || '').trim().slice(0, 2000);
    if (!cleanName || !cleanEmail || !cleanEmail.includes('@') || !cleanMessage) {
      res.status(400).json({ error: 'Lütfen ad, geçerli e-posta ve mesaj alanlarını doldurun.' });
      return;
    }
    const adminEmail = getAdminNotificationEmail();
    const mailPayload = buildWebsiteContactAdminEmail({
      name: cleanName,
      email: cleanEmail,
      message: cleanMessage,
      adminEmail,
    });
    const notification = await createAndDispatchEmailNotification({
      type: 'contact_message_admin',
      recipientRole: 'admin',
      ...mailPayload,
    });
    res.status(201).json({
      ok: true,
      notificationId: notification.id,
      status: notification.status,
      adminEmail,
    });
  });

  // --- Authentic Reviews Submission (moderated in Admin, never fabricated) ---
  app.post('/api/reviews', async (req, res) => {
    const { authorName, orderCode, productName, rating, comment } = req.body as {
      authorName?: string;
      orderCode?: string;
      productName?: string;
      rating?: number;
      comment?: string;
    };
    if (!authorName?.trim() || !comment?.trim()) {
      res.status(400).json({ error: 'Lütfen adınızı ve değerlendirmenizi yazın.' });
      return;
    }
    const review: CustomerReview = {
      id: crypto.randomUUID(),
      authorName: authorName.trim().slice(0, 80),
      orderCode: orderCode?.trim().slice(0, 32),
      productName: productName?.trim().slice(0, 120),
      rating: Math.max(1, Math.min(5, Math.round(Number(rating) || 5))),
      comment: comment.trim().slice(0, 800),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    store.reviews.unshift(review);
    saveStore(store);

    const adminEmail = getAdminNotificationEmail();
    const reviewMail = buildWebsiteReviewAdminEmail({
      authorName: review.authorName,
      rating: review.rating,
      productName: review.productName,
      comment: review.comment,
      adminEmail,
    });
    await createAndDispatchEmailNotification({
      type: 'new_review_admin',
      recipientRole: 'admin',
      orderCode: review.orderCode,
      ...reviewMail,
    });

    res.status(201).json({
      review,
      message: 'Değerlendirmeniz alındı. Yönetici onayından sonra yayına alınacaktır.',
    });
  });

  // --- Customer Auth ---
  app.post('/api/auth/register', (req, res) => {
    const { name, email, phone, password } = req.body as {
      name?: string;
      email?: string;
      phone?: string;
      password?: string;
    };
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!name?.trim() || !cleanEmail || !password || password.length < 6) {
      res.status(400).json({ error: 'Ad, geçerli e-posta ve en az 6 karakterli şifre zorunludur.' });
      return;
    }
    if (store.customers.some((c) => c.email === cleanEmail)) {
      res.status(409).json({ error: 'Bu e-posta adresi ile kayıtlı bir hesap zaten var.' });
      return;
    }
    const customer: StoredCustomer = {
      id: crypto.randomUUID(),
      name: name.trim().slice(0, 100),
      email: cleanEmail,
      phone: (phone || '').trim().slice(0, 32),
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    store.customers.push(customer);
    saveStore(store);
    const token = createSession('customer', customer.id, customer.email);
    res.status(201).json({
      token,
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        createdAt: customer.createdAt,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    const cleanEmail = (email || '').trim().toLowerCase();
    const customer = store.customers.find((c) => c.email === cleanEmail);
    if (!customer || !password || !verifyPassword(password, customer.passwordHash)) {
      res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
      return;
    }
    const token = createSession('customer', customer.id, customer.email);
    res.json({
      token,
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        createdAt: customer.createdAt,
      },
    });
  });

  app.get('/api/auth/orders', requireCustomer, (req, res) => {
    const sess = getBearerSession(req)!;
    const customerOrders = store.orders
      .filter(
        (o) => o.customerId === sess.userId || o.customerEmail.toLowerCase() === sess.email
      )
      .map((o) => ({
        ...o,
        orderStatus: o.orderStatus || normalizeLegacyOrderStatus(o),
        statusHistory: o.statusHistory || [],
      }));
    const customerNotifications = store.emailNotifications
      .filter(
        (n) => n.recipientRole === 'customer' && n.recipientEmail.toLowerCase() === sess.email
      )
      .slice(0, 30)
      .map((n) => ({
        id: n.id,
        type: n.type,
        orderId: n.orderId,
        orderCode: n.orderCode,
        subject: n.subject,
        status: n.status,
        deliveryChannel: n.deliveryChannel,
        createdAt: n.createdAt,
        sentAt: n.sentAt,
      }));
    res.json({ orders: customerOrders, notifications: customerNotifications });
  });

  app.post('/api/auth/logout', (req, res) => {
    const auth = req.headers.authorization || '';
    if (auth.startsWith('Bearer ')) {
      sessions.delete(auth.slice(7).trim());
    }
    res.json({ ok: true });
  });

  // --- Admin Authentication (Google Admin Account + ADMIN_PASSWORD override + first-run claim) ---
  app.get('/api/admin/status', (_req, res) => {
    const envConfigured = Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
    const claimed = Boolean(store.adminCredentialHash);
    res.json({
      envConfigured,
      needsSetup: !envConfigured && !claimed,
      adminEmail: getAdminNotificationEmail(),
      gmailOAuthConfigured: fs.existsSync(path.resolve(__dirname, 'firebase-applet-config.json')),
    });
  });

  app.post('/api/admin/google-login', async (req, res) => {
    try {
      const authHeader = req.headers.authorization || '';
      const tokenFromHeader = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const accessToken = tokenFromHeader || String((req.body as { accessToken?: string })?.accessToken || '').trim();
      if (!accessToken) {
        res.status(400).json({ error: 'Google access token is required.' });
        return;
      }

      const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!userInfoRes.ok) {
        res.status(401).json({ error: 'Could not verify Google account session.' });
        return;
      }
      const profile = (await userInfoRes.json()) as {
        email?: string;
        email_verified?: boolean;
        sub?: string;
      };

      const expectedAdminEmail = getAdminNotificationEmail();
      if (
        !profile.email ||
        profile.email_verified !== true ||
        profile.email.toLowerCase() !== expectedAdminEmail.toLowerCase()
      ) {
        res.status(403).json({
          error: `Only the authorized admin Google account (${expectedAdminEmail}) can access the Admin Dashboard.`,
        });
        return;
      }

      const token = createSession('admin', profile.sub || 'admin', expectedAdminEmail);
      res.json({ token, adminEmail: expectedAdminEmail });
    } catch (err) {
      console.error('Google admin login error:', err);
      res.status(500).json({ error: 'Google sign-in verification failed.' });
    }
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const envConfigured = Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
    if (envConfigured || store.adminCredentialHash) {
      res.status(403).json({ error: 'Yönetici şifresi zaten yapılandırılmış.' });
      return;
    }
    const { password } = req.body as { password?: string };
    if (!password || password.length < 8) {
      res.status(400).json({ error: 'Yönetici şifresi en az 8 karakter olmalıdır.' });
      return;
    }
    store.adminCredentialHash = hashPassword(password);
    saveStore(store);
    const adminEmail = getAdminNotificationEmail();
    const token = createSession('admin', 'admin', adminEmail);
    res.status(201).json({
      token,
      adminEmail,
      message: 'Yönetici şifresi oluşturuldu ve giriş yapıldı.',
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const { password } = req.body as { password?: string };
    if (!password) {
      res.status(400).json({ error: 'Şifre girilmelidir.' });
      return;
    }
    const envPassword = process.env.ADMIN_PASSWORD?.trim();
    let valid = false;
    if (envPassword) {
      valid = timingSafeStringCompare(password, envPassword);
    } else if (store.adminCredentialHash) {
      valid = verifyPassword(password, store.adminCredentialHash);
    } else {
      res.status(400).json({ error: 'Önce ilk kurulum şifresini oluşturmanız gerekiyor.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Yönetici şifresi hatalı.' });
      return;
    }
    const adminEmail = getAdminNotificationEmail();
    const token = createSession('admin', 'admin', adminEmail);
    res.json({ token, adminEmail });
  });

  app.post('/api/admin/logout', requireAdmin, (req, res) => {
    const auth = req.headers.authorization || '';
    if (auth.startsWith('Bearer ')) sessions.delete(auth.slice(7).trim());
    res.json({ ok: true });
  });

  // --- Protected Admin Endpoints ---
  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    const totalRevenue = roundCurrency(store.orders.reduce((s, o) => s + o.total, 0));
    const customOrdersCount = store.orders.filter((o) =>
      o.items.some((i) => i.kind === 'custom-tshirt')
    ).length;
    const productSales = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const order of store.orders) {
      for (const item of order.items) {
        const key = item.name;
        const curr = productSales.get(key) || { name: key, qty: 0, revenue: 0 };
        curr.qty += item.quantity;
        curr.revenue = roundCurrency(curr.revenue + item.unitPrice * item.quantity);
        productSales.set(key, curr);
      }
    }
    const topProducts = [...productSales.values()].sort((a, b) => b.qty - a.qty).slice(0, 6);

    const pendingApprovalCount = store.orders.filter(
      (o) => o.approvalStatus === 'pending_approval'
    ).length;

    res.json({
      orders: store.orders,
      products: store.products,
      pricing: store.pricing,
      artworks: store.artworks,
      libraryPictures: store.libraryPictures,
      templates: store.templates,
      fonts: store.fonts,
      discounts: store.discounts,
      faqs: store.faqs,
      legalDocs: store.legalDocs,
      siteContent: store.siteContent,
      reviews: store.reviews,
      customers: store.customers.map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        createdAt: c.createdAt,
        orderCount: store.orders.filter(
          (o) => o.customerId === c.id || o.customerEmail === c.email
        ).length,
      })),
      emailNotifications: store.emailNotifications.slice(0, 100),
      adminEmail: getAdminNotificationEmail(),
      integrations: getIntegrationStatus(),
      analytics: {
        totalRevenue,
        orderCount: store.orders.length,
        customOrdersCount,
        pendingApprovalCount,
        customerCount: store.customers.length,
        averageOrderValue:
          store.orders.length > 0 ? roundCurrency(totalRevenue / store.orders.length) : 0,
        topProducts,
      },
    });
  });

  // Admin Products CRUD
  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const body = req.body as Partial<Product>;
    if (!body.name?.trim() || body.price === undefined) {
      res.status(400).json({ error: 'Ürün adı ve fiyatı zorunludur.' });
      return;
    }
    const slug =
      body.slug?.trim() ||
      body.name
        .toLowerCase()
        .replace(/[^a-z0-9ğüşöçı\s-]/gi, '')
        .replace(/\s+/g, '-')
        .slice(0, 80) +
        '-' +
        Math.floor(100 + Math.random() * 900);
    const product: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      slug,
      name: body.name.trim(),
      category: body.category === 'ready-tshirt' ? 'ready-tshirt' : 'baby',
      subcategory: body.subcategory?.trim() || 'Miniba Koleksiyonu',
      price: Math.max(0, roundCurrency(Number(body.price) || 0)),
      compareAtPrice: body.compareAtPrice ? roundCurrency(Number(body.compareAtPrice)) : undefined,
      isPricePlaceholder: Boolean(body.isPricePlaceholder),
      description: body.description?.trim() || '',
      details: Array.isArray(body.details) ? body.details : [],
      fabric: body.fabric?.trim() || '%100 Pamuk',
      images:
        Array.isArray(body.images) && body.images.length > 0
          ? body.images
          : [SEED_PRODUCTS[0].images[0]],
      sizes: Array.isArray(body.sizes) && body.sizes.length > 0 ? body.sizes : ['Standart'],
      colors: body.colors,
      stock: Math.max(0, Math.floor(Number(body.stock) || 10)),
      featured: Boolean(body.featured),
      customizable: Boolean(body.customizable),
      readyTemplateId: body.readyTemplateId,
      createdAt: new Date().toISOString(),
    };
    store.products.unshift(product);
    saveStore(store);
    res.status(201).json({ product });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Ürün bulunamadı.' });
      return;
    }
    const body = req.body as Partial<Product>;
    store.products[idx] = {
      ...store.products[idx],
      ...body,
      id: store.products[idx].id,
      price:
        body.price !== undefined
          ? Math.max(0, roundCurrency(Number(body.price)))
          : store.products[idx].price,
      stock:
        body.stock !== undefined
          ? Math.max(0, Math.floor(Number(body.stock)))
          : store.products[idx].stock,
    };
    saveStore(store);
    res.json({ product: store.products[idx] });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    store.products = store.products.filter((p) => p.id !== req.params.id);
    saveStore(store);
    res.json({ ok: true });
  });

  // Admin Pricing & Print Config
  app.put('/api/admin/pricing', requireAdmin, (req, res) => {
    const body = req.body as Partial<PricingConfig>;
    store.pricing = {
      ...store.pricing,
      ...body,
      whiteBasePrice: Math.max(0, Number(body.whiteBasePrice ?? store.pricing.whiteBasePrice)),
      blackBasePrice: Math.max(0, Number(body.blackBasePrice ?? store.pricing.blackBasePrice)),
      garmentSurcharges: {
        tshirt: Math.max(
          0,
          Number(body.garmentSurcharges?.tshirt ?? store.pricing.garmentSurcharges.tshirt)
        ),
        sweatshirt: Math.max(
          0,
          Number(body.garmentSurcharges?.sweatshirt ?? store.pricing.garmentSurcharges.sweatshirt)
        ),
        hoodie: Math.max(
          0,
          Number(body.garmentSurcharges?.hoodie ?? store.pricing.garmentSurcharges.hoodie)
        ),
      },
      frontPrintFee: Math.max(0, Number(body.frontPrintFee ?? store.pricing.frontPrintFee)),
      backPrintFee: Math.max(0, Number(body.backPrintFee ?? store.pricing.backPrintFee)),
      armPrintFee: Math.max(0, Number(body.armPrintFee ?? store.pricing.armPrintFee)),
      pressingFee: Math.max(0, Number(body.pressingFee ?? store.pricing.pressingFee)),
      sewingFee: Math.max(0, Number(body.sewingFee ?? store.pricing.sewingFee)),
      customColorFee: Math.max(0, Number(body.customColorFee ?? store.pricing.customColorFee)),
      exchangeRates: {
        TRY: 1,
        USD: Math.max(
          0.001,
          Number(body.exchangeRates?.USD ?? store.pricing.exchangeRates.USD)
        ),
        EUR: Math.max(
          0.001,
          Number(body.exchangeRates?.EUR ?? store.pricing.exchangeRates.EUR)
        ),
      },
      shippingFee: Math.max(0, Number(body.shippingFee ?? store.pricing.shippingFee)),
      freeShippingThreshold: Math.max(
        0,
        Number(body.freeShippingThreshold ?? store.pricing.freeShippingThreshold)
      ),
      targetDpi: Math.max(72, Math.min(600, Number(body.targetDpi ?? store.pricing.targetDpi))),
    };
    saveStore(store);
    res.json({ pricing: store.pricing });
  });

  // Admin Order Status (WooCommerce-style), Approval, Production & Tracking Update
  app.patch('/api/admin/orders/:id', requireAdmin, async (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Sipariş bulunamadı.' });
      return;
    }
    const {
      orderStatus,
      statusNote,
      notifyCustomer,
      productionStatus,
      paymentStatus,
      approvalStatus,
      approvalNote,
      trackingNumber,
      cargoProvider,
    } = req.body as {
      orderStatus?: OrderStatus;
      statusNote?: string;
      notifyCustomer?: boolean;
      productionStatus?: OrderProductionStatus;
      paymentStatus?: OrderRecord['paymentStatus'];
      approvalStatus?: ApprovalStatus;
      approvalNote?: string;
      trackingNumber?: string;
      cargoProvider?: OrderRecord['cargoProvider'];
    };

    const previousStatus = order.orderStatus || normalizeLegacyOrderStatus(order);
    let nextOrderStatus: OrderStatus = previousStatus;

    if (orderStatus !== undefined) {
      if (!isValidOrderStatus(orderStatus)) {
        res.status(400).json({ error: 'Geçersiz sipariş durumu.' });
        return;
      }
      nextOrderStatus = orderStatus;
    }

    if (approvalStatus) {
      order.approvalStatus = approvalStatus;
      if (approvalStatus === 'approved') {
        if (order.productionStatus === 'awaiting_approval') {
          order.productionStatus = 'design_ready';
        }
        if (orderStatus === undefined && previousStatus === 'on_hold') {
          nextOrderStatus = 'processing';
        }
      }
    }
    if (approvalNote !== undefined) order.approvalNote = approvalNote.trim().slice(0, 300);
    if (productionStatus) {
      order.productionStatus = productionStatus;
      if (orderStatus === undefined && productionStatus === 'delivered') {
        nextOrderStatus = 'completed';
      }
    }
    if (paymentStatus) order.paymentStatus = paymentStatus;
    if (trackingNumber !== undefined) order.trackingNumber = trackingNumber.trim().slice(0, 64);
    if (cargoProvider) order.cargoProvider = cargoProvider;

    const cleanNote = typeof statusNote === 'string' ? statusNote.trim().slice(0, 400) : '';
    const statusChanged = nextOrderStatus !== previousStatus;
    const now = new Date().toISOString();
    order.orderStatus = nextOrderStatus;
    order.updatedAt = now;

    if (!Array.isArray(order.statusHistory)) {
      order.statusHistory = [];
    }

    let statusEmailNotification: EmailNotificationRecord | null = null;
    if (statusChanged || cleanNote) {
      const sess = getBearerSession(req);
      if (notifyCustomer !== false) {
        const emailPayload = buildOrderStatusUpdatedEmail({
          order,
          previousStatus,
          newStatus: nextOrderStatus,
          note: cleanNote || undefined,
        });
        statusEmailNotification = await createAndDispatchEmailNotification({
          type: 'order_status_updated_customer',
          recipientRole: 'customer',
          orderId: order.id,
          orderCode: order.orderCode,
          ...emailPayload,
        });
      }

      order.statusHistory.unshift({
        id: `hist-${crypto.randomUUID().slice(0, 8)}`,
        status: nextOrderStatus,
        previousStatus: statusChanged ? previousStatus : undefined,
        note: cleanNote || undefined,
        changedBy: sess?.email || getAdminNotificationEmail(),
        createdAt: now,
        emailNotificationId: statusEmailNotification?.id,
      });
    }

    saveStore(store);
    res.json({ order, statusEmailNotification });
  });

  // Admin Send Stored Email Notification via Connected Gmail OAuth Token
  app.post('/api/admin/email/send-via-gmail', requireAdmin, async (req, res) => {
    try {
      const googleToken = String(req.headers['x-google-access-token'] || '').trim();
      const { notificationId } = req.body as { notificationId?: string };
      if (!googleToken) {
        res.status(401).json({ error: 'Gmail access token missing. Please sign in with Google first.' });
        return;
      }
      if (!notificationId) {
        res.status(400).json({ error: 'notificationId is required.' });
        return;
      }

      const notification = store.emailNotifications.find((n) => n.id === notificationId);
      if (!notification) {
        res.status(404).json({ error: 'Email notification record not found.' });
        return;
      }

      const raw = buildRawMimeMessage({
        to: notification.recipientEmail,
        from: getAdminNotificationEmail(),
        subject: notification.subject,
        textBody: notification.textBody,
        htmlBody: notification.htmlBody,
      });

      const gmailRes = await fetch(
        'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${googleToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ raw }),
        }
      );

      if (!gmailRes.ok) {
        const errBody = await gmailRes.text().catch(() => '');
        notification.status = 'failed';
        notification.deliveryChannel = 'gmail_api';
        notification.errorMessage = `Gmail API ${gmailRes.status}: ${errBody.slice(0, 180)}`;
        saveStore(store);
        res.status(gmailRes.status === 401 ? 401 : 502).json({
          error:
            gmailRes.status === 401
              ? 'Gmail session expired. Please reconnect your Google account.'
              : 'Gmail delivery failed. Please check your Gmail connection.',
          notification,
        });
        return;
      }

      const sentData = (await gmailRes.json()) as { id?: string };
      notification.status = 'sent';
      notification.deliveryChannel = 'gmail_api';
      notification.gmailMessageId = sentData.id;
      notification.errorMessage = undefined;
      notification.sentAt = new Date().toISOString();
      saveStore(store);
      res.json({ notification });
    } catch (err) {
      console.error('Gmail send error:', err);
      res.status(500).json({ error: 'Could not send email via Gmail.' });
    }
  });

  // Admin Create Test Notification addressed to mohsin13awan@gmail.com
  app.post('/api/admin/email/test', requireAdmin, async (_req, res) => {
    const adminEmail = getAdminNotificationEmail();
    const notification = await createAndDispatchEmailNotification({
      type: 'admin_test',
      recipientRole: 'admin',
      recipientEmail: adminEmail,
      subject: '[Miniba Atelier] Admin Notification Test',
      textBody: `This is a live test notification confirming that Miniba Atelier website alerts and new order emails are connected to ${adminEmail}.`,
      htmlBody: `<p>This is a live test notification confirming that <strong>Miniba Atelier</strong> website alerts and new order emails are connected to <strong>${adminEmail}</strong>.</p>`,
    });
    res.status(201).json({ notification });
  });

  // Admin Atelier Library Pictures CRUD
  app.post('/api/admin/library-pictures', requireAdmin, (req, res) => {
    const body = req.body as Partial<LibraryPictureItem>;
    if (!body.name?.trim() || !body.imageUrl?.trim()) {
      res.status(400).json({ error: 'Görsel adı ve görsel adresi zorunludur.' });
      return;
    }
    const pic: LibraryPictureItem = {
      id: `lib-${crypto.randomUUID().slice(0, 8)}`,
      name: body.name.trim().slice(0, 80),
      nameEn: body.nameEn?.trim().slice(0, 80),
      nameFr: body.nameFr?.trim().slice(0, 80),
      category: body.category?.trim() || 'Botanik',
      tags: Array.isArray(body.tags) ? body.tags : [],
      imageUrl: body.imageUrl.trim(),
      enabled: true,
    };
    store.libraryPictures.unshift(pic);
    saveStore(store);
    res.status(201).json({ libraryPicture: pic });
  });

  app.delete('/api/admin/library-pictures/:id', requireAdmin, (req, res) => {
    store.libraryPictures = store.libraryPictures.filter((p) => p.id !== req.params.id);
    saveStore(store);
    res.json({ ok: true });
  });

  // Admin Design Library Management
  app.post('/api/admin/artworks', requireAdmin, (req, res) => {
    const body = req.body as Partial<ArtworkItem>;
    if (!body.name?.trim() || !body.svgPath?.trim()) {
      res.status(400).json({ error: 'Çizim adı ve SVG yolu gereklidir.' });
      return;
    }
    const item: ArtworkItem = {
      id: `art-${crypto.randomUUID().slice(0, 8)}`,
      name: body.name.trim(),
      category: body.category?.trim() || 'Minimalist',
      tags: Array.isArray(body.tags) ? body.tags : [],
      svgPath: body.svgPath.trim(),
      viewBox: body.viewBox?.trim() || '0 0 100 100',
      defaultColor: body.defaultColor || '#181614',
      enabled: true,
    };
    store.artworks.unshift(item);
    saveStore(store);
    res.status(201).json({ artwork: item });
  });

  app.patch('/api/admin/artworks/:id', requireAdmin, (req, res) => {
    const item = store.artworks.find((a) => a.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Çizim bulunamadı.' });
      return;
    }
    if (req.body.enabled !== undefined) item.enabled = Boolean(req.body.enabled);
    if (req.body.name) item.name = String(req.body.name);
    if (req.body.category) item.category = String(req.body.category);
    saveStore(store);
    res.json({ artwork: item });
  });

  app.patch('/api/admin/fonts/:id', requireAdmin, (req, res) => {
    const item = store.fonts.find((f) => f.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Font bulunamadı.' });
      return;
    }
    if (req.body.enabled !== undefined) item.enabled = Boolean(req.body.enabled);
    saveStore(store);
    res.json({ font: item });
  });

  app.post('/api/admin/discounts', requireAdmin, (req, res) => {
    const body = req.body as Partial<DiscountCode>;
    if (!body.code?.trim() || !body.value) {
      res.status(400).json({ error: 'Kod ve indirim değeri zorunludur.' });
      return;
    }
    const code = body.code.trim().toUpperCase();
    store.discounts = store.discounts.filter((d) => d.code !== code);
    const discount: DiscountCode = {
      code,
      type: body.type === 'fixed' ? 'fixed' : 'percent',
      value: Math.max(1, Number(body.value)),
      minOrderAmount: Math.max(0, Number(body.minOrderAmount) || 0),
      active: body.active !== false,
      description: body.description?.trim() || `${code} kampanya kodu`,
    };
    store.discounts.unshift(discount);
    saveStore(store);
    res.status(201).json({ discount });
  });

  app.delete('/api/admin/discounts/:code', requireAdmin, (req, res) => {
    const code = req.params.code.toUpperCase();
    store.discounts = store.discounts.filter((d) => d.code !== code);
    saveStore(store);
    res.json({ ok: true });
  });

  app.put('/api/admin/content', requireAdmin, (req, res) => {
    const { siteContent, faqs, legalDocs } = req.body as {
      siteContent?: Partial<SiteContent>;
      faqs?: FaqItem[];
      legalDocs?: LegalDocument[];
    };
    if (siteContent) {
      store.siteContent = { ...store.siteContent, ...siteContent };
    }
    if (Array.isArray(faqs)) store.faqs = faqs;
    if (Array.isArray(legalDocs)) store.legalDocs = legalDocs;
    saveStore(store);
    res.json({
      siteContent: store.siteContent,
      faqs: store.faqs,
      legalDocs: store.legalDocs,
    });
  });

  app.patch('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    const review = store.reviews.find((r) => r.id === req.params.id);
    if (!review) {
      res.status(404).json({ error: 'Değerlendirme bulunamadı.' });
      return;
    }
    const status = req.body.status;
    if (status === 'approved' || status === 'rejected' || status === 'pending') {
      review.status = status;
    }
    saveStore(store);
    res.json({ review });
  });

  // --- Mount Vite middleware (dev) or static dist (prod) ---
  const distPath = path.resolve(__dirname, 'dist');
  const hasDistBuild = fs.existsSync(path.join(distPath, 'index.html'));
  const isProduction =
    hasDistBuild &&
    (process.env.NODE_ENV === 'production' ||
      process.env.npm_lifecycle_event === 'start' ||
      (Boolean(process.env.K_SERVICE) && process.env.NODE_ENV !== 'development'));

  const imagesDir = path.resolve(__dirname, 'src', 'assets', 'images');
  if (fs.existsSync(imagesDir)) {
    app.use('/src/assets/images', express.static(imagesDir, { maxAge: '7d' }));
  }

  if (isProduction) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Miniba Atelier server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
