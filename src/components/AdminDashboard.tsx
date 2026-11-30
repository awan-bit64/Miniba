import { useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  Download,
  FileText,
  Lock,
  LogOut,
  Package,
  Palette,
  Plus,
  Settings,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  ApprovalStatus,
  ArtworkItem,
  Currency,
  CustomerReview,
  DesignTemplate,
  DiscountCode,
  FaqItem,
  FontOption,
  IntegrationStatus,
  Language,
  LegalDocument,
  LibraryPictureItem,
  OrderProductionStatus,
  OrderRecord,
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
import { renderProductionTransparentPng } from '../utils/canvasExport';
import { SafeImage } from './SafeImage';
import { TShirtLiveMockup } from './TShirtLiveMockup';

type AdminTab =
  | 'analytics'
  | 'orders'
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
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<AdminTab>('analytics');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderFilter, setOrderFilter] = useState<'all' | 'pending_approval'>('all');
  const [approvalNoteDraft, setApprovalNoteDraft] = useState('');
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
    setTimeout(() => setNotice((curr) => (curr === msg ? null : curr)), 3000);
  }

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((s) => {
        setNeedsSetup(Boolean(s.needsSetup));
        setEnvConfigured(Boolean(s.envConfigured));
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
    }
  }

  useEffect(() => {
    if (adminToken) {
      fetchDashboard(adminToken);
    }
  }, [adminToken]);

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
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="p-8 bg-white border border-[#E6DFD5] space-y-5">
          <div className="flex items-center gap-2.5 text-[#181614]">
            <Lock className="w-5 h-5" />
            <h1 className="font-editorial text-3xl">Atölye Yönetim Paneli</h1>
          </div>

          {!statusChecked ? (
            <p className="text-xs text-[#766B60]">Güvenlik durumu kontrol ediliyor...</p>
          ) : (
            <form onSubmit={handleAdminAuth} className="space-y-4">
              {needsSetup ? (
                <p className="text-xs text-[#4F4840] leading-relaxed bg-[#FAF8F5] border border-[#E6DFD5] p-3">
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
                  className="w-full px-3.5 py-2.5 border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#181614]"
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
                    className="w-full px-3.5 py-2.5 border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#181614]"
                  />
                </div>
              )}

              {authError && <p className="text-xs text-red-700">{authError}</p>}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 bg-[#181614] text-[#FAF8F5] text-xs font-medium hover:bg-[#2E2A26]"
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
    orderFilter === 'pending_approval' ? pendingApprovalOrders : data.orders;
  const selectedOrder =
    displayedOrders.find((o) => o.id === selectedOrderId) || displayedOrders[0] || null;
  const money = (v: number) => formatPrice(v, currency, lang, data.pricing.exchangeRates);

  const navTabs: Array<{ id: AdminTab; label: string; icon: typeof BarChart3 }> = [
    { id: 'analytics', label: 'Analitik', icon: BarChart3 },
    {
      id: 'orders',
      label: `Siparişler (${data.orders.length})${pendingApprovalOrders.length ? ` · ${pendingApprovalOrders.length} Onay` : ''}`,
      icon: Package,
    },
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
        </div>
        <div className="flex items-center gap-3">
          {notice && (
            <span className="text-xs px-3 py-1.5 bg-[#587223] text-[#FAFBF6]">{notice}</span>
          )}
          <button
            type="button"
            onClick={async () => {
              await adminFetch('/api/admin/logout', { method: 'POST' });
              onAdminTokenChange(null);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D4DCC1] text-xs font-medium hover:border-[#587223]"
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

      {/* MODULE 2: ORDERS & PRINT PRODUCTION WORKFLOW */}
      {tab === 'orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOrderFilter('all')}
                className={`flex-1 py-2 text-xs font-medium border ${
                  orderFilter === 'all'
                    ? 'bg-[#587223] text-[#FAFBF6] border-[#587223]'
                    : 'bg-white text-[#4A5438] border-[#DDE3CE]'
                }`}
              >
                Tüm Siparişler ({data.orders.length})
              </button>
              <button
                type="button"
                onClick={() => setOrderFilter('pending_approval')}
                className={`flex-1 py-2 text-xs font-medium border ${
                  orderFilter === 'pending_approval'
                    ? 'bg-[#587223] text-[#FAFBF6] border-[#587223]'
                    : 'bg-white text-[#4A5438] border-[#DDE3CE]'
                }`}
              >
                Onay Bekleyenler ({pendingApprovalOrders.length})
              </button>
            </div>

            <div className="space-y-2 max-h-[650px] overflow-y-auto atelier-scroll">
              {displayedOrders.length === 0 ? (
                <div className="p-8 bg-white border border-[#DDE3CE] text-xs text-[#5E684B]">
                  Bu filtrede sipariş bulunmuyor.
                </div>
              ) : (
                displayedOrders.map((ord) => (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => {
                      setSelectedOrderId(ord.id);
                      setApprovalNoteDraft(ord.approvalNote || '');
                    }}
                    className={`w-full text-left p-4 border transition-colors ${
                      selectedOrder?.id === ord.id
                        ? 'border-[#587223] bg-[#F2F4EB]'
                        : 'border-[#DDE3CE] bg-white hover:border-[#587223]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-xs font-semibold text-[#263214]">
                        {ord.orderCode}
                      </span>
                      <span className="text-xs font-semibold tabular-nums">
                        {money(ord.total)}
                      </span>
                    </div>
                    <p className="text-xs text-[#4A5438]">
                      {ord.customerName} · {ord.city} ·{' '}
                      {ord.paymentMethod === 'wave'
                        ? 'Wave'
                        : ord.paymentMethod === 'cash_on_delivery'
                          ? 'Kapıda Ödeme'
                          : 'Havale/EFT'}
                    </p>
                    <p className="text-[11px] text-[#5E684B] mt-1">
                      {PRODUCTION_STATUS_LABELS[ord.productionStatus]?.tr} · {ord.items.length} kalem
                      {ord.requiresApproval && (
                        <span className="ml-1.5 text-[#587223] font-medium">
                          · {localizeApprovalStatus(ord.approvalStatus || 'pending_approval', 'tr')}
                        </span>
                      )}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            {selectedOrder ? (
              <div className="p-6 bg-white border border-[#DDE3CE] space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#EAEEE0]">
                  <div>
                    <h2 className="font-mono text-lg font-semibold text-[#263214]">
                      {selectedOrder.orderCode}
                    </h2>
                    <p className="text-xs text-[#4A5438]">
                      {selectedOrder.customerName} · {selectedOrder.customerPhone} · {selectedOrder.customerEmail}
                    </p>
                    <p className="text-xs text-[#5E684B] mt-1">
                      {selectedOrder.address}, {selectedOrder.district} / {selectedOrder.city}
                    </p>
                  </div>
                  <span className="text-lg font-semibold tabular-nums text-[#263214]">
                    {money(selectedOrder.total)}
                  </span>
                </div>

                {/* Atelier Approval Workflow Controls */}
                {selectedOrder.requiresApproval && (
                  <div className="p-4 bg-[#F2F4EB] border border-[#C9D29F] space-y-3">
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
                      className="w-full px-3 py-2 bg-white border border-[#D4DCC1] text-xs"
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
                              productionStatus: 'design_preparing' as OrderProductionStatus,
                            }),
                          });
                          showNotice('Özel tasarım onaylandı ve üretime alındı.');
                        }}
                        className="px-3.5 py-2 bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818]"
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
                            }),
                          });
                          showNotice('Revizyon talebi kaydedildi.');
                        }}
                        className="px-3.5 py-2 border border-[#587223] text-[#263214] bg-white text-xs font-medium hover:bg-[#FAFBF6]"
                      >
                        Değişiklik / Revizyon İste
                      </button>
                    </div>
                  </div>
                )}

                {/* Production & Payment Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="ord-prod-status" className="block text-[11px] text-[#5E684B] mb-1">
                      Üretim Aşaması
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
                      className="w-full px-3 py-2 border border-[#D4DCC1] text-xs bg-white"
                    >
                      {PRODUCTION_STATUS_ORDER.map((st) => (
                        <option key={st} value={st}>
                          {PRODUCTION_STATUS_LABELS[st].step}. {PRODUCTION_STATUS_LABELS[st].tr}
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
                      className="w-full px-3 py-2 border border-[#D4DCC1] text-xs bg-white"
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
                      className="w-full px-3 py-2 border border-[#D4DCC1] text-xs font-mono"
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
          <div>
            <label className="block text-[#5C544C] mb-1">Hakkımızda Hikayesi</label>
            <textarea
              rows={4}
              value={contentDraft.aboutStory}
              onChange={(e) => setContentDraft({ ...contentDraft, aboutStory: e.target.value })}
              className="w-full px-3 py-2 border border-[#D8CFC2]"
            />
          </div>
          <button type="submit" className="px-6 py-3 bg-[#181614] text-white font-medium">
            Site İçeriğini Kaydet
          </button>
        </form>
      )}
    </div>
  );
}
