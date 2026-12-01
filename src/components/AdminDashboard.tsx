import { useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Lock,
  LogOut,
  Mail,
  Package,
  Palette,
  Plus,
  Send,
  Settings,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  ApprovalStatus,
  ArtworkItem,
  Currency,
  CustomerReview,
  DesignTemplate,
  DiscountCode,
  EmailNotificationRecord,
  FaqItem,
  FontOption,
  IntegrationStatus,
  Language,
  LegalDocument,
  LibraryPictureItem,
  OrderProductionStatus,
  OrderRecord,
  OrderStatus,
  PricingConfig,
  Product,
  SiteContent,
  TShirtSide,
} from '../types';
import {
  formatPrice,
  localizeApprovalStatus,
  localizeColorLabel,
  localizeCraftMethod,
  localizeGarmentType,
  PRODUCTION_STATUS_LABELS,
  PRODUCTION_STATUS_ORDER,
} from '../i18n/translations';
import {
  ADMIN_PRIMARY_EMAIL,
  localizeOrderStatus,
  ORDER_STATUS_LIST,
  ORDER_STATUS_META,
} from '../utils/orderStatus';
import {
  getGoogleAccessToken,
  getGoogleUser,
  googleLogout,
  googleSignIn,
  initGoogleAuth,
} from '../services/googleAuth';
import { renderProductionTransparentPng } from '../utils/canvasExport';
import { GoogleSignInButton } from './GoogleSignInButton';
import { SafeImage } from './SafeImage';
import { TShirtLiveMockup } from './TShirtLiveMockup';

type AdminTab =
  | 'analytics'
  | 'orders'
  | 'notifications'
  | 'products'
  | 'pricing'
  | 'library'
  | 'customers'
  | 'content';

interface AdminDashboardData {
  orders: OrderRecord[];
  products: Product[];
  pricing: PricingConfig;
  artworks: ArtworkItem[];
  libraryPictures?: LibraryPictureItem[];
  templates: DesignTemplate[];
  fonts: FontOption[];
  discounts: DiscountCode[];
  faqs: FaqItem[];
  legalDocs: LegalDocument[];
  siteContent: SiteContent;
  reviews: CustomerReview[];
  customers: Array<{
    id: string;
    name: string;
    email: string;
    phone: string;
    createdAt: string;
    orderCount: number;
  }>;
  emailNotifications: EmailNotificationRecord[];
  adminEmail: string;
  integrations: IntegrationStatus;
  analytics: {
    totalRevenue: number;
    orderCount: number;
    customOrdersCount: number;
    pendingApprovalCount?: number;
    customerCount: number;
    averageOrderValue: number;
    topProducts: Array<{ name: string; qty: number; revenue: number }>;
  };
}

interface AdminDashboardProps {
  adminToken: string | null;
  lang?: Language;
  currency?: Currency;
  onAdminTokenChange: (token: string | null) => void;
  onStoreUpdated: () => void;
}

export function AdminDashboard({
  adminToken,
  lang = 'tr',
  currency = 'TRY',
  onAdminTokenChange,
  onStoreUpdated,
}: AdminDashboardProps) {
  const [statusChecked, setStatusChecked] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [configuredAdminEmail, setConfiguredAdminEmail] = useState(ADMIN_PRIMARY_EMAIL);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [googleAuthLoading, setGoogleAuthLoading] = useState(false);

  // Connected Gmail state (access token cached strictly in memory via googleAuth.ts)
  const [gmailConnectedEmail, setGmailConnectedEmail] = useState<string | null>(
    () => getGoogleUser()?.email || null
  );
  const [hasGmailToken, setHasGmailToken] = useState<boolean>(() => Boolean(getGoogleAccessToken()));

  const [tab, setTab] = useState<AdminTab>('orders');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderFilter, setOrderFilter] = useState<'all' | 'pending_approval' | OrderStatus>('all');
  const [approvalNoteDraft, setApprovalNoteDraft] = useState('');

  // WooCommerce-style Order Status Editor Drafts
  const [orderStatusDraft, setOrderStatusDraft] = useState<OrderStatus>('pending');
  const [statusNoteDraft, setStatusNoteDraft] = useState('');
  const [notifyCustomerEmail, setNotifyCustomerEmail] = useState(true);
  const [notifFilter, setNotifFilter] = useState<'all' | 'queued_for_gmail' | 'sent'>('all');
  const [sendingGmail, setSendingGmail] = useState(false);

  // Explicit Confirmation Modal state (MANDATORY before sending any Gmail email)
  const [confirmDialog, setConfirmDialog] = useState<
    | null
    | {
        kind: 'order_status';
        order: OrderRecord;
        nextStatus: OrderStatus;
        note: string;
        sendEmail: boolean;
      }
    | {
        kind: 'dispatch_notifications';
        notifications: EmailNotificationRecord[];
      }
    | {
        kind: 'send_test_email';
        adminEmail: string;
      }
  >(null);

  const [notice, setNotice] = useState<string | null>(null);

  // Local editable drafts
  const [pricingDraft, setPricingDraft] = useState<PricingConfig | null>(null);
  const [contentDraft, setContentDraft] = useState<SiteContent | null>(null);
  const [newProduct, setNewProduct] = useState({
    name: '',
    category: 'baby' as 'baby' | 'ready-tshirt',
    subcategory: 'Miniba Uyku Setleri',
    price: 990,
    stock: 15,
    description: '',
  });
  const [newDiscount, setNewDiscount] = useState({
    code: '',
    type: 'percent' as 'percent' | 'fixed',
    value: 10,
    minOrderAmount: 500,
    description: '',
  });
  const [newArtwork, setNewArtwork] = useState({
    name: '',
    category: 'Minimalist',
    svgPath: 'M50 15 L85 85 L15 85 Z',
  });
  const [newLibraryPic, setNewLibraryPic] = useState({
    name: '',
    category: 'Botanical',
    imageUrl: '',
  });

  function showNotice(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice((curr) => (curr === msg ? null : curr)), 4000);
  }

  useEffect(() => {
    const unsub = initGoogleAuth(
      (user) => {
        setGmailConnectedEmail(user.email || ADMIN_PRIMARY_EMAIL);
        setHasGmailToken(true);
      },
      () => {
        setGmailConnectedEmail(null);
        setHasGmailToken(false);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((s) => {
        setNeedsSetup(Boolean(s.needsSetup));
        setEnvConfigured(Boolean(s.envConfigured));
        if (s.adminEmail) setConfiguredAdminEmail(s.adminEmail);
        setStatusChecked(true);
      })
      .catch(() => setStatusChecked(true));
  }, []);

  async function fetchDashboard(tokenToUse: string) {
    const res = await fetch('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${tokenToUse}` },
    });
    if (res.status === 401) {
      onAdminTokenChange(null);
      return;
    }
    if (res.ok) {
      const payload = (await res.json()) as AdminDashboardData;
      setData(payload);
      setPricingDraft(payload.pricing);
      setContentDraft(payload.siteContent);
      if (payload.adminEmail) setConfiguredAdminEmail(payload.adminEmail);
    }
  }

  useEffect(() => {
    if (adminToken) {
      fetchDashboard(adminToken);
    }
  }, [adminToken]);

  async function handleGoogleAdminSignIn() {
    setAuthError(null);
    setGoogleAuthLoading(true);
    try {
      const { user, accessToken } = await googleSignIn();
      setGmailConnectedEmail(user.email || ADMIN_PRIMARY_EMAIL);
      setHasGmailToken(true);

      const res = await fetch('/api/admin/google-login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ accessToken }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(
          json.error ||
            `Only ${configuredAdminEmail} is authorized to sign in as Admin.`
        );
        return;
      }
      onAdminTokenChange(json.token);
      showNotice(`Connected as ${user.email || configuredAdminEmail} with Gmail enabled.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In cancelled or failed.';
      setAuthError(msg);
    } finally {
      setGoogleAuthLoading(false);
    }
  }

  async function handleConnectGmailInsideAdmin() {
    setGoogleAuthLoading(true);
    try {
      const { user } = await googleSignIn();
      setGmailConnectedEmail(user.email || configuredAdminEmail);
      setHasGmailToken(true);
      showNotice(`Gmail connected (${user.email || configuredAdminEmail}).`);
    } catch {
      showNotice('Gmail connection was cancelled or failed.');
    } finally {
      setGoogleAuthLoading(false);
    }
  }

  async function handleAdminAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    if (needsSetup && password !== confirmPassword) {
      setAuthError('Şifreler birbiriyle eşleşmiyor.');
      return;
    }
    setAuthLoading(true);
    try {
      const endpoint = needsSetup ? '/api/admin/bootstrap' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || 'Giriş yapılamadı.');
        return;
      }
      setNeedsSetup(false);
      setPassword('');
      setConfirmPassword('');
      onAdminTokenChange(json.token);
    } catch {
      setAuthError('Sunucuya bağlanılamadı.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function adminFetch(url: string, options: RequestInit = {}) {
    if (!adminToken) return null;
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
        ...(options.headers || {}),
      },
    });
    if (res.ok) {
      await fetchDashboard(adminToken);
      onStoreUpdated();
    }
    return res;
  }

  async function sendNotificationIdsViaGmail(notificationIds: string[]): Promise<{
    sentCount: number;
    failedCount: number;
    needsReconnect: boolean;
  }> {
    if (!adminToken) return { sentCount: 0, failedCount: notificationIds.length, needsReconnect: false };
    const token = getGoogleAccessToken();
    if (!token) {
      return { sentCount: 0, failedCount: notificationIds.length, needsReconnect: true };
    }

    let sentCount = 0;
    let failedCount = 0;
    let needsReconnect = false;

    for (const notificationId of notificationIds) {
      const res = await fetch('/api/admin/email/send-via-gmail', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
          'X-Google-Access-Token': token,
        },
        body: JSON.stringify({ notificationId }),
      });
      if (res.status === 401) {
        needsReconnect = true;
        failedCount += 1;
        setHasGmailToken(false);
        break;
      }
      if (res.ok) {
        sentCount += 1;
      } else {
        failedCount += 1;
      }
    }

    await fetchDashboard(adminToken);
    return { sentCount, failedCount, needsReconnect };
  }

  async function executeOrderStatusUpdate(
    order: OrderRecord,
    nextStatus: OrderStatus,
    note: string,
    sendEmail: boolean
  ) {
    if (!adminToken) return;
    setSendingGmail(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          orderStatus: nextStatus,
          statusNote: note,
          notifyCustomer: sendEmail,
        }),
      });
      if (!res.ok) {
        showNotice('Sipariş durumu güncellenemedi.');
        return;
      }
      const json = (await res.json()) as {
        order: OrderRecord;
        statusEmailNotification?: EmailNotificationRecord | null;
      };

      setStatusNoteDraft('');

      const notif = json.statusEmailNotification;
      if (sendEmail && notif && notif.status !== 'sent' && getGoogleAccessToken()) {
        const result = await sendNotificationIdsViaGmail([notif.id]);
        if (result.sentCount > 0) {
          showNotice(
            `Order status updated to ${localizeOrderStatus(nextStatus, 'en')} and email sent to ${order.customerEmail} via Gmail.`
          );
          onStoreUpdated();
          return;
        }
      }

      await fetchDashboard(adminToken);
      onStoreUpdated();

      if (sendEmail && notif) {
        showNotice(
          notif.status === 'sent'
            ? `Order status updated to ${localizeOrderStatus(nextStatus, 'en')} & email sent to ${order.customerEmail}.`
            : `Order status updated to ${localizeOrderStatus(nextStatus, 'en')}. Email queued for Gmail dispatch (${order.customerEmail}).`
        );
      } else {
        showNotice(`Order status updated to ${localizeOrderStatus(nextStatus, 'en')}.`);
      }
    } finally {
      setSendingGmail(false);
    }
  }

  async function executeConfirmedDialogAction(overrideSendEmail?: boolean) {
    if (!confirmDialog) return;
    const current = confirmDialog;
    setConfirmDialog(null);

    if (current.kind === 'order_status') {
      await executeOrderStatusUpdate(
        current.order,
        current.nextStatus,
        current.note,
        overrideSendEmail !== undefined ? overrideSendEmail : current.sendEmail
      );
      return;
    }

    if (current.kind === 'dispatch_notifications') {
      setSendingGmail(true);
      try {
        const ids = current.notifications.map((n) => n.id);
        const res = await sendNotificationIdsViaGmail(ids);
        if (res.needsReconnect) {
          showNotice('Please connect Gmail (mohsin13awan@gmail.com) first to send emails.');
        } else {
          showNotice(
            `Sent ${res.sentCount} email(s) via Gmail${res.failedCount ? ` (${res.failedCount} failed)` : ''}.`
          );
        }
      } finally {
        setSendingGmail(false);
      }
      return;
    }

    if (current.kind === 'send_test_email') {
      if (!adminToken) return;
      setSendingGmail(true);
      try {
        const res = await fetch('/api/admin/email/test', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
        });
        if (!res.ok) {
          showNotice('Could not create test notification.');
          return;
        }
        const { notification } = (await res.json()) as { notification: EmailNotificationRecord };
        if (notification.status === 'sent') {
          await fetchDashboard(adminToken);
          showNotice(`Test email sent to ${current.adminEmail} via SMTP.`);
          return;
        }
        if (getGoogleAccessToken()) {
          const sent = await sendNotificationIdsViaGmail([notification.id]);
          if (sent.sentCount > 0) {
            showNotice(`Test email sent directly to ${current.adminEmail} via Gmail!`);
            return;
          }
        }
        await fetchDashboard(adminToken);
        showNotice(`Test notification queued for ${current.adminEmail}. Connect Gmail to send.`);
      } finally {
        setSendingGmail(false);
      }
    }
  }

  async function handleDownloadServerProductionFile(url: string, filename: string) {
    if (!adminToken) return;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (!res.ok) {
      showNotice('Sunucu dosyası bulunamadı.');
      return;
    }
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(objUrl);
  }

  async function handleRegenerateProductionPng(
    orderCode: string,
    side: TShirtSide,
    design: NonNullable<OrderRecord['items'][number]['customDesign']>
  ) {
    const elements =
      side === 'front'
        ? design.frontElements
        : side === 'back'
          ? design.backElements
          : side === 'left-arm'
            ? design.leftArmElements || []
            : design.rightArmElements || [];
    if (elements.length === 0) return;
    const result = await renderProductionTransparentPng({
      elements,
      printAreaCm: design.printAreaCm,
      targetDpi: design.targetDpi,
    });
    const a = document.createElement('a');
    a.href = result.dataUrl;
    a.download = `${orderCode}-${side}-${result.dpi}dpi-production.png`;
    a.click();
    showNotice(`300 DPI üretim PNG indirildi (${result.widthPx}×${result.heightPx} px).`);
  }

  // Gate: Admin Setup / Login Screen
  if (!adminToken) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="p-8 rounded-[28px] bg-white border border-[#DDE3CE] shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 text-[#263214]">
            <Lock className="w-5 h-5 text-[#587223]" />
            <h1 className="font-editorial text-3xl">Atölye Yönetim Paneli</h1>
          </div>

          <div className="p-3.5 rounded-[18px] bg-[#F2F4EB] border border-[#C9D29F] text-xs text-[#263214] space-y-1">
            <p className="font-semibold flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#587223]" />
              <span>Connected Admin Inbox: {configuredAdminEmail}</span>
            </p>
            <p className="text-[11px] text-[#4A5438]">
              Sign in with your connected Google account to access Admin & send order emails via Gmail.
            </p>
          </div>

          <GoogleSignInButton
            onClick={handleGoogleAdminSignIn}
            disabled={googleAuthLoading}
            label={
              googleAuthLoading
                ? 'Connecting Google...'
                : `Sign in with Google (${configuredAdminEmail})`
            }
            className="w-full"
          />

          <div className="flex items-center gap-3 text-[11px] text-[#76825F]">
            <span className="flex-1 h-px bg-[#E3E8D4]" />
            <span>or sign in with admin password</span>
            <span className="flex-1 h-px bg-[#E3E8D4]" />
          </div>

          {!statusChecked ? (
            <p className="text-xs text-[#766B60]">Güvenlik durumu kontrol ediliyor...</p>
          ) : (
            <form onSubmit={handleAdminAuth} className="space-y-4">
              {needsSetup ? (
                <p className="text-xs text-[#4F4840] leading-relaxed bg-[#FAFBF6] border border-[#DDE3CE] rounded-2xl p-3">
                  İlk kurulum: Henüz bir yönetici şifresi tanımlanmamış. Lütfen en az 8 karakterli
                  bir yönetici şifresi belirleyin (sunucuda güvenli biçimde şifrelenerek saklanır).
                </p>
              ) : (
                <p className="text-xs text-[#5C544C]">
                  {envConfigured
                    ? 'Yönetici şifresi ortam değişkeni (ADMIN_PASSWORD) üzerinden doğrulanmaktadır.'
                    : 'Devam etmek için yönetici şifrenizi girin.'}
                </p>
              )}

              <div>
                <label htmlFor="adm-pass" className="block text-xs text-[#5C544C] mb-1">
                  Yönetici Şifresi
                </label>
                <input
                  id="adm-pass"
                  type="password"
                  required
                  minLength={needsSetup ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223]"
                />
              </div>

              {needsSetup && (
                <div>
                  <label htmlFor="adm-pass-confirm" className="block text-xs text-[#5C544C] mb-1">
                    Şifre Tekrar
                  </label>
                  <input
                    id="adm-pass-confirm"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223]"
                  />
                </div>
              )}

              {authError && <p className="text-xs text-red-700">{authError}</p>}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 rounded-full bg-[#263214] text-[#FAFBF6] text-xs font-medium hover:bg-[#3A4A1F]"
              >
                {authLoading
                  ? 'Doğrulanıyor...'
                  : needsSetup
                    ? 'Yönetici Şifresi Oluştur & Giriş Yap'
                    : 'Yönetim Paneline Giriş Yap'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (!data || !pricingDraft || !contentDraft) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-16 text-sm text-[#766B60]">
        Yönetim verileri yükleniyor...
      </div>
    );
  }

  const pendingApprovalOrders = data.orders.filter(
    (o) => o.requiresApproval && (o.approvalStatus === 'pending_approval' || !o.approvalStatus)
  );
  const displayedOrders =
    orderFilter === 'all'
      ? data.orders
      : orderFilter === 'pending_approval'
        ? pendingApprovalOrders
        : data.orders.filter((o) => o.orderStatus === orderFilter);
  const selectedOrder =
    displayedOrders.find((o) => o.id === selectedOrderId) || displayedOrders[0] || null;
  const money = (v: number) => formatPrice(v, currency, lang, data.pricing.exchangeRates);

  const queuedEmailCount = (data.emailNotifications || []).filter(
    (n) => n.status === 'queued_for_gmail' || n.status === 'failed'
  ).length;
  const displayedNotifications = (data.emailNotifications || []).filter((n) =>
    notifFilter === 'all'
      ? true
      : notifFilter === 'sent'
        ? n.status === 'sent'
        : n.status !== 'sent'
  );

  const navTabs: Array<{ id: AdminTab; label: string; icon: typeof BarChart3 }> = [
    {
      id: 'orders',
      label: `Siparişler (${data.orders.length})${pendingApprovalOrders.length ? ` · ${pendingApprovalOrders.length} Onay` : ''}`,
      icon: Package,
    },
    {
      id: 'notifications',
      label: `E-posta & Gmail${queuedEmailCount ? ` (${queuedEmailCount})` : ''}`,
      icon: Bell,
    },
    { id: 'analytics', label: 'Analitik', icon: BarChart3 },
    { id: 'products', label: `Ürünler (${data.products.length})`, icon: ShoppingBag },
    { id: 'pricing', label: 'Fiyat, İşçilik & Döviz', icon: Settings },
    { id: 'library', label: 'Tasarım Kütüphanesi', icon: Palette },
    { id: 'customers', label: 'Müşteriler & Yorumlar', icon: Users },
    { id: 'content', label: 'Site İçeriği & Yasal', icon: FileText },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#DDE3CE]">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#587223] font-medium">
            Miniba Atelier · Yönetim & Üretim Merkezi
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#263214]">Yönetim Paneli</h1>
          <p className="text-xs text-[#5E684B] mt-1 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#263214]">
              <Mail className="w-3.5 h-3.5 text-[#587223]" />
              Admin Inbox: <strong>{data.adminEmail || configuredAdminEmail}</strong>
            </span>
            <span>·</span>
            <span className={hasGmailToken ? 'text-emerald-700 font-medium' : 'text-amber-700'}>
              {hasGmailToken
                ? `Gmail Connected (${gmailConnectedEmail || data.adminEmail})`
                : data.integrations.smtpConfigured
                  ? 'Automatic SMTP Connected'
                  : 'Connect Gmail to send emails with 1 click'}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {notice && (
            <span className="text-xs px-3.5 py-1.5 rounded-full bg-[#587223] text-[#FAFBF6]">
              {notice}
            </span>
          )}
          {!hasGmailToken && (
            <GoogleSignInButton
              onClick={handleConnectGmailInsideAdmin}
              disabled={googleAuthLoading}
              label="Connect Gmail"
              className="py-1.5 px-3.5 text-xs"
            />
          )}
          <button
            type="button"
            onClick={async () => {
              await adminFetch('/api/admin/logout', { method: 'POST' });
              await googleLogout().catch(() => {});
              setHasGmailToken(false);
              setGmailConnectedEmail(null);
              onAdminTokenChange(null);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#D4DCC1] text-xs font-medium hover:border-[#587223]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Çıkış Yap</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {navTabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                tab === t.id
                  ? 'bg-[#587223] text-[#FAFBF6]'
                  : 'bg-white border border-[#DDE3CE] text-[#4A5438] hover:border-[#587223]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* MODULE 1: ANALYTICS */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Toplam Ciro', value: money(data.analytics.totalRevenue) },
              { label: 'Toplam Sipariş', value: String(data.analytics.orderCount) },
              { label: 'Onay Bekleyen Tasarım', value: String(pendingApprovalOrders.length) },
              { label: 'Ortalama Sepet', value: money(data.analytics.averageOrderValue) },
            ].map((kpi) => (
              <div key={kpi.label} className="p-5 bg-white border border-[#DDE3CE]">
                <p className="text-xs text-[#5E684B] mb-1">{kpi.label}</p>
                <p className="text-2xl font-semibold text-[#263214] tabular-nums">{kpi.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 bg-white border border-[#DDE3CE] space-y-3">
              <h2 className="font-editorial text-2xl text-[#263214]">En Çok Satan Ürünler</h2>
              {data.analytics.topProducts.length === 0 ? (
                <p className="text-xs text-[#5E684B]">Henüz satış kaydı oluşmadı.</p>
              ) : (
                <div className="space-y-2 text-xs tabular-nums">
                  {data.analytics.topProducts.map((tp) => (
                    <div key={tp.name} className="flex justify-between py-2 border-b border-[#EAEEE0]">
                      <span className="font-medium text-[#263214]">{tp.name}</span>
                      <span>
                        {tp.qty} adet · <strong>{money(tp.revenue)}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-6 bg-white border border-[#DDE3CE] space-y-3">
              <h2 className="font-editorial text-2xl text-[#263214]">
                Entegrasyon & Üretim Durumu
              </h2>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-2 border-b border-[#EAEEE0]">
                  <span>Wave Payment System (WAVE_API_KEY)</span>
                  <span className={data.integrations.waveConfigured ? 'text-emerald-700 font-medium' : 'text-amber-700'}>
                    {data.integrations.waveConfigured ? 'Bağlandı' : 'Entegrasyona Hazır (WAVE_API_KEY)'}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-[#EAEEE0]">
                  <span>Banka Havalesi / EFT</span>
                  <span className="text-emerald-700 font-medium">Aktif</span>
                </div>
                <div className="flex justify-between py-2 border-b border-[#EAEEE0]">
                  <span>Kargo API ({data.integrations.cargoProviderName})</span>
                  <span className={data.integrations.cargoApiConfigured ? 'text-emerald-700 font-medium' : 'text-amber-700'}>
                    {data.integrations.cargoApiConfigured ? 'Yapılandırıldı' : 'Manuel takip numarası aktif'}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span>Baskı & Nakış Çıktısı</span>
                  <span className="text-emerald-700 font-medium">
                    Aktif ({data.pricing.printAreaCm.width}×{data.pricing.printAreaCm.height} cm · {data.pricing.targetDpi} DPI PNG)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODULE 2: ORDERS & WOOCOMMERCE ORDER STATUS WORKFLOW */}
      {tab === 'orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            {/* WooCommerce-style Order Status Filters */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setOrderFilter('all')}
                className={`px-3 py-1.5 rounded-full text-[11px] font-medium border ${
                  orderFilter === 'all'
                    ? 'bg-[#587223] text-[#FAFBF6] border-[#587223]'
                    : 'bg-white text-[#4A5438] border-[#DDE3CE]'
                }`}
              >
                All ({data.orders.length})
              </button>
              {ORDER_STATUS_LIST.map((st) => {
                const count = data.orders.filter((o) => o.orderStatus === st).length;
                if (count === 0 && orderFilter !== st) return null;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderFilter(st)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-medium border ${
                      orderFilter === st
                        ? 'bg-[#587223] text-[#FAFBF6] border-[#587223]'
                        : 'bg-white text-[#4A5438] border-[#DDE3CE]'
                    }`}
                  >
                    {localizeOrderStatus(st, 'en')} ({count})
                  </button>
                );
              })}
              {pendingApprovalOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() => setOrderFilter('pending_approval')}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-medium border ${
                    orderFilter === 'pending_approval'
                      ? 'bg-[#587223] text-[#FAFBF6] border-[#587223]'
                      : 'bg-amber-50 text-amber-800 border-amber-300'
                  }`}
                >
                  Design Approval ({pendingApprovalOrders.length})
                </button>
              )}
            </div>

            <div className="space-y-2 max-h-[680px] overflow-y-auto atelier-scroll">
              {displayedOrders.length === 0 ? (
                <div className="p-8 rounded-[22px] bg-white border border-[#DDE3CE] text-xs text-[#5E684B]">
                  Bu filtrede sipariş bulunmuyor.
                </div>
              ) : (
                displayedOrders.map((ord) => {
                  const statusMeta =
                    ORDER_STATUS_META[ord.orderStatus] || ORDER_STATUS_META.pending;
                  return (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => {
                        setSelectedOrderId(ord.id);
                        setOrderStatusDraft(ord.orderStatus || 'pending');
                        setApprovalNoteDraft(ord.approvalNote || '');
                        setStatusNoteDraft('');
                      }}
                      className={`w-full text-left p-4 rounded-[20px] border transition-colors ${
                        selectedOrder?.id === ord.id
                          ? 'border-[#587223] bg-[#F2F4EB]'
                          : 'border-[#DDE3CE] bg-white hover:border-[#587223]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-xs font-semibold text-[#263214]">
                          {ord.orderCode}
                        </span>
                        <span className="text-xs font-semibold tabular-nums">
                          {money(ord.total)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-semibold ${statusMeta.badgeClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                          {localizeOrderStatus(ord.orderStatus, 'en')}
                        </span>
                        {ord.requiresApproval && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-medium">
                            {localizeApprovalStatus(ord.approvalStatus || 'pending_approval', 'en')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#4A5438]">
                        {ord.customerName} · {ord.city} ·{' '}
                        {ord.paymentMethod === 'wave'
                          ? 'Wave'
                          : ord.paymentMethod === 'cash_on_delivery'
                            ? 'Cash on Delivery'
                            : 'Bank Transfer'}
                      </p>
                      <p className="text-[11px] text-[#5E684B] mt-1">
                        {PRODUCTION_STATUS_LABELS[ord.productionStatus]?.en} · {ord.items.length}{' '}
                        item(s)
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            {selectedOrder ? (
              <div className="p-6 rounded-[26px] bg-white border border-[#DDE3CE] space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#EAEEE0]">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-mono text-lg font-semibold text-[#263214]">
                        {selectedOrder.orderCode}
                      </h2>
                      <span
                        data-testid="admin-selected-order-status"
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${
                          (ORDER_STATUS_META[selectedOrder.orderStatus] || ORDER_STATUS_META.pending)
                            .badgeClass
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            (ORDER_STATUS_META[selectedOrder.orderStatus] || ORDER_STATUS_META.pending)
                              .dotClass
                          }`}
                        />
                        {localizeOrderStatus(selectedOrder.orderStatus, 'en')}
                      </span>
                    </div>
                    <p className="text-xs text-[#4A5438]">
                      {selectedOrder.customerName} · {selectedOrder.customerPhone} ·{' '}
                      {selectedOrder.customerEmail}
                    </p>
                    <p className="text-xs text-[#5E684B]">
                      {selectedOrder.address}, {selectedOrder.district} / {selectedOrder.city}
                    </p>
                  </div>
                  <span className="text-lg font-semibold tabular-nums text-[#263214]">
                    {money(selectedOrder.total)}
                  </span>
                </div>

                {/* WooCommerce-Style Order Status Manager (Visible in Customer Dashboard + Customer Email) */}
                <div
                  data-testid="admin-order-status-panel"
                  className="p-5 rounded-[22px] bg-[#FAFBF6] border border-[#C9D29F] space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#587223]">
                        Order Status (Customer Dashboard & Email)
                      </h3>
                      <p className="text-[11px] text-[#5E684B]">
                        Customers see this status immediately inside their dashboard and receive an email notification.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="admin-order-status-select"
                        className="block text-[11px] font-medium text-[#4A5438] mb-1"
                      >
                        Order Status
                      </label>
                      <select
                        id="admin-order-status-select"
                        value={
                          selectedOrderId === selectedOrder.id
                            ? orderStatusDraft
                            : selectedOrder.orderStatus || 'pending'
                        }
                        onChange={(e) => {
                          if (selectedOrderId !== selectedOrder.id) {
                            setSelectedOrderId(selectedOrder.id);
                          }
                          setOrderStatusDraft(e.target.value as OrderStatus);
                        }}
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-[#C9D29F] text-xs font-medium bg-white text-[#263214] focus:outline-none focus:border-[#587223]"
                      >
                        {ORDER_STATUS_LIST.map((st) => (
                          <option key={st} value={st}>
                            {ORDER_STATUS_META[st].en} ({ORDER_STATUS_META[st].tr})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-order-status-note"
                        className="block text-[11px] font-medium text-[#4A5438] mb-1"
                      >
                        Customer Note (Optional — shown in Dashboard & Email)
                      </label>
                      <input
                        id="admin-order-status-note"
                        type="text"
                        value={statusNoteDraft}
                        onChange={(e) => setStatusNoteDraft(e.target.value)}
                        placeholder="e.g., Your custom print is now in progress..."
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-[#D4DCC1] text-xs bg-white focus:outline-none focus:border-[#587223]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs text-[#263214] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notifyCustomerEmail}
                        onChange={(e) => setNotifyCustomerEmail(e.target.checked)}
                        className="rounded accent-[#587223]"
                      />
                      <span>
                        Send status update email to <strong>{selectedOrder.customerEmail}</strong>
                      </span>
                    </label>

                    <button
                      type="button"
                      disabled={sendingGmail}
                      onClick={() => {
                        const targetStatus =
                          selectedOrderId === selectedOrder.id
                            ? orderStatusDraft
                            : selectedOrder.orderStatus || 'pending';
                        if (notifyCustomerEmail) {
                          setConfirmDialog({
                            kind: 'order_status',
                            order: selectedOrder,
                            nextStatus: targetStatus,
                            note: statusNoteDraft,
                            sendEmail: true,
                          });
                        } else {
                          executeOrderStatusUpdate(selectedOrder, targetStatus, statusNoteDraft, false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-semibold hover:bg-[#435818] disabled:opacity-60 transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Update Order Status</span>
                    </button>
                  </div>

                  {/* Status History Timeline */}
                  {selectedOrder.statusHistory && selectedOrder.statusHistory.length > 0 && (
                    <div className="pt-3 border-t border-[#E3E8D4] space-y-1.5">
                      <p className="text-[11px] font-semibold text-[#4A5438]">
                        Order Status History
                      </p>
                      <div className="space-y-1.5 max-h-36 overflow-y-auto atelier-scroll">
                        {selectedOrder.statusHistory.map((h) => (
                          <div
                            key={h.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-white px-3 py-2 rounded-xl border border-[#EAEEE0]"
                          >
                            <span className="text-[#263214]">
                              <strong>{localizeOrderStatus(h.status, 'en')}</strong>
                              {h.note ? ` — ${h.note}` : ''}
                            </span>
                            <span className="text-[10px] text-[#76825F]">
                              {h.changedBy} · {new Date(h.createdAt).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Atelier Approval Workflow Controls */}
                {selectedOrder.requiresApproval && (
                  <div className="p-4 rounded-[20px] bg-[#F2F4EB] border border-[#C9D29F] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#263214]">
                        Özel Tasarım Atölye Onayı:{' '}
                        <span className="text-[#587223]">
                          {localizeApprovalStatus(selectedOrder.approvalStatus || 'pending_approval', 'tr')}
                        </span>
                      </p>
                    </div>
                    <input
                      type="text"
                      value={approvalNoteDraft}
                      onChange={(e) => setApprovalNoteDraft(e.target.value)}
                      placeholder="Müşteri için onay veya revizyon notu (opsiyonel)..."
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#D4DCC1] text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminFetch(`/api/admin/orders/${selectedOrder.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({
                              approvalStatus: 'approved' as ApprovalStatus,
                              approvalNote: approvalNoteDraft,
                              productionStatus: 'design_ready' as OrderProductionStatus,
                              orderStatus: 'processing' as OrderStatus,
                            }),
                          });
                          showNotice('Özel tasarım onaylandı ve üretime alındı.');
                        }}
                        className="px-4 py-2 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818]"
                      >
                        Tasarımı Onayla & Üretime Al
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminFetch(`/api/admin/orders/${selectedOrder.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({
                              approvalStatus: 'changes_requested' as ApprovalStatus,
                              approvalNote: approvalNoteDraft,
                              orderStatus: 'on_hold' as OrderStatus,
                            }),
                          });
                          showNotice('Revizyon talebi kaydedildi.');
                        }}
                        className="px-4 py-2 rounded-full border border-[#587223] text-[#263214] bg-white text-xs font-medium hover:bg-[#FAFBF6]"
                      >
                        Değişiklik / Revizyon İste
                      </button>
                    </div>
                  </div>
                )}

                {/* Atelier Production, Payment & Tracking Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="ord-prod-status" className="block text-[11px] text-[#5E684B] mb-1">
                      Atölye Üretim Aşaması
                    </label>
                    <select
                      id="ord-prod-status"
                      value={selectedOrder.productionStatus}
                      onChange={async (e) => {
                        await adminFetch(`/api/admin/orders/${selectedOrder.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({
                            productionStatus: e.target.value as OrderProductionStatus,
                          }),
                        });
                        showNotice('Üretim durumu güncellendi.');
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[#D4DCC1] text-xs bg-white"
                    >
                      {PRODUCTION_STATUS_ORDER.map((st) => (
                        <option key={st} value={st}>
                          {PRODUCTION_STATUS_LABELS[st].step}. {PRODUCTION_STATUS_LABELS[st].en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="ord-pay-status" className="block text-[11px] text-[#5E684B] mb-1">
                      Ödeme Durumu (
                      {selectedOrder.paymentMethod === 'wave'
                        ? 'Wave'
                        : selectedOrder.paymentMethod === 'cash_on_delivery'
                          ? 'Kapıda Ödeme'
                          : 'Havale/EFT'}
                      )
                    </label>
                    <select
                      id="ord-pay-status"
                      value={selectedOrder.paymentStatus}
                      onChange={async (e) => {
                        await adminFetch(`/api/admin/orders/${selectedOrder.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ paymentStatus: e.target.value }),
                        });
                        showNotice('Ödeme durumu güncellendi.');
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[#D4DCC1] text-xs bg-white"
                    >
                      <option value="awaiting_wave_integration">Wave Ödeme Bekleniyor</option>
                      <option value="awaiting_transfer">Havale/EFT Bekleniyor</option>
                      <option value="cash_on_delivery">Kapıda Ödeme (Teslimatta Tahsilat)</option>
                      <option value="paid">Ödeme Onaylandı</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="ord-track-num" className="block text-[11px] text-[#5E684B] mb-1">
                      Kargo Takip No
                    </label>
                    <input
                      id="ord-track-num"
                      type="text"
                      defaultValue={selectedOrder.trackingNumber || ''}
                      placeholder="Kargo takip no..."
                      onBlur={async (e) => {
                        await adminFetch(`/api/admin/orders/${selectedOrder.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ trackingNumber: e.target.value }),
                        });
                        showNotice('Kargo takip numarası kaydedildi.');
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[#D4DCC1] text-xs font-mono"
                    />
                  </div>
                </div>

                {/* Items & Production File Downloads */}
                <div className="space-y-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#587223] font-sans">
                    Sipariş Kalemleri & Üretim Dosyaları
                  </h3>
                  {selectedOrder.items.map((item) => {
                    const cd = item.customDesign;
                    return (
                      <div key={item.id} className="p-4 bg-[#FAFBF6] border border-[#DDE3CE] space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <div>
                            <p className="font-semibold text-[#263214]">{item.name}</p>
                            <p className="text-[#5E684B]">
                              {cd?.garmentType ? `${localizeGarmentType(cd.garmentType, 'tr')} · ` : ''}
                              {cd?.craftMethod ? `${localizeCraftMethod(cd.craftMethod, 'tr')} · ` : ''}
                              {item.color
                                ? `${localizeColorLabel(item.color, 'tr', cd?.customColorHex)} · `
                                : ''}
                              Beden: {item.size || 'Standart'} · Adet: {item.quantity}
                            </p>
                          </div>
                          <span className="font-semibold tabular-nums">
                            {money(item.unitPrice * item.quantity)}
                          </span>
                        </div>

                        {cd && (
                          <div className="pt-3 border-t border-[#DDE3CE] space-y-3">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                              {cd.frontElements.length > 0 && (
                                <div>
                                  <p className="text-[10px] text-[#5E684B] mb-1">
                                    Ön ({cd.frontElements.length})
                                  </p>
                                  <TShirtLiveMockup
                                    garmentType={cd.garmentType}
                                    color={cd.color}
                                    customColorHex={cd.customColorHex}
                                    side="front"
                                    elements={cd.frontElements}
                                  />
                                </div>
                              )}
                              {cd.backElements.length > 0 && (
                                <div>
                                  <p className="text-[10px] text-[#5E684B] mb-1">
                                    Arka ({cd.backElements.length})
                                  </p>
                                  <TShirtLiveMockup
                                    garmentType={cd.garmentType}
                                    color={cd.color}
                                    customColorHex={cd.customColorHex}
                                    side="back"
                                    elements={cd.backElements}
                                  />
                                </div>
                              )}
                              {(cd.leftArmElements?.length || 0) > 0 && (
                                <div>
                                  <p className="text-[10px] text-[#5E684B] mb-1">
                                    Sol Kol ({cd.leftArmElements?.length})
                                  </p>
                                  <TShirtLiveMockup
                                    garmentType={cd.garmentType}
                                    color={cd.color}
                                    customColorHex={cd.customColorHex}
                                    side="left-arm"
                                    elements={cd.leftArmElements || []}
                                  />
                                </div>
                              )}
                              {(cd.rightArmElements?.length || 0) > 0 && (
                                <div>
                                  <p className="text-[10px] text-[#5E684B] mb-1">
                                    Sağ Kol ({cd.rightArmElements?.length})
                                  </p>
                                  <TShirtLiveMockup
                                    garmentType={cd.garmentType}
                                    color={cd.color}
                                    customColorHex={cd.customColorHex}
                                    side="right-arm"
                                    elements={cd.rightArmElements || []}
                                  />
                                </div>
                              )}
                            </div>

                            <div className="text-[11px] text-[#4A5438] font-mono">
                              Ölçü: {cd.printAreaCm.width}×{cd.printAreaCm.height} cm · Hedef: {cd.targetDpi} DPI
                              {cd.customColorHex ? ` · Özel Renk: ${cd.customColorHex}` : ''}
                            </div>

                            <div className="flex flex-wrap gap-2">
                              {(
                                [
                                  {
                                    side: 'front' as TShirtSide,
                                    label: 'Ön PNG',
                                    elements: cd.frontElements,
                                    url: cd.frontProductionUrl,
                                  },
                                  {
                                    side: 'back' as TShirtSide,
                                    label: 'Arka PNG',
                                    elements: cd.backElements,
                                    url: cd.backProductionUrl,
                                  },
                                  {
                                    side: 'left-arm' as TShirtSide,
                                    label: 'Sol Kol PNG',
                                    elements: cd.leftArmElements || [],
                                    url: cd.leftArmProductionUrl,
                                  },
                                  {
                                    side: 'right-arm' as TShirtSide,
                                    label: 'Sağ Kol PNG',
                                    elements: cd.rightArmElements || [],
                                    url: cd.rightArmProductionUrl,
                                  },
                                ] as const
                              )
                                .filter((s) => s.elements.length > 0)
                                .map((s) => (
                                  <button
                                    key={s.side}
                                    type="button"
                                    onClick={() =>
                                      s.url
                                        ? handleDownloadServerProductionFile(
                                            s.url,
                                            `${selectedOrder.orderCode}-${s.side}.png`
                                          )
                                        : handleRegenerateProductionPng(
                                            selectedOrder.orderCode,
                                            s.side,
                                            cd
                                          )
                                    }
                                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818]"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>{s.label} (300 DPI)</span>
                                  </button>
                                ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-8 bg-white border border-[#DDE3CE] text-xs text-[#5E684B]">
                İncelemek için soldan bir sipariş seçin.
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODULE 3: PRODUCTS */}
      {tab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await adminFetch('/api/admin/products', {
                method: 'POST',
                body: JSON.stringify(newProduct),
              });
              setNewProduct({
                name: '',
                category: 'baby',
                subcategory: 'Miniba Uyku Setleri',
                price: 990,
                stock: 15,
                description: '',
              });
              showNotice('Yeni ürün eklendi.');
            }}
            className="lg:col-span-4 p-5 bg-white border border-[#E6DFD5] space-y-3 h-fit"
          >
            <h2 className="font-editorial text-2xl text-[#181614]">Yeni Ürün Ekle</h2>
            <input
              type="text"
              required
              placeholder="Ürün Adı"
              value={newProduct.name}
              onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
              className="w-full px-3 py-2 border border-[#D8CFC2] text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newProduct.category}
                onChange={(e) =>
                  setNewProduct({
                    ...newProduct,
                    category: e.target.value as 'baby' | 'ready-tshirt',
                  })
                }
                className="px-3 py-2 border border-[#D8CFC2] text-xs bg-white"
              >
                <option value="baby">Miniba Bebek</option>
                <option value="ready-tshirt">Hazır Tişört</option>
              </select>
              <input
                type="text"
                placeholder="Alt Kategori"
                value={newProduct.subcategory}
                onChange={(e) => setNewProduct({ ...newProduct, subcategory: e.target.value })}
                className="px-3 py-2 border border-[#D8CFC2] text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                placeholder="Fiyat (TL)"
                value={newProduct.price}
                onChange={(e) => setNewProduct({ ...newProduct, price: Number(e.target.value) })}
                className="px-3 py-2 border border-[#D8CFC2] text-xs"
              />
              <input
                type="number"
                required
                placeholder="Stok"
                value={newProduct.stock}
                onChange={(e) => setNewProduct({ ...newProduct, stock: Number(e.target.value) })}
                className="px-3 py-2 border border-[#D8CFC2] text-xs"
              />
            </div>
            <textarea
              rows={3}
              placeholder="Ürün açıklaması"
              value={newProduct.description}
              onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
              className="w-full px-3 py-2 border border-[#D8CFC2] text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 bg-[#181614] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ürünü Kaydet</span>
            </button>
          </form>

          <div className="lg:col-span-8 space-y-2">
            {data.products.map((prod) => (
              <div
                key={prod.id}
                className="p-4 bg-white border border-[#E6DFD5] flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 bg-[#F3EFE9] overflow-hidden shrink-0">
                    <SafeImage src={prod.images[0]} alt={prod.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#181614] truncate">{prod.name}</p>
                    <p className="text-[11px] text-[#766B60]">{prod.subcategory}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <input
                    type="number"
                    aria-label={`${prod.name} fiyatı`}
                    defaultValue={prod.price}
                    onBlur={async (e) => {
                      await adminFetch(`/api/admin/products/${prod.id}`, {
                        method: 'PUT',
                        body: JSON.stringify({
                          price: Number(e.target.value),
                          isPricePlaceholder: false,
                        }),
                      });
                      showNotice('Fiyat güncellendi.');
                    }}
                    className="w-24 px-2 py-1.5 border border-[#D8CFC2] font-mono tabular-nums"
                  />
                  <input
                    type="number"
                    aria-label={`${prod.name} stoku`}
                    defaultValue={prod.stock}
                    onBlur={async (e) => {
                      await adminFetch(`/api/admin/products/${prod.id}`, {
                        method: 'PUT',
                        body: JSON.stringify({ stock: Number(e.target.value) }),
                      });
                      showNotice('Stok güncellendi.');
                    }}
                    className="w-16 px-2 py-1.5 border border-[#D8CFC2] font-mono tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await adminFetch(`/api/admin/products/${prod.id}`, { method: 'DELETE' });
                      showNotice('Ürün silindi.');
                    }}
                    aria-label={`${prod.name} sil`}
                    className="p-2 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODULE 4: PRICING, PRINT DIMENSIONS & DISCOUNTS */}
      {tab === 'pricing' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await adminFetch('/api/admin/pricing', {
                method: 'PUT',
                body: JSON.stringify({ ...pricingDraft, isPlaceholderPricing: false }),
              });
              showNotice('Tişört fiyatlandırması ve baskı ayarları kaydedildi.');
            }}
            className="lg:col-span-7 p-6 bg-white border border-[#E6DFD5] space-y-5"
          >
            <h2 className="font-editorial text-2xl text-[#263214]">
              Ürün, İşçilik, Baskı & Döviz Ayarları
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block text-[#4A5438] mb-1">Beyaz Tişört Baz (TL)</label>
                <input
                  type="number"
                  value={pricingDraft.whiteBasePrice}
                  onChange={(e) =>
                    setPricingDraft({ ...pricingDraft, whiteBasePrice: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#D4DCC1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#4A5438] mb-1">Renkli / Siyah Baz (TL)</label>
                <input
                  type="number"
                  value={pricingDraft.blackBasePrice}
                  onChange={(e) =>
                    setPricingDraft({ ...pricingDraft, blackBasePrice: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#D4DCC1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#4A5438] mb-1">Sweatshirt Farkı (TL)</label>
                <input
                  type="number"
                  value={pricingDraft.garmentSurcharges?.sweatshirt || 0}
                  onChange={(e) =>
                    setPricingDraft({
                      ...pricingDraft,
                      garmentSurcharges: {
                        tshirt: 0,
                        hoodie: pricingDraft.garmentSurcharges?.hoodie || 0,
                        sweatshirt: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-[#D4DCC1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#4A5438] mb-1">Hoodie Farkı (TL)</label>
                <input
                  type="number"
                  value={pricingDraft.garmentSurcharges?.hoodie || 0}
                  onChange={(e) =>
                    setPricingDraft({
                      ...pricingDraft,
                      garmentSurcharges: {
                        tshirt: 0,
                        sweatshirt: pricingDraft.garmentSurcharges?.sweatshirt || 0,
                        hoodie: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-[#D4DCC1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#4A5438] mb-1">Baskı (Pressing) Ücreti (TL)</label>
                <input
                  type="number"
                  value={pricingDraft.pressingFee ?? 0}
                  onChange={(e) =>
                    setPricingDraft({ ...pricingDraft, pressingFee: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#D4DCC1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#4A5438] mb-1">Dikiş / Nakış (Sewing) Ücreti (TL)</label>
                <input
                  type="number"
                  value={pricingDraft.sewingFee ?? 0}
                  onChange={(e) =>
                    setPricingDraft({ ...pricingDraft, sewingFee: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#D4DCC1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#4A5438] mb-1">Ön Baskı Ücreti (TL)</label>
                <input
                  type="number"
                  value={pricingDraft.frontPrintFee}
                  onChange={(e) =>
                    setPricingDraft({ ...pricingDraft, frontPrintFee: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#D4DCC1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#4A5438] mb-1">Arka Baskı Ücreti (TL)</label>
                <input
                  type="number"
                  value={pricingDraft.backPrintFee}
                  onChange={(e) =>
                    setPricingDraft({ ...pricingDraft, backPrintFee: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#D4DCC1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#4A5438] mb-1">Kol Baskı Ücreti (Her Kol · TL)</label>
                <input
                  type="number"
                  value={pricingDraft.armPrintFee ?? 0}
                  onChange={(e) =>
                    setPricingDraft({ ...pricingDraft, armPrintFee: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#D4DCC1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#4A5438] mb-1">Özel Renk Farkı (TL)</label>
                <input
                  type="number"
                  value={pricingDraft.customColorFee ?? 0}
                  onChange={(e) =>
                    setPricingDraft({ ...pricingDraft, customColorFee: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#D4DCC1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#4A5438] mb-1">1 USD = ? TL</label>
                <input
                  type="number"
                  step="0.1"
                  value={pricingDraft.exchangeRates?.USD ?? 35}
                  onChange={(e) =>
                    setPricingDraft({
                      ...pricingDraft,
                      exchangeRates: {
                        TRY: 1,
                        EUR: pricingDraft.exchangeRates?.EUR ?? 38,
                        USD: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-[#D4DCC1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#4A5438] mb-1">1 EUR = ? TL</label>
                <input
                  type="number"
                  step="0.1"
                  value={pricingDraft.exchangeRates?.EUR ?? 38}
                  onChange={(e) =>
                    setPricingDraft({
                      ...pricingDraft,
                      exchangeRates: {
                        TRY: 1,
                        USD: pricingDraft.exchangeRates?.USD ?? 35,
                        EUR: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-[#D4DCC1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#4A5438] mb-1">Kargo Ücreti (TL)</label>
                <input
                  type="number"
                  value={pricingDraft.shippingFee}
                  onChange={(e) =>
                    setPricingDraft({ ...pricingDraft, shippingFee: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#D4DCC1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#4A5438] mb-1">Ücretsiz Kargo Limiti (TL)</label>
                <input
                  type="number"
                  value={pricingDraft.freeShippingThreshold}
                  onChange={(e) =>
                    setPricingDraft({
                      ...pricingDraft,
                      freeShippingThreshold: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-[#D4DCC1] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#4A5438] mb-1">Hedef Üretim DPI</label>
                <input
                  type="number"
                  value={pricingDraft.targetDpi}
                  onChange={(e) =>
                    setPricingDraft({ ...pricingDraft, targetDpi: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#D4DCC1] font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-3 bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818]"
            >
              Fiyat, İşçilik & Döviz Ayarlarını Kaydet
            </button>
          </form>

          <div className="lg:col-span-5 p-6 bg-white border border-[#E6DFD5] space-y-4">
            <h2 className="font-editorial text-2xl text-[#181614]">İndirim Kodları</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await adminFetch('/api/admin/discounts', {
                  method: 'POST',
                  body: JSON.stringify(newDiscount),
                });
                setNewDiscount({ code: '', type: 'percent', value: 10, minOrderAmount: 500, description: '' });
                showNotice('İndirim kodu eklendi.');
              }}
              className="space-y-2.5 pb-4 border-b border-[#EFEAE2]"
            >
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="KOD (örn: YAZ20)"
                  value={newDiscount.code}
                  onChange={(e) => setNewDiscount({ ...newDiscount, code: e.target.value })}
                  className="px-3 py-2 border border-[#D8CFC2] text-xs uppercase font-mono"
                />
                <select
                  value={newDiscount.type}
                  onChange={(e) =>
                    setNewDiscount({
                      ...newDiscount,
                      type: e.target.value as 'percent' | 'fixed',
                    })
                  }
                  className="px-3 py-2 border border-[#D8CFC2] text-xs bg-white"
                >
                  <option value="percent">Yüzde (%)</option>
                  <option value="fixed">Sabit (TL)</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  placeholder="Değer"
                  value={newDiscount.value}
                  onChange={(e) => setNewDiscount({ ...newDiscount, value: Number(e.target.value) })}
                  className="px-3 py-2 border border-[#D8CFC2] text-xs"
                />
                <input
                  type="number"
                  placeholder="Min. Sepet (TL)"
                  value={newDiscount.minOrderAmount}
                  onChange={(e) =>
                    setNewDiscount({ ...newDiscount, minOrderAmount: Number(e.target.value) })
                  }
                  className="px-3 py-2 border border-[#D8CFC2] text-xs"
                />
              </div>
              <button type="submit" className="w-full py-2 bg-[#181614] text-white text-xs font-medium">
                Kod Ekle
              </button>
            </form>

            <div className="space-y-2 text-xs">
              {data.discounts.map((d) => (
                <div key={d.code} className="flex items-center justify-between p-3 bg-[#FAF8F5] border border-[#E6DFD5]">
                  <div>
                    <p className="font-mono font-semibold text-[#181614]">{d.code}</p>
                    <p className="text-[11px] text-[#766B60]">
                      {d.type === 'percent' ? `%${d.value}` : `${d.value} TL`} · Min. {d.minOrderAmount} TL
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminFetch(`/api/admin/discounts/${d.code}`, { method: 'DELETE' });
                      showNotice('Kod silindi.');
                    }}
                    className="p-1.5 text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODULE 5: DESIGN LIBRARY */}
      {tab === 'library' && (
        <div className="space-y-6">
          {/* Atelier Personalized Picture Library */}
          <div className="p-6 bg-white border border-[#DDE3CE] space-y-4">
            <h2 className="font-editorial text-2xl text-[#263214]">
              Atölye Görsel Kütüphanesi ({(data.libraryPictures || []).length})
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await adminFetch('/api/admin/library-pictures', {
                  method: 'POST',
                  body: JSON.stringify(newLibraryPic),
                });
                setNewLibraryPic({ name: '', category: 'Botanical', imageUrl: '' });
                showNotice('Yeni atölye görseli kütüphaneye eklendi.');
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2 pb-4 border-b border-[#EAEEE0]"
            >
              <input
                type="text"
                required
                placeholder="Görsel adı"
                value={newLibraryPic.name}
                onChange={(e) => setNewLibraryPic({ ...newLibraryPic, name: e.target.value })}
                className="px-3 py-2 border border-[#D4DCC1] text-xs"
              />
              <input
                type="text"
                required
                placeholder="Kategori (Botanical, Art...)"
                value={newLibraryPic.category}
                onChange={(e) => setNewLibraryPic({ ...newLibraryPic, category: e.target.value })}
                className="px-3 py-2 border border-[#D4DCC1] text-xs"
              />
              <input
                type="text"
                required
                placeholder="Görsel URL veya data:image/..."
                value={newLibraryPic.imageUrl}
                onChange={(e) => setNewLibraryPic({ ...newLibraryPic, imageUrl: e.target.value })}
                className="px-3 py-2 border border-[#D4DCC1] text-xs font-mono"
              />
              <button
                type="submit"
                className="py-2 bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818]"
              >
                Kütüphaneye Ekle
              </button>
            </form>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(data.libraryPictures || []).map((pic) => (
                <div
                  key={pic.id}
                  className="p-3 border border-[#DDE3CE] bg-[#FAFBF6] flex flex-col justify-between gap-2 text-xs"
                >
                  <div className="aspect-square bg-white border border-[#EAEEE0] p-2 flex items-center justify-center overflow-hidden">
                    <img
                      src={pic.imageUrl}
                      alt={pic.name}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <div className="min-w-0">
                      <p className="font-medium text-[#263214] truncate">{pic.name}</p>
                      <p className="text-[10px] text-[#5E684B]">{pic.category}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminFetch(`/api/admin/library-pictures/${pic.id}`, {
                          method: 'DELETE',
                        });
                        showNotice('Görsel kütüphaneden kaldırıldı.');
                      }}
                      className="p-1.5 text-red-700 hover:bg-red-50"
                      aria-label={`${pic.name} sil`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 bg-white border border-[#DDE3CE] space-y-4">
              <h2 className="font-editorial text-2xl text-[#263214]">
                Vektör Çizim Kütüphanesi ({data.artworks.length})
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await adminFetch('/api/admin/artworks', {
                    method: 'POST',
                    body: JSON.stringify(newArtwork),
                  });
                  setNewArtwork({ name: '', category: 'Minimalist', svgPath: 'M50 15 L85 85 L15 85 Z' });
                  showNotice('Yeni çizim kütüphaneye eklendi.');
                }}
                className="grid grid-cols-1 sm:grid-cols-3 gap-2 pb-4 border-b border-[#EAEEE0]"
              >
                <input
                  type="text"
                  required
                  placeholder="Çizim adı"
                  value={newArtwork.name}
                  onChange={(e) => setNewArtwork({ ...newArtwork, name: e.target.value })}
                  className="px-3 py-2 border border-[#D4DCC1] text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Kategori"
                  value={newArtwork.category}
                  onChange={(e) => setNewArtwork({ ...newArtwork, category: e.target.value })}
                  className="px-3 py-2 border border-[#D4DCC1] text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="SVG Path d=..."
                  value={newArtwork.svgPath}
                  onChange={(e) => setNewArtwork({ ...newArtwork, svgPath: e.target.value })}
                  className="px-3 py-2 border border-[#D4DCC1] text-xs font-mono"
                />
                <button type="submit" className="sm:col-span-3 py-2 bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818]">
                  Yeni Vektör Çizim Ekle
                </button>
              </form>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {data.artworks.map((art) => (
                  <div key={art.id} className="p-3 border border-[#DDE3CE] flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-[#263214] truncate">{art.name}</p>
                      <p className="text-[10px] text-[#5E684B]">{art.category}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminFetch(`/api/admin/artworks/${art.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ enabled: !art.enabled }),
                        });
                      }}
                      className={`px-2 py-1 text-[10px] border ${
                        art.enabled ? 'bg-[#587223] text-[#FAFBF6] border-[#587223]' : 'text-[#5E684B] border-[#D4DCC1]'
                      }`}
                    >
                      {art.enabled ? 'Aktif' : 'Pasif'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 p-6 bg-white border border-[#DDE3CE] space-y-3">
              <h2 className="font-editorial text-2xl text-[#263214]">Yazı Tipleri ({data.fonts.length})</h2>
              <div className="space-y-2">
                {data.fonts.map((f) => (
                  <div key={f.id} className="p-3 border border-[#DDE3CE] flex items-center justify-between text-xs">
                    <div>
                      <p className="font-medium text-[#263214]" style={{ fontFamily: f.family }}>
                        {f.name}
                      </p>
                      <p className="text-[10px] text-[#5E684B]">{f.styleLabel}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminFetch(`/api/admin/fonts/${f.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ enabled: !f.enabled }),
                        });
                      }}
                      className={`px-2.5 py-1 text-[10px] border ${
                        f.enabled ? 'bg-[#587223] text-[#FAFBF6] border-[#587223]' : 'text-[#5E684B] border-[#D4DCC1]'
                      }`}
                    >
                      {f.enabled ? 'Aktif' : 'Pasif'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODULE 6: CUSTOMERS & REVIEWS MODERATION */}
      {tab === 'customers' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 bg-white border border-[#E6DFD5] space-y-3">
            <h2 className="font-editorial text-2xl text-[#181614]">
              Kayıtlı Müşteriler ({data.customers.length})
            </h2>
            {data.customers.length === 0 ? (
              <p className="text-xs text-[#766B60]">Henüz kayıtlı üye bulunmuyor.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {data.customers.map((c) => (
                  <div key={c.id} className="p-3 bg-[#FAF8F5] border border-[#E6DFD5] flex justify-between">
                    <div>
                      <p className="font-semibold text-[#181614]">{c.name}</p>
                      <p className="text-[#5C544C]">{c.email} · {c.phone}</p>
                    </div>
                    <span className="font-mono">{c.orderCount} sipariş</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-6 bg-white border border-[#E6DFD5] space-y-3">
            <h2 className="font-editorial text-2xl text-[#181614]">
              Müşteri Değerlendirmeleri ({data.reviews.length})
            </h2>
            {data.reviews.length === 0 ? (
              <p className="text-xs text-[#766B60]">Henüz değerlendirme gönderilmedi.</p>
            ) : (
              <div className="space-y-3 text-xs">
                {data.reviews.map((rev) => (
                  <div key={rev.id} className="p-3 bg-[#FAF8F5] border border-[#E6DFD5] space-y-2">
                    <div className="flex justify-between">
                      <span className="font-semibold text-[#181614]">{rev.authorName} ({rev.rating}/5)</span>
                      <span className="text-[11px] text-[#766B60]">{rev.status}</span>
                    </div>
                    <p className="text-[#4F4840]">{rev.comment}</p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminFetch(`/api/admin/reviews/${rev.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: 'approved' }),
                          });
                          showNotice('Yorum onaylandı ve sitede yayınlandı.');
                        }}
                        className="px-2.5 py-1 bg-[#181614] text-white text-[11px] inline-flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" /> Yayınla
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminFetch(`/api/admin/reviews/${rev.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: 'rejected' }),
                          });
                          showNotice('Yorum reddedildi.');
                        }}
                        className="px-2.5 py-1 border border-[#D8CFC2] text-[11px]"
                      >
                        Gizle
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODULE 7: WEBSITE CONTENT & LEGAL */}
      {tab === 'content' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await adminFetch('/api/admin/content', {
              method: 'PUT',
              body: JSON.stringify({ siteContent: contentDraft }),
            });
            showNotice('Site içeriği güncellendi.');
          }}
          className="p-6 bg-white border border-[#E6DFD5] space-y-4 max-w-3xl text-xs"
        >
          <h2 className="font-editorial text-2xl text-[#181614]">Ana Sayfa & İletişim İçerikleri</h2>
          <div>
            <label className="block text-[#5C544C] mb-1">Hero Ana Başlık</label>
            <input
              type="text"
              value={contentDraft.heroHeadline}
              onChange={(e) => setContentDraft({ ...contentDraft, heroHeadline: e.target.value })}
              className="w-full px-3 py-2 border border-[#D8CFC2]"
            />
          </div>
          <div>
            <label className="block text-[#5C544C] mb-1">Hero Alt Metin</label>
            <input
              type="text"
              value={contentDraft.heroSubheadline}
              onChange={(e) =>
                setContentDraft({ ...contentDraft, heroSubheadline: e.target.value })
              }
              className="w-full px-3 py-2 border border-[#D8CFC2]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#5C544C] mb-1">WhatsApp Telefon (905...)</label>
              <input
                type="text"
                value={contentDraft.whatsappPhone}
                onChange={(e) =>
                  setContentDraft({ ...contentDraft, whatsappPhone: e.target.value })
                }
                className="w-full px-3 py-2 border border-[#D8CFC2] font-mono"
              />
            </div>
            <div>
              <label className="block text-[#5C544C] mb-1">Instagram Hesabı</label>
              <input
                type="text"
                value={contentDraft.instagramHandle}
                onChange={(e) =>
                  setContentDraft({ ...contentDraft, instagramHandle: e.target.value })
                }
                className="w-full px-3 py-2 border border-[#D8CFC2]"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#5C544C] mb-1">
                Yönetici Bildirim E-postası (Yeni Siparişler & Uyarılar)
              </label>
              <input
                type="email"
                value={contentDraft.adminNotificationEmail || configuredAdminEmail}
                onChange={(e) =>
                  setContentDraft({
                    ...contentDraft,
                    adminNotificationEmail: e.target.value,
                    contactEmail: e.target.value,
                  })
                }
                className="w-full px-3 py-2 border border-[#D8CFC2] font-mono"
              />
            </div>
            <div>
              <label className="block text-[#5C544C] mb-1">Havale / EFT IBAN</label>
              <input
                type="text"
                value={contentDraft.bankTransferIban}
                onChange={(e) =>
                  setContentDraft({ ...contentDraft, bankTransferIban: e.target.value })
                }
                className="w-full px-3 py-2 border border-[#D8CFC2] font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-[#5C544C] mb-1">Hakkımızda Hikayesi</label>
            <textarea
              rows={4}
              value={contentDraft.aboutStory}
              onChange={(e) => setContentDraft({ ...contentDraft, aboutStory: e.target.value })}
              className="w-full px-3 py-2 border border-[#D8CFC2]"
            />
          </div>
          <button type="submit" className="px-6 py-3 rounded-full bg-[#263214] text-white font-medium">
            Site İçeriğini Kaydet
          </button>
        </form>
      )}

      {/* MODULE 8: EMAIL NOTIFICATIONS & GMAIL CENTER */}
      {tab === 'notifications' && (
        <div data-testid="admin-notifications-panel" className="space-y-6">
          <div className="p-6 rounded-[26px] bg-white border border-[#DDE3CE] flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs uppercase tracking-[0.14em] text-[#587223] font-semibold">
                Connected Admin Email & Store Notifications
              </p>
              <h2 className="font-editorial text-2xl text-[#263214]">
                {data.adminEmail || configuredAdminEmail}
              </h2>
              <p className="text-xs text-[#5E684B] max-w-2xl">
                All store notifications (new orders, contact messages, and customer reviews) are
                routed to <strong>{data.adminEmail || configuredAdminEmail}</strong>, while customers
                receive order confirmation and status update emails automatically.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {hasGmailToken ? (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Gmail Connected ({gmailConnectedEmail || data.adminEmail})</span>
                </span>
              ) : (
                <GoogleSignInButton
                  onClick={handleConnectGmailInsideAdmin}
                  disabled={googleAuthLoading}
                  label={`Connect Gmail (${data.adminEmail || configuredAdminEmail})`}
                />
              )}

              <button
                type="button"
                disabled={sendingGmail}
                onClick={() =>
                  setConfirmDialog({
                    kind: 'send_test_email',
                    adminEmail: data.adminEmail || configuredAdminEmail,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#263214] text-[#FAFBF6] text-xs font-medium hover:bg-[#3A4A1F]"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Test Email to Admin</span>
              </button>
            </div>
          </div>

          <div className="p-6 rounded-[26px] bg-white border border-[#DDE3CE] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'all', label: `All Emails (${(data.emailNotifications || []).length})` },
                    { id: 'queued_for_gmail', label: `Ready to Send (${queuedEmailCount})` },
                    {
                      id: 'sent',
                      label: `Sent (${(data.emailNotifications || []).filter((n) => n.status === 'sent').length})`,
                    },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setNotifFilter(f.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium border ${
                      notifFilter === f.id
                        ? 'bg-[#587223] text-[#FAFBF6] border-[#587223]'
                        : 'bg-white text-[#4A5438] border-[#DDE3CE]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {queuedEmailCount > 0 && (
                <button
                  type="button"
                  disabled={sendingGmail}
                  onClick={() => {
                    const queued = (data.emailNotifications || []).filter(
                      (n) => n.status !== 'sent'
                    );
                    setConfirmDialog({
                      kind: 'dispatch_notifications',
                      notifications: queued,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-semibold hover:bg-[#435818]"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send All Queued via Gmail ({queuedEmailCount})</span>
                </button>
              )}
            </div>

            {displayedNotifications.length === 0 ? (
              <p className="text-xs text-[#5E684B] py-6">
                No email notifications match this filter yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {displayedNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className="p-4 rounded-[20px] bg-[#FAFBF6] border border-[#DDE3CE] flex flex-wrap items-start justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide border ${
                            notif.recipientRole === 'admin'
                              ? 'bg-[#EEF3E2] text-[#263214] border-[#C9D29F]'
                              : 'bg-sky-50 text-sky-800 border-sky-200'
                          }`}
                        >
                          {notif.recipientRole === 'admin' ? 'Admin Alert' : 'Customer Email'}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                            notif.status === 'sent'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : notif.status === 'failed'
                                ? 'bg-red-50 text-red-800 border-red-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {notif.status === 'sent'
                            ? `Sent (${notif.deliveryChannel === 'gmail_api' ? 'Gmail' : 'SMTP'})`
                            : notif.status === 'failed'
                              ? 'Delivery Failed'
                              : 'Queued for Gmail'}
                        </span>
                        {notif.orderCode && (
                          <span className="font-mono text-[11px] font-semibold text-[#587223]">
                            {notif.orderCode}
                          </span>
                        )}
                      </div>
                      <p className="font-semibold text-[#263214]">{notif.subject}</p>
                      <p className="text-[11px] text-[#4A5438]">
                        To: <strong>{notif.recipientEmail}</strong> ·{' '}
                        {new Date(notif.sentAt || notif.createdAt).toLocaleString()}
                      </p>
                      {notif.errorMessage && (
                        <p className="text-[11px] text-red-700">{notif.errorMessage}</p>
                      )}
                    </div>

                    {notif.status !== 'sent' && (
                      <button
                        type="button"
                        disabled={sendingGmail}
                        onClick={() =>
                          setConfirmDialog({
                            kind: 'dispatch_notifications',
                            notifications: [notif],
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#587223] text-[#FAFBF6] text-[11px] font-semibold hover:bg-[#435818] shrink-0"
                      >
                        <Send className="w-3 h-3" />
                        <span>Send via Gmail</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* EXPLICIT CONFIRMATION MODAL BEFORE SENDING GMAIL EMAILS */}
      {confirmDialog && (
        <div
          className="fixed inset-0 z-50 bg-[#222B14]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Email Action"
        >
          <div
            data-testid="email-confirm-dialog"
            className="w-full max-w-lg rounded-[28px] bg-white border border-[#DDE3CE] shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#587223] font-semibold">
                  Confirm Email Delivery
                </p>
                <h3 className="font-editorial text-2xl text-[#263214] mt-0.5">
                  {confirmDialog.kind === 'order_status'
                    ? `Update Order ${confirmDialog.order.orderCode} & Email Customer?`
                    : confirmDialog.kind === 'send_test_email'
                      ? 'Send Test Notification Email?'
                      : `Send ${confirmDialog.notifications.length} Email(s) via Gmail?`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                aria-label="Close dialog"
                className="w-8 h-8 rounded-full bg-[#F4F6EE] flex items-center justify-center text-[#5E684B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {confirmDialog.kind === 'order_status' && (
              <div className="p-4 rounded-[18px] bg-[#FAFBF6] border border-[#DDE3CE] text-xs space-y-2 text-[#263214]">
                <p>
                  <strong>Status Change:</strong>{' '}
                  {localizeOrderStatus(confirmDialog.order.orderStatus, 'en')} →{' '}
                  <span className="text-[#587223] font-semibold">
                    {localizeOrderStatus(confirmDialog.nextStatus, 'en')}
                  </span>
                </p>
                <p>
                  <strong>Recipient:</strong> {confirmDialog.order.customerEmail}
                </p>
                <p>
                  <strong>Subject:</strong> Miniba Atelier — Order {confirmDialog.order.orderCode}{' '}
                  Status: {localizeOrderStatus(confirmDialog.nextStatus, 'en')}
                </p>
                {confirmDialog.note && (
                  <p>
                    <strong>Customer Note:</strong> {confirmDialog.note}
                  </p>
                )}
              </div>
            )}

            {confirmDialog.kind === 'dispatch_notifications' && (
              <div className="p-4 rounded-[18px] bg-[#FAFBF6] border border-[#DDE3CE] text-xs space-y-2 max-h-56 overflow-y-auto atelier-scroll">
                <p className="text-[#4A5438]">
                  This will send the following {confirmDialog.notifications.length} email(s) from{' '}
                  <strong>{gmailConnectedEmail || data.adminEmail}</strong>:
                </p>
                {confirmDialog.notifications.map((n) => (
                  <div key={n.id} className="p-2.5 rounded-xl bg-white border border-[#EAEEE0]">
                    <p className="font-semibold text-[#263214]">{n.subject}</p>
                    <p className="text-[11px] text-[#5E684B]">To: {n.recipientEmail}</p>
                  </div>
                ))}
              </div>
            )}

            {confirmDialog.kind === 'send_test_email' && (
              <div className="p-4 rounded-[18px] bg-[#FAFBF6] border border-[#DDE3CE] text-xs space-y-1 text-[#263214]">
                <p>
                  <strong>Recipient:</strong> {confirmDialog.adminEmail}
                </p>
                <p>
                  <strong>Subject:</strong> [Miniba Atelier] Admin Notification Test
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 rounded-full border border-[#D4DCC1] text-xs font-medium text-[#4A5438] hover:border-[#587223]"
              >
                Cancel
              </button>
              {confirmDialog.kind === 'order_status' && (
                <button
                  type="button"
                  onClick={() => executeConfirmedDialogAction(false)}
                  className="px-4 py-2 rounded-full border border-[#587223] text-xs font-medium text-[#263214] hover:bg-[#F2F4EB]"
                >
                  Update Status Only
                </button>
              )}
              <button
                type="button"
                data-testid="email-confirm-submit"
                onClick={() => executeConfirmedDialogAction(true)}
                className="px-5 py-2 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-semibold hover:bg-[#435818]"
              >
                {confirmDialog.kind === 'order_status'
                  ? 'Confirm & Update + Send Email'
                  : 'Confirm & Send Email'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
