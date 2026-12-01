import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  LogOut,
  Mail,
  Package,
  RefreshCw,
  ShoppingBag,
  Truck,
  User,
} from 'lucide-react';
import type {
  Currency,
  CustomerUser,
  Language,
  OrderRecord,
  PricingConfig,
} from '../types';
import {
  formatPrice,
  localizeApprovalStatus,
  PRODUCTION_STATUS_LABELS,
  trEnFr,
} from '../i18n/translations';
import {
  localizeOrderStatus,
  localizeOrderStatusDescription,
  ORDER_STATUS_META,
} from '../utils/orderStatus';

interface CustomerNotificationSummary {
  id: string;
  type: string;
  orderId?: string;
  orderCode?: string;
  subject: string;
  status: 'sent' | 'queued_for_gmail' | 'failed';
  deliveryChannel: 'smtp' | 'gmail_api' | 'pending';
  createdAt: string;
  sentAt?: string;
}

interface CustomerDashboardPageProps {
  user: CustomerUser | null;
  token: string | null;
  lang: Language;
  currency: Currency;
  pricing: PricingConfig;
  onAuthenticated: (user: CustomerUser, token: string) => void;
  onLogout: () => void;
  onOpenTrack: () => void;
  onStartDesigning: () => void;
}

export function CustomerDashboardPage({
  user,
  token,
  lang,
  currency,
  pricing,
  onAuthenticated,
  onLogout,
  onOpenTrack,
  onStartDesigning,
}: CustomerDashboardPageProps) {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [notifications, setNotifications] = useState<CustomerNotificationSummary[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<'orders' | 'emails' | 'profile'>('orders');

  const fmt = (amt: number) => formatPrice(amt, currency, lang, pricing.exchangeRates);

  const fetchOrders = useCallback(async () => {
    if (!token) return;
    setLoadingOrders(true);
    try {
      const res = await fetch('/api/auth/orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const nextOrders = (data.orders || []) as OrderRecord[];
        setOrders(nextOrders);
        setNotifications((data.notifications || []) as CustomerNotificationSummary[]);
        if (nextOrders.length > 0) {
          setExpandedOrderId((prev) => prev || nextOrders[0].id);
        }
      }
    } finally {
      setLoadingOrders(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchOrders();
    }
  }, [token, fetchOrders]);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint = authTab === 'login' ? '/api/auth/login' : '/api/auth/register';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          authTab === 'login' ? { email, password } : { name, email, phone, password }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(
          data.error ||
            trEnFr(lang, 'İşlem başarısız.', 'Authentication failed.', 'Échec de connexion.')
        );
      } else {
        onAuthenticated(data.user, data.token);
      }
    } catch {
      setAuthError(
        trEnFr(lang, 'Bağlantı hatası oluştu.', 'Network connection error.', 'Erreur réseau.')
      );
    } finally {
      setAuthLoading(false);
    }
  }

  if (!user || !token) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="rounded-[28px] bg-white border border-[#DDE3CE] p-7 sm:p-8 shadow-sm space-y-5">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#587223] font-medium">
              {trEnFr(lang, 'Müşteri Paneli', 'Customer Dashboard', 'Espace Client')}
            </p>
            <h1 className="font-editorial text-3xl text-[#263214] mt-1">
              {trEnFr(lang, 'Siparişlerim & Hesabım', 'My Orders & Account', 'Mes Commandes & Compte')}
            </h1>
            <p className="text-xs text-[#5E684B] mt-1">
              {trEnFr(
                lang,
                'Sipariş durumlarınızı, atölye notlarını ve e-posta bildirimlerinizi canlı takip etmek için giriş yapın.',
                'Sign in to track live order status updates, atelier notes, and order confirmation emails.',
                'Connectez-vous pour suivre l’état de vos commandes en direct.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-full bg-[#F4F6EE] border border-[#DDE3CE]">
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setAuthError(null);
              }}
              className={`py-2 rounded-full text-xs font-medium transition-colors ${
                authTab === 'login' ? 'bg-[#587223] text-[#FAFBF6]' : 'text-[#5E684B]'
              }`}
            >
              {trEnFr(lang, 'Giriş Yap', 'Sign In', 'Connexion')}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('register');
                setAuthError(null);
              }}
              className={`py-2 rounded-full text-xs font-medium transition-colors ${
                authTab === 'register' ? 'bg-[#587223] text-[#FAFBF6]' : 'text-[#5E684B]'
              }`}
            >
              {trEnFr(lang, 'Üye Ol', 'Register', 'Inscription')}
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-3">
            {authTab === 'register' && (
              <>
                <input
                  type="text"
                  required
                  aria-label={trEnFr(lang, 'Ad Soyad', 'Full Name', 'Nom complet')}
                  placeholder={trEnFr(lang, 'Ad Soyad', 'Full Name', 'Nom complet')}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#FAFBF6] border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223]"
                />
                <input
                  type="tel"
                  aria-label={trEnFr(lang, 'Telefon', 'Phone', 'Téléphone')}
                  placeholder={trEnFr(lang, 'Telefon (Opsiyonel)', 'Phone (Optional)', 'Téléphone (Optionnel)')}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#FAFBF6] border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223]"
                />
              </>
            )}
            <input
              type="email"
              required
              aria-label={trEnFr(lang, 'E-posta adresi', 'Email address', 'Adresse e-mail')}
              placeholder={trEnFr(lang, 'E-posta adresi', 'Email address', 'Adresse e-mail')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl bg-[#FAFBF6] border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223]"
            />
            <input
              type="password"
              required
              minLength={6}
              aria-label={trEnFr(lang, 'Şifre', 'Password', 'Mot de passe')}
              placeholder={trEnFr(lang, 'Şifre (en az 6 karakter)', 'Password (min 6 chars)', 'Mot de passe')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl bg-[#FAFBF6] border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223]"
            />
            {authError && <p className="text-xs text-red-700">{authError}</p>}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818] transition-colors"
            >
              {authLoading
                ? trEnFr(lang, 'İşleniyor...', 'Processing...', 'Traitement...')
                : authTab === 'login'
                  ? trEnFr(lang, 'Panelime Giriş Yap', 'Sign In to Dashboard', 'Se connecter')
                  : trEnFr(lang, 'Hesap Oluştur', 'Create Account', 'Créer un compte')}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const activeCount = orders.filter(
    (o) => o.orderStatus === 'pending' || o.orderStatus === 'processing' || o.orderStatus === 'on_hold'
  ).length;
  const completedCount = orders.filter((o) => o.orderStatus === 'completed').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#DDE3CE]">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#587223] font-medium">
            {trEnFr(lang, 'Müşteri Paneli · Miniba Atelier', 'Customer Dashboard · Miniba Atelier', 'Espace Client · Miniba Atelier')}
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#263214] mt-0.5">
            {trEnFr(lang, `Hoş geldin, ${user.name}`, `Welcome back, ${user.name}`, `Bonjour, ${user.name}`)}
          </h1>
          <p className="text-xs text-[#5E684B] mt-1">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchOrders}
            disabled={loadingOrders}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#D4DCC1] text-xs font-medium text-[#263214] hover:border-[#587223]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
            <span>{trEnFr(lang, 'Durumu Yenile', 'Refresh Status', 'Actualiser')}</span>
          </button>
          <button
            type="button"
            onClick={onOpenTrack}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#D4DCC1] text-xs font-medium text-[#263214] hover:border-[#587223]"
          >
            <Truck className="w-3.5 h-3.5" />
            <span>{trEnFr(lang, 'Kargo Sorgula', 'Track by Code', 'Suivi Colis')}</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F4F6EE] border border-[#D4DCC1] text-xs font-medium text-[#4A5438] hover:border-[#587223]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{trEnFr(lang, 'Çıkış', 'Sign Out', 'Déconnexion')}</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: trEnFr(lang, 'Toplam Sipariş', 'Total Orders', 'Total Commandes'),
            value: String(orders.length),
            icon: ShoppingBag,
          },
          {
            label: trEnFr(lang, 'Aktif / Hazırlanan', 'Active Orders', 'En cours'),
            value: String(activeCount),
            icon: Clock,
          },
          {
            label: trEnFr(lang, 'Tamamlanan', 'Completed', 'Terminées'),
            value: String(completedCount),
            icon: CheckCircle2,
          },
          {
            label: trEnFr(lang, 'E-posta Güncellemeleri', 'Email Updates', 'Notifications E-mail'),
            value: String(notifications.length),
            icon: Mail,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-[24px] bg-white border border-[#DDE3CE] p-5 flex items-center justify-between"
            >
              <div>
                <p className="text-xs text-[#5E684B]">{card.label}</p>
                <p className="text-2xl font-semibold text-[#263214] tabular-nums mt-1">
                  {card.value}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-[#F2F4EB] text-[#587223] flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Dashboard Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          {
            id: 'orders' as const,
            label: trEnFr(lang, `Siparişlerim (${orders.length})`, `My Orders (${orders.length})`, `Mes Commandes (${orders.length})`),
            icon: Package,
          },
          {
            id: 'emails' as const,
            label: trEnFr(lang, `E-posta Bildirimleri (${notifications.length})`, `Order Emails (${notifications.length})`, `E-mails (${notifications.length})`),
            icon: Mail,
          },
          {
            id: 'profile' as const,
            label: trEnFr(lang, 'Hesap Bilgilerim', 'Account Details', 'Mon Profil'),
            icon: User,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-medium transition-colors ${
                active
                  ? 'bg-[#587223] text-[#FAFBF6] shadow-xs'
                  : 'bg-white border border-[#DDE3CE] text-[#4A5438] hover:border-[#587223]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION 1: MY ORDERS (WooCommerce-Style Status & Timeline) */}
      {activeSection === 'orders' && (
        <div data-testid="customer-orders-list" className="space-y-4">
          {loadingOrders && orders.length === 0 ? (
            <div className="rounded-[24px] bg-white border border-[#DDE3CE] p-10 text-center text-xs text-[#5E684B]">
              {trEnFr(lang, 'Siparişleriniz yükleniyor...', 'Loading your orders...', 'Chargement...')}
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-[28px] bg-white border border-[#DDE3CE] p-10 text-center space-y-4">
              <Package className="w-8 h-8 text-[#587223] mx-auto" />
              <p className="text-sm font-semibold text-[#263214]">
                {trEnFr(
                  lang,
                  'Henüz kayıtlı bir siparişiniz bulunmuyor.',
                  'You have not placed any orders yet.',
                  'Vous n’avez pas encore passé de commande.'
                )}
              </p>
              <button
                type="button"
                onClick={onStartDesigning}
                className="px-6 py-2.5 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818]"
              >
                {trEnFr(lang, 'Tasarım Stüdyosuna Git', 'Open Design Studio', 'Ouvrir le Studio')}
              </button>
            </div>
          ) : (
            orders.map((order) => {
              const statusMeta = ORDER_STATUS_META[order.orderStatus] || ORDER_STATUS_META.pending;
              const isExpanded = expandedOrderId === order.id;
              const history = order.statusHistory || [];
              return (
                <div
                  key={order.id}
                  data-testid={`customer-order-card-${order.orderCode}`}
                  className="rounded-[26px] bg-white border border-[#DDE3CE] overflow-hidden shadow-xs"
                >
                  {/* Order Summary Header Row */}
                  <button
                    type="button"
                    onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                    aria-expanded={isExpanded}
                    className="w-full p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 text-left hover:bg-[#FAFBF6] transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-sm font-semibold text-[#263214]">
                          {order.orderCode}
                        </span>
                        <span
                          data-testid={`customer-order-status-${order.orderCode}`}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${statusMeta.badgeClass}`}
                        >
                          <span className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`} />
                          <span>{localizeOrderStatus(order.orderStatus, lang)}</span>
                        </span>
                      </div>
                      <p className="text-xs text-[#5E684B]">
                        {new Date(order.createdAt).toLocaleString()} · {order.items.length}{' '}
                        {trEnFr(lang, 'ürün', 'item(s)', 'article(s)')} ·{' '}
                        {order.paymentMethod === 'cash_on_delivery'
                          ? trEnFr(lang, 'Kapıda Ödeme', 'Cash on Delivery', 'Paiement à la livraison')
                          : order.paymentMethod === 'wave'
                            ? 'Wave'
                            : trEnFr(lang, 'Havale / EFT', 'Bank Transfer', 'Virement')}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm font-semibold tabular-nums text-[#263214]">
                          {fmt(order.total)}
                        </p>
                        <p className="text-[11px] text-[#587223]">
                          {PRODUCTION_STATUS_LABELS[order.productionStatus]?.[lang] ||
                            PRODUCTION_STATUS_LABELS[order.productionStatus]?.en}
                        </p>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-[#587223] transition-transform ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </div>
                  </button>

                  {/* Expanded Order Details & Status Timeline */}
                  {isExpanded && (
                    <div className="px-5 sm:px-6 pb-6 pt-4 border-t border-[#EAEEE0] bg-[#FAFBF6] space-y-5">
                      {/* Status Banner */}
                      <div className="p-4 rounded-[20px] bg-white border border-[#DDE3CE] flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-[#263214]">
                            {trEnFr(lang, 'Sipariş Durumu:', 'Current Order Status:', 'Statut de la commande :')}{' '}
                            <span className="text-[#587223]">
                              {localizeOrderStatus(order.orderStatus, lang)}
                            </span>
                          </p>
                          <p className="text-xs text-[#5E684B]">
                            {localizeOrderStatusDescription(order.orderStatus, lang)}
                          </p>
                        </div>
                        {order.trackingNumber && (
                          <div className="px-3.5 py-2 rounded-2xl bg-[#F2F4EB] border border-[#C9D29F] text-xs">
                            <span className="text-[#5E684B]">
                              {order.cargoProvider.toUpperCase()}:{' '}
                            </span>
                            <strong className="font-mono text-[#263214]">
                              {order.trackingNumber}
                            </strong>
                          </div>
                        )}
                      </div>

                      {order.requiresApproval && (
                        <div className="p-3.5 rounded-[18px] bg-amber-50 border border-amber-200 text-xs text-amber-950">
                          <strong>
                            {trEnFr(lang, 'Atölye Tasarım Onayı:', 'Atelier Design Review:', 'Validation Atelier :')}
                          </strong>{' '}
                          {localizeApprovalStatus(order.approvalStatus || 'pending_approval', lang)}
                          {order.approvalNote ? ` — ${order.approvalNote}` : ''}
                        </div>
                      )}

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        {/* Ordered Items */}
                        <div className="lg:col-span-7 p-4 rounded-[20px] bg-white border border-[#DDE3CE] space-y-2.5">
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#587223]">
                            {trEnFr(lang, 'Sipariş İçeriği', 'Order Items', 'Articles')}
                          </h3>
                          {order.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-3 py-2 border-b border-[#EAEEE0] last:border-0 text-xs"
                            >
                              <div>
                                <p className="font-semibold text-[#263214]">{item.name}</p>
                                <p className="text-[11px] text-[#5E684B]">
                                  {item.size ? `${item.size} · ` : ''}
                                  {trEnFr(lang, 'Adet', 'Qty', 'Qté')}: {item.quantity}
                                </p>
                              </div>
                              <span className="font-semibold tabular-nums text-[#263214]">
                                {fmt(item.unitPrice * item.quantity)}
                              </span>
                            </div>
                          ))}
                          <div className="pt-2 flex justify-between text-xs font-semibold text-[#263214]">
                            <span>{trEnFr(lang, 'Genel Toplam', 'Order Total', 'Total')}</span>
                            <span className="tabular-nums">{fmt(order.total)}</span>
                          </div>
                        </div>

                        {/* WooCommerce-Style Order Status History & Atelier Notes */}
                        <div className="lg:col-span-5 p-4 rounded-[20px] bg-white border border-[#DDE3CE] space-y-3">
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#587223]">
                            {trEnFr(
                              lang,
                              'Sipariş Durum Geçmişi & Notlar',
                              'Status Updates & Atelier Notes',
                              'Historique & Notes'
                            )}
                          </h3>
                          {history.length === 0 ? (
                            <p className="text-xs text-[#5E684B]">
                              {trEnFr(lang, 'Sipariş oluşturuldu.', 'Order created.', 'Commande créée.')}
                            </p>
                          ) : (
                            <ol className="space-y-2.5">
                              {history.map((entry) => {
                                const m = ORDER_STATUS_META[entry.status] || ORDER_STATUS_META.pending;
                                return (
                                  <li
                                    key={entry.id}
                                    className="p-3 rounded-[16px] bg-[#FAFBF6] border border-[#E5EBD6] text-xs space-y-1"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${m.badgeClass}`}
                                      >
                                        <span className={`w-1.5 h-1.5 rounded-full ${m.dotClass}`} />
                                        {localizeOrderStatus(entry.status, lang)}
                                      </span>
                                      <span className="text-[10px] text-[#76825F]">
                                        {new Date(entry.createdAt).toLocaleString()}
                                      </span>
                                    </div>
                                    {entry.note && (
                                      <p className="text-xs text-[#263214] pt-0.5">{entry.note}</p>
                                    )}
                                  </li>
                                );
                              })}
                            </ol>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SECTION 2: CUSTOMER ORDER EMAIL UPDATES */}
      {activeSection === 'emails' && (
        <div className="rounded-[26px] bg-white border border-[#DDE3CE] p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-editorial text-2xl text-[#263214]">
                {trEnFr(lang, 'Sipariş E-postalarınız', 'Your Order Email Updates', 'Vos E-mails de Commande')}
              </h2>
              <p className="text-xs text-[#5E684B]">
                {trEnFr(
                  lang,
                  `Sipariş onayları ve durum güncellemeleri ${user.email} adresine iletilir.`,
                  `Order confirmations and status updates are sent to ${user.email}.`,
                  `Les confirmations et mises à jour sont envoyées à ${user.email}.`
                )}
              </p>
            </div>
          </div>

          {notifications.length === 0 ? (
            <p className="text-xs text-[#5E684B] py-4">
              {trEnFr(
                lang,
                'Henüz kayıtlı bir e-posta bildirimi bulunmuyor.',
                'No order email updates yet.',
                'Aucun e-mail de commande pour le moment.'
              )}
            </p>
          ) : (
            <div className="space-y-2.5">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="p-4 rounded-[18px] bg-[#FAFBF6] border border-[#DDE3CE] flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#263214]">{n.subject}</p>
                    <p className="text-[11px] text-[#5E684B] mt-0.5">
                      {n.orderCode ? `${n.orderCode} · ` : ''}
                      {new Date(n.sentAt || n.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-medium border ${
                      n.status === 'sent'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {n.status === 'sent'
                      ? trEnFr(lang, 'Gönderildi', 'Sent', 'Envoyé')
                      : trEnFr(lang, 'Gönderim Kuyruğunda', 'Scheduled for Dispatch', 'En attente d’envoi')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: ACCOUNT PROFILE */}
      {activeSection === 'profile' && (
        <div className="rounded-[26px] bg-white border border-[#DDE3CE] p-6 max-w-xl space-y-3 text-xs">
          <h2 className="font-editorial text-2xl text-[#263214]">
            {trEnFr(lang, 'Hesap Bilgilerim', 'Account Details', 'Informations du Compte')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-[18px] bg-[#FAFBF6] border border-[#DDE3CE]">
              <p className="text-[11px] text-[#5E684B]">
                {trEnFr(lang, 'Ad Soyad', 'Full Name', 'Nom complet')}
              </p>
              <p className="font-semibold text-[#263214] mt-0.5">{user.name}</p>
            </div>
            <div className="p-3.5 rounded-[18px] bg-[#FAFBF6] border border-[#DDE3CE]">
              <p className="text-[11px] text-[#5E684B]">
                {trEnFr(lang, 'E-posta', 'Email', 'E-mail')}
              </p>
              <p className="font-semibold text-[#263214] mt-0.5">{user.email}</p>
            </div>
            <div className="p-3.5 rounded-[18px] bg-[#FAFBF6] border border-[#DDE3CE]">
              <p className="text-[11px] text-[#5E684B]">
                {trEnFr(lang, 'Telefon', 'Phone', 'Téléphone')}
              </p>
              <p className="font-semibold text-[#263214] mt-0.5">{user.phone || '—'}</p>
            </div>
            <div className="p-3.5 rounded-[18px] bg-[#FAFBF6] border border-[#DDE3CE]">
              <p className="text-[11px] text-[#5E684B]">
                {trEnFr(lang, 'Üyelik Tarihi', 'Member Since', 'Membre depuis')}
              </p>
              <p className="font-semibold text-[#263214] mt-0.5">
                {new Date(user.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
