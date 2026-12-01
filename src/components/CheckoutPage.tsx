import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Landmark,
  ShieldCheck,
  Truck,
  Waves,
} from 'lucide-react';
import type {
  CartItem,
  Currency,
  CustomerUser,
  DiscountCode,
  IntegrationStatus,
  Language,
  OrderRecord,
  PricingConfig,
  SiteContent,
} from '../types';
import { calculateCartTotals, evaluateDiscountCode } from '../utils/pricing';
import { renderProductionTransparentPng } from '../utils/canvasExport';
import {
  formatPrice,
  localizeColorLabel,
  localizeCraftMethod,
  localizeGarmentType,
  trEnFr,
} from '../i18n/translations';
import { localizeOrderStatus, ORDER_STATUS_META } from '../utils/orderStatus';
import { SafeImage } from './SafeImage';

interface CheckoutPageProps {
  items: CartItem[];
  pricing: PricingConfig;
  discounts: DiscountCode[];
  appliedDiscountCode: string;
  integrations: IntegrationStatus;
  siteContent: SiteContent;
  customerUser: CustomerUser | null;
  customerToken: string | null;
  lang: Language;
  currency: Currency;
  onBack: () => void;
  onOpenLegal: (slug: string) => void;
  onOpenDashboard?: () => void;
  onOrderCompleted: (order: OrderRecord) => void;
}

export function CheckoutPage({
  items,
  pricing,
  discounts,
  appliedDiscountCode,
  integrations,
  siteContent,
  customerUser,
  customerToken,
  lang,
  currency,
  onBack,
  onOpenLegal,
  onOpenDashboard,
  onOrderCompleted,
}: CheckoutPageProps) {
  const [customerName, setCustomerName] = useState(customerUser?.name || '');
  const [customerEmail, setCustomerEmail] = useState(customerUser?.email || '');
  const [customerPhone, setCustomerPhone] = useState(customerUser?.phone || '');
  const [city, setCity] = useState('İstanbul');
  const [district, setDistrict] = useState('');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [cargoProvider, setCargoProvider] = useState<'yurtici' | 'aras' | 'mng' | 'surat'>('yurtici');
  const [paymentMethod, setPaymentMethod] = useState<'wave' | 'bank_transfer' | 'cash_on_delivery'>('wave');
  const [acceptedDistanceSales, setAcceptedDistanceSales] = useState(false);
  const [acceptedCustomReturnTerms, setAcceptedCustomReturnTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    order: OrderRecord;
    gatewayNotice: string;
  } | null>(null);

  const fmt = (tryAmt: number) => formatPrice(tryAmt, currency, lang, pricing.exchangeRates);
  const hasCustomItem = items.some((i) => i.kind === 'custom-tshirt');
  const hasApprovalItem = items.some((i) => i.customDesign?.requiresApproval);

  const rawSubtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const discountEval = appliedDiscountCode
    ? evaluateDiscountCode(rawSubtotal, appliedDiscountCode, discounts)
    : { valid: false, discountAmount: 0 };
  const totals = calculateCartTotals(
    items,
    pricing,
    discountEval.valid ? discountEval.discountAmount : 0
  );

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!acceptedDistanceSales) {
      setError(
        trEnFr(
          lang,
          'Lütfen Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesini onaylayın.',
          'Please accept the Preliminary Information Form and Distance Sales Agreement.',
          'Veuillez accepter le formulaire d’information préalable et le contrat de vente.'
        )
      );
      return;
    }
    if (hasCustomItem && !acceptedCustomReturnTerms) {
      setError(
        trEnFr(
          lang,
          'Kişiye özel ürün iade/değişim bilgilendirmesini onaylamanız gerekiyor.',
          'Please acknowledge the personalized apparel return policy.',
          'Veuillez confirmer la politique de retour des créations personnalisées.'
        )
      );
      return;
    }

    setSubmitting(true);
    try {
      const preparedItems = await Promise.all(
        items.map(async (item) => {
          if (item.kind !== 'custom-tshirt' || !item.customDesign) {
            return item;
          }
          const cd = item.customDesign;
          let frontProductionPng: string | undefined;
          let backProductionPng: string | undefined;
          let leftArmProductionPng: string | undefined;
          let rightArmProductionPng: string | undefined;

          if (cd.frontElements.length > 0) {
            const res = await renderProductionTransparentPng({
              elements: cd.frontElements,
              printAreaCm: cd.printAreaCm,
              targetDpi: cd.targetDpi,
              maxDimensionPx: 2400,
            });
            frontProductionPng = res.dataUrl;
          }
          if (cd.backElements.length > 0) {
            const res = await renderProductionTransparentPng({
              elements: cd.backElements,
              printAreaCm: cd.printAreaCm,
              targetDpi: cd.targetDpi,
              maxDimensionPx: 2400,
            });
            backProductionPng = res.dataUrl;
          }
          if (cd.leftArmElements?.length > 0) {
            const res = await renderProductionTransparentPng({
              elements: cd.leftArmElements,
              printAreaCm: { width: 10, height: 26 },
              targetDpi: cd.targetDpi,
              maxDimensionPx: 1800,
            });
            leftArmProductionPng = res.dataUrl;
          }
          if (cd.rightArmElements?.length > 0) {
            const res = await renderProductionTransparentPng({
              elements: cd.rightArmElements,
              printAreaCm: { width: 10, height: 26 },
              targetDpi: cd.targetDpi,
              maxDimensionPx: 1800,
            });
            rightArmProductionPng = res.dataUrl;
          }
          return {
            ...item,
            frontProductionPng,
            backProductionPng,
            leftArmProductionPng,
            rightArmProductionPng,
          };
        })
      );

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          city,
          district,
          address,
          postalCode,
          orderNote,
          cargoProvider,
          paymentMethod,
          currency,
          discountCode: appliedDiscountCode || undefined,
          acceptedDistanceSales,
          acceptedCustomReturnTerms,
          items: preparedItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || trEnFr(lang, 'Sipariş oluşturulamadı.', 'Could not place order.', 'Impossible d’enregistrer la commande.'));
        return;
      }

      setConfirmedOrder({
        order: data.order,
        gatewayNotice: data.gatewayNotice,
      });
      onOrderCompleted(data.order);
    } catch {
      setError(
        trEnFr(
          lang,
          'Sipariş gönderilirken bağlantı hatası oluştu.',
          'Network error while submitting your order.',
          'Erreur réseau lors de l’envoi de votre commande.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmedOrder) {
    const { order, gatewayNotice } = confirmedOrder;
    const statusMeta = ORDER_STATUS_META[order.orderStatus] || ORDER_STATUS_META.pending;
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div
          data-testid="order-confirmation-card"
          className="rounded-[32px] border border-[#DDE3CE] bg-white p-8 sm:p-10 space-y-6 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 text-[#263214]">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-7 h-7 text-[#587223] shrink-0" />
              <div>
                <p className="text-xs text-[#5E684B] uppercase tracking-wider">
                  {trEnFr(lang, 'Sipariş Kaydedildi', 'Order Confirmed', 'Commande Enregistrée')}
                </p>
                <h1 className="font-editorial text-3xl text-[#263214]">
                  {trEnFr(lang, 'Sipariş No', 'Order No', 'N° de commande')}:{' '}
                  <span className="font-mono text-2xl">{order.orderCode}</span>
                </h1>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold ${statusMeta.badgeClass}`}
            >
              <span className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`} />
              <span>{localizeOrderStatus(order.orderStatus, lang)}</span>
            </span>
          </div>

          <div className="p-3.5 rounded-[18px] bg-[#F2F4EB] border border-[#C9D29F] text-xs text-[#263214] flex flex-wrap items-center justify-between gap-3">
            <span>
              {trEnFr(
                lang,
                `Sipariş onay e-postası ${order.customerEmail} adresiniz için oluşturuldu; atölye bildirimi de yöneticiye iletildi.`,
                `Order confirmation email created for ${order.customerEmail}, and store admin has been notified.`,
                `Confirmation e-mail créée pour ${order.customerEmail} et l’administrateur a été notifié.`
              )}
            </span>
            {onOpenDashboard && (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="px-4 py-1.5 rounded-full bg-[#587223] text-[#FAFBF6] text-[11px] font-medium hover:bg-[#435818]"
              >
                {trEnFr(lang, 'Sipariş Panelime Git', 'Open My Dashboard', 'Ouvrir Mon Espace')}
              </button>
            )}
          </div>

          {order.requiresApproval && (
            <div className="p-4 rounded-[22px] bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                {trEnFr(
                  lang,
                  'Atölye Tasarım Onayı Bekleniyor',
                  'Sent for Atelier Design Approval',
                  'Transmis pour validation par notre atelier'
                )}
              </p>
              <p>
                {trEnFr(
                  lang,
                  'Özel yüklenen görseliniz veya özel kumaş renginiz ekibimiz tarafından incelendikten sonra onaylanıp üretime alınacaktır. Onaylanmazsa ödemeniz anında iade (anında cashback) edilir.',
                  'Our atelier team will review your custom uploaded artwork and/or custom garment color before crafting. If your design is not approved, your cashback will be instant.',
                  'Notre équipe vérifiera votre création ou couleur sur mesure avant fabrication. En cas de non-approbation, le cashback est instantané.'
                )}
              </p>
            </div>
          )}

          <div className="p-4 rounded-[22px] bg-[#FAFBF6] border border-[#DDE3CE] text-xs text-[#4A5438] leading-relaxed space-y-2">
            <p className="font-medium text-[#263214]">{gatewayNotice}</p>
            {order.paymentMethod === 'bank_transfer' && (
              <div className="pt-2 border-t border-[#DDE3CE] space-y-1 font-mono text-[11px]">
                <p>
                  {trEnFr(lang, 'Hesap Sahibi', 'Account Holder', 'Titulaire')}: {siteContent.bankAccountHolder}
                </p>
                <p>IBAN: {siteContent.bankTransferIban}</p>
                <p>
                  {trEnFr(lang, 'Açıklama', 'Reference', 'Référence')}: {order.orderCode}
                </p>
              </div>
            )}
            {order.paymentMethod === 'cash_on_delivery' && (
              <div
                data-testid="confirmation-cod-note"
                className="pt-2 border-t border-[#DDE3CE] space-y-1 text-[11px] text-[#435818]"
              >
                <p className="font-semibold">
                  {trEnFr(
                    lang,
                    'Ödeme Yöntemi: Kapıda Ödeme (Tüm Siparişler İçin Geçerli)',
                    'Payment Method: Cash on Delivery (Available for All Orders)',
                    'Mode de paiement : Paiement à la livraison'
                  )}
                </p>
                <p>
                  {trEnFr(
                    lang,
                    'Ödemenizi siparişiniz kapınıza teslim edildiğinde nakit olarak kolayca gerçekleştirebilirsiniz.',
                    'Pay conveniently in cash right at your doorstep when your order arrives.',
                    'Réglez facilement en espèces directement lors de la livraison à votre porte.'
                  )}
                </p>
              </div>
            )}
            {order.paymentMethod === 'wave' && (
              <div className="pt-2 border-t border-[#DDE3CE] space-y-1 text-[11px] text-[#2B6E8C]">
                <p className="font-semibold">
                  {trEnFr(
                    lang,
                    'Ödeme Yöntemi: Wave Ödeme Sistemi',
                    'Payment Method: Wave Payment System',
                    'Mode de paiement : Wave'
                  )}
                </p>
                <p>
                  {trEnFr(
                    lang,
                    'Wave entegrasyonu aktif edildiğinde ödeme bağlantısı e-posta ve WhatsApp üzerinden iletilecektir.',
                    'Once live Wave API credentials are connected, your Wave payment checkout link will trigger automatically.',
                    'Dès l’activation des identifiants Wave, le lien de paiement Wave sera déclenché automatiquement.'
                  )}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-2 text-xs border-t border-[#E7ECDC] pt-4 tabular-nums">
            <div className="flex justify-between text-[#4A5438]">
              <span>{trEnFr(lang, 'Alıcı', 'Recipient', 'Destinataire')}</span>
              <span className="text-[#263214] font-medium">{order.customerName}</span>
            </div>
            <div className="flex justify-between text-[#4A5438]">
              <span>{trEnFr(lang, 'Teslimat', 'Delivery', 'Livraison')}</span>
              <span className="text-[#263214]">
                {order.district ? `${order.district}, ` : ''}
                {order.city}
              </span>
            </div>
            <div className="flex justify-between text-[#4A5438]">
              <span>{trEnFr(lang, 'Ödenecek Tutar', 'Amount Due', 'Montant total')}</span>
              <span className="text-base font-semibold text-[#263214]">{fmt(order.total)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="w-full py-3.5 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818] transition-colors"
          >
            {trEnFr(lang, 'Ana Sayfaya Dön', 'Return to Home', 'Retour à l’accueil')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#5E684B] hover:text-[#263214] mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{trEnFr(lang, 'Alışverişe Dön', 'Back to Shopping', 'Continuer les achats')}</span>
      </button>

      <h1 className="font-editorial text-4xl text-[#263214] mb-8">
        {trEnFr(lang, 'Sipariş & Teslimat', 'Checkout & Delivery', 'Commande & Livraison')}
      </h1>

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-8">
          {/* Shipping Details */}
          <section className="p-6 sm:p-7 rounded-[28px] bg-white border border-[#DDE3CE] space-y-4">
            <h2 className="font-editorial text-2xl text-[#263214]">
              {trEnFr(lang, '1. Teslimat Bilgileri', '1. Shipping Details', '1. Coordonnées de livraison')}
            </h2>
            <p className="text-xs text-[#5E684B]">
              {customerUser
                ? trEnFr(
                    lang,
                    `Üye hesabınızla (${customerUser.email}) devam ediyorsunuz.`,
                    `Continuing with your member account (${customerUser.email}).`,
                    `Connecté avec votre compte (${customerUser.email}).`
                  )
                : trEnFr(
                    lang,
                    'Üye olmadan misafir olarak hızlıca sipariş verebilirsiniz.',
                    'You can complete your order quickly as a guest without creating an account.',
                    'Commandez rapidement en tant qu’invité sans créer de compte.'
                  )}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-name" className="block text-xs text-[#4A5438] mb-1 pl-1">
                  {trEnFr(lang, 'Ad Soyad *', 'Full Name *', 'Nom complet *')}
                </label>
                <input
                  id="chk-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-full bg-[#FAFBF6] border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223] focus:bg-white"
                />
              </div>
              <div>
                <label htmlFor="chk-phone" className="block text-xs text-[#4A5438] mb-1 pl-1">
                  {trEnFr(lang, 'Telefon *', 'Phone *', 'Téléphone *')}
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  required
                  placeholder="+90 5XX XXX XX XX"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-full bg-[#FAFBF6] border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223] focus:bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="chk-email" className="block text-xs text-[#4A5438] mb-1 pl-1">
                  {trEnFr(lang, 'E-posta *', 'Email *', 'E-mail *')}
                </label>
                <input
                  id="chk-email"
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-full bg-[#FAFBF6] border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223] focus:bg-white"
                />
              </div>
              <div>
                <label htmlFor="chk-city" className="block text-xs text-[#4A5438] mb-1 pl-1">
                  {trEnFr(lang, 'Şehir *', 'City *', 'Ville *')}
                </label>
                <input
                  id="chk-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-full bg-[#FAFBF6] border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223] focus:bg-white"
                />
              </div>
              <div>
                <label htmlFor="chk-district" className="block text-xs text-[#4A5438] mb-1 pl-1">
                  {trEnFr(lang, 'İlçe', 'District / State', 'Quartier / Région')}
                </label>
                <input
                  id="chk-district"
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-full bg-[#FAFBF6] border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223] focus:bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="chk-address" className="block text-xs text-[#4A5438] mb-1 pl-1">
                  {trEnFr(lang, 'Açık Adres *', 'Full Street Address *', 'Adresse complète *')}
                </label>
                <textarea
                  id="chk-address"
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#FAFBF6] border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223] focus:bg-white"
                />
              </div>
              <div>
                <label htmlFor="chk-postal" className="block text-xs text-[#4A5438] mb-1 pl-1">
                  {trEnFr(lang, 'Posta Kodu', 'Postal Code', 'Code postal')}
                </label>
                <input
                  id="chk-postal"
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-full bg-[#FAFBF6] border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223] focus:bg-white"
                />
              </div>
              <div>
                <label htmlFor="chk-cargo" className="block text-xs text-[#4A5438] mb-1 pl-1">
                  {trEnFr(lang, 'Kargo Firması', 'Preferred Carrier', 'Transporteur')}
                </label>
                <select
                  id="chk-cargo"
                  value={cargoProvider}
                  onChange={(e) => setCargoProvider(e.target.value as typeof cargoProvider)}
                  className="w-full px-4 py-2.5 rounded-full border border-[#D4DCC1] text-sm bg-[#FAFBF6] focus:outline-none focus:border-[#587223] focus:bg-white"
                >
                  <option value="yurtici">Yurtiçi Kargo</option>
                  <option value="aras">Aras Kargo</option>
                  <option value="mng">MNG Kargo</option>
                  <option value="surat">Sürat Kargo</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="chk-note" className="block text-xs text-[#4A5438] mb-1 pl-1">
                  {trEnFr(lang, 'Sipariş / Hediye Notu', 'Order / Gift Note', 'Note de commande / cadeau')}
                </label>
                <input
                  id="chk-note"
                  type="text"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-full bg-[#FAFBF6] border border-[#D4DCC1] text-sm focus:outline-none focus:border-[#587223] focus:bg-white"
                />
              </div>
            </div>
          </section>

          {/* Payment Method: Wave, Cash on Delivery (All Orders), and Bank Transfer */}
          <section
            data-testid="checkout-payment-section"
            className="p-6 sm:p-7 rounded-[28px] bg-white border border-[#DDE3CE] space-y-4"
          >
            <h2 className="font-editorial text-2xl text-[#263214]">
              {trEnFr(lang, '2. Ödeme Yöntemi', '2. Payment Method', '2. Mode de paiement')}
            </h2>
            <div className="space-y-3">
              {/* Cash on Delivery — Available for All Orders */}
              <label
                className={`flex items-start gap-3 p-4 shape-leaf border cursor-pointer transition-all ${
                  paymentMethod === 'cash_on_delivery'
                    ? 'border-[#587223] bg-[#F2F6E7] shadow-sm'
                    : 'border-[#D4DCC1] bg-white hover:border-[#587223]'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  data-testid="payment-radio-cod"
                  checked={paymentMethod === 'cash_on_delivery'}
                  onChange={() => setPaymentMethod('cash_on_delivery')}
                  className="mt-1 accent-[#587223]"
                />
                <div className="flex-1 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="flex items-center gap-2 font-semibold text-[#263214]">
                      <span className="w-7 h-7 rounded-full bg-[#E6EDD3] text-[#587223] flex items-center justify-center shrink-0">
                        <Banknote className="w-4 h-4" />
                      </span>
                      <span>
                        {trEnFr(
                          lang,
                          'Kapıda Ödeme (Nakit)',
                          'Cash on Delivery',
                          'Paiement à la Livraison'
                        )}
                      </span>
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EEF3E2] text-[10px] font-semibold text-[#435818]">
                      {trEnFr(lang, 'Tüm Ürünlerde Geçerli', 'Available for All Orders', 'Toutes Commandes')}
                    </span>
                  </div>
                  <p className="text-[#4A5438] mt-1.5 leading-relaxed">
                    {trEnFr(
                      lang,
                      'Bebek koleksiyonu, hazır tasarımlar ve kişiye özel tasarımlar dahil tüm siparişlerinizde teslimat anında kapıda ödeme yapabilirsiniz.',
                      'Available across all orders — including baby textiles, ready-made designs, and custom apparel. Pay in cash when your parcel arrives.',
                      'Disponible pour toutes vos commandes — textiles bébé, modèles prêts et créations sur mesure. Payez en espèces à la livraison.'
                    )}
                  </p>
                </div>
              </label>

              {/* Wave Payment System */}
              <label
                className={`flex items-start gap-3 p-4 shape-leaf border cursor-pointer transition-all ${
                  paymentMethod === 'wave'
                    ? 'border-[#2B6E8C] bg-[#F2F8FA] shadow-sm'
                    : 'border-[#D4DCC1] bg-white hover:border-[#587223]'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  data-testid="payment-radio-wave"
                  checked={paymentMethod === 'wave'}
                  onChange={() => setPaymentMethod('wave')}
                  className="mt-1 accent-[#2B6E8C]"
                />
                <div className="flex-1 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="flex items-center gap-2 font-semibold text-[#263214]">
                      <span className="w-7 h-7 rounded-full bg-[#E2F1F7] text-[#2B6E8C] flex items-center justify-center shrink-0">
                        <Waves className="w-4 h-4" />
                      </span>
                      <span>
                        {trEnFr(
                          lang,
                          'Wave Ödeme Sistemi',
                          'Wave Payment System',
                          'Paiement Wave'
                        )}
                      </span>
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#E2F1F7] text-[10px] font-semibold text-[#2B6E8C]">
                      {integrations.waveConfigured
                        ? trEnFr(lang, 'Aktif', 'Active', 'Actif')
                        : trEnFr(lang, 'Entegrasyona Hazır', 'Ready for Integration', 'Prêt pour intégration')}
                    </span>
                  </div>
                  <p className="text-[#4A5438] mt-1.5 leading-relaxed">
                    {trEnFr(
                      lang,
                      'Wave mobil cüzdan / ödeme sistemi ile hızlı ödeme tercihi. Siparişiniz kaydedilir; Wave API bağlantısı tamamlandığında canlı tahsilat linki doğrudan çalışır.',
                      'Pay with Wave mobile payment system. Your order is recorded immediately and ready for live Wave API checkout integration.',
                      'Payez via le système de paiement mobile Wave. Votre commande est enregistrée et prête pour la connexion API Wave.'
                    )}
                  </p>
                </div>
              </label>

              {/* Bank Transfer / EFT */}
              <label
                className={`flex items-start gap-3 p-4 shape-leaf border cursor-pointer transition-all ${
                  paymentMethod === 'bank_transfer'
                    ? 'border-[#587223] bg-[#F2F6E7] shadow-sm'
                    : 'border-[#D4DCC1] bg-white hover:border-[#587223]'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  data-testid="payment-radio-bank"
                  checked={paymentMethod === 'bank_transfer'}
                  onChange={() => setPaymentMethod('bank_transfer')}
                  className="mt-1 accent-[#587223]"
                />
                <div className="flex-1 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-[#263214]">
                    <span className="w-7 h-7 rounded-full bg-[#E6EDD3] text-[#587223] flex items-center justify-center shrink-0">
                      <Landmark className="w-4 h-4" />
                    </span>
                    <span>{trEnFr(lang, 'Havale / EFT ile Ödeme', 'Bank Transfer / Wire', 'Virement Bancaire')}</span>
                  </div>
                  <p className="text-[#4A5438] mt-1.5">
                    {trEnFr(
                      lang,
                      'Siparişiniz ve tasarım dosyalarınız hemen kaydedilir; IBAN bilgileri onay ekranında gösterilir.',
                      'Your order and custom design files are saved immediately; bank IBAN transfer details appear on the confirmation screen.',
                      'Votre commande et vos fichiers sont enregistrés immédiatement ; les coordonnées IBAN s’affichent à la confirmation.'
                    )}
                  </p>
                </div>
              </label>
            </div>
          </section>

          {/* Consents */}
          <section className="p-6 rounded-[28px] bg-white border border-[#DDE3CE] space-y-3 text-xs">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                data-testid="consent-distance-sales"
                checked={acceptedDistanceSales}
                onChange={(e) => setAcceptedDistanceSales(e.target.checked)}
                className="mt-0.5 accent-[#587223]"
              />
              <span className="text-[#4A5438] leading-relaxed">
                {trEnFr(
                  lang,
                  'Ön Bilgilendirme Formu, Mesafeli Satış Sözleşmesi ve KVKK Aydınlatma Metni’ni okudum, onaylıyorum. *',
                  'I have read and accept the Preliminary Information Form, Distance Sales Agreement, and Privacy Notice. *',
                  'J’ai lu et j’accepte le formulaire d’information préalable, les conditions de vente et la politique de confidentialité. *'
                )}{' '}
                <button
                  type="button"
                  onClick={() => onOpenLegal('mesafeli-satis-sozlesmesi')}
                  className="underline text-[#587223] font-medium"
                >
                  {trEnFr(lang, 'Sözleşmeyi İncele', 'View Terms', 'Lire les conditions')}
                </button>
              </span>
            </label>

            {hasCustomItem && (
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  data-testid="consent-custom-return"
                  checked={acceptedCustomReturnTerms}
                  onChange={(e) => setAcceptedCustomReturnTerms(e.target.checked)}
                  className="mt-0.5 accent-[#587223]"
                />
                <span className="text-[#4A5438] leading-relaxed">
                  {trEnFr(
                    lang,
                    'Sepetimdeki kişiye özel tasarlanan ürünlerin bana özel üretildiğini; özel yüklenen tasarım veya özel renk seçimlerinin atölye onayına tabi olduğunu ve üretim kusuru haricinde iade edilemeyeceğini onaylıyorum. *',
                    'I acknowledge that custom-designed apparel is crafted to order, that personal uploads and custom colors undergo atelier approval, and that personalized items are non-returnable unless defective. *',
                    'Je reconnais que les vêtements personnalisés sont fabriqués sur mesure, soumis à validation atelier pour les visuels/couleurs sur mesure, et non repris sauf défaut. *'
                  )}
                </span>
              </label>
            )}
          </section>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 p-6 sm:p-7 rounded-[28px] bg-white border border-[#DDE3CE] space-y-5 shadow-sm">
          <h2 className="font-editorial text-2xl text-[#263214]">
            {trEnFr(lang, 'Sipariş Özeti', 'Order Summary', 'Récapitulatif')}
          </h2>

          {hasApprovalItem && (
            <div className="p-3.5 rounded-[20px] bg-amber-50 border border-amber-300 text-[11px] text-amber-950 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                {trEnFr(
                  lang,
                  'Bu siparişteki özel tasarım / özel renk seçimi onay için Miniba Atelier ekibine iletilecektir. Onaylanmazsa ödemeniz anında iade (anında cashback) edilir.',
                  'Custom uploaded artwork or custom color in this order will be sent to Miniba Atelier for approval. If your design is not approved, your cashback will be instant.',
                  'Votre visuel personnel ou couleur sur mesure sera envoyé à l’atelier pour validation. En cas de refus, le cashback est instantané.'
                )}
              </span>
            </div>
          )}

          <div className="space-y-3 max-h-80 overflow-y-auto atelier-scroll">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-3 pb-3 border-b border-[#E7ECDC]">
                <div className="w-14 h-16 rounded-2xl bg-[#F2F4EB] border border-[#DDE3CE] overflow-hidden shrink-0">
                  <SafeImage
                    src={item.customDesign?.frontPreviewDataUrl || item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#263214] truncate">{item.name}</p>
                  <p className="text-[11px] text-[#5E684B]">
                    {item.garmentType ? `${localizeGarmentType(item.garmentType, lang)} · ` : ''}
                    {item.color
                      ? `${localizeColorLabel(item.color, lang, item.customColorHex || item.customDesign?.customColorHex)} · `
                      : ''}
                    {item.size ? `${item.size} · ` : ''}
                    {item.quantity} {trEnFr(lang, 'adet', 'pcs', 'pcs')}
                  </p>
                  {item.customDesign && (
                    <p className="text-[10px] text-[#587223] font-medium">
                      {localizeCraftMethod(item.customDesign.craftMethod, lang)}
                    </p>
                  )}
                </div>
                <span className="text-xs font-semibold text-[#263214] tabular-nums">
                  {fmt(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-xs tabular-nums">
            <div className="flex justify-between text-[#4A5438]">
              <span>{trEnFr(lang, 'Ara Toplam', 'Subtotal', 'Sous-total')}</span>
              <span>{fmt(totals.subtotal)}</span>
            </div>
            {totals.discountAmount > 0 && (
              <div className="flex justify-between text-[#435818]">
                <span>
                  {trEnFr(lang, 'İndirim', 'Discount', 'Remise')} ({appliedDiscountCode})
                </span>
                <span>-{fmt(totals.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#4A5438]">
              <span>{trEnFr(lang, 'Kargo', 'Shipping', 'Livraison')}</span>
              <span>
                {totals.shippingCost === 0
                  ? trEnFr(lang, 'Ücretsiz', 'Free', 'Offerte')
                  : fmt(totals.shippingCost)}
              </span>
            </div>
            <div className="flex justify-between text-[#5E684B]">
              <span>
                {trEnFr(lang, `Dahil KDV (%${pricing.vatRate})`, `Included VAT (${pricing.vatRate}%)`, `TVA incluse (${pricing.vatRate}%)`)}
              </span>
              <span>{fmt(totals.vatIncludedAmount)}</span>
            </div>
            <div className="pt-3 border-t border-[#DDE3CE] flex justify-between text-base font-semibold text-[#263214]">
              <span>{trEnFr(lang, 'Toplam', 'Total', 'Total')}</span>
              <span>{fmt(totals.total)}</span>
            </div>
          </div>

          <button
            type="submit"
            data-testid="checkout-submit-btn"
            disabled={submitting || items.length === 0}
            className="w-full py-3.5 rounded-full bg-[#587223] text-[#FAFBF6] text-sm font-medium hover:bg-[#435818] transition-colors shadow-sm disabled:opacity-50"
          >
            {submitting
              ? trEnFr(
                  lang,
                  'Üretim Dosyaları Hazırlanıyor & Sipariş Kaydediliyor...',
                  'Preparing Production Files & Placing Order...',
                  'Préparation des fichiers & Enregistrement...'
                )
              : trEnFr(lang, 'Siparişi Onayla ve Kaydet', 'Confirm & Place Order', 'Confirmer la commande')}
          </button>

          <div className="pt-2 space-y-1.5 text-[11px] text-[#5E684B]">
            <p className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-[#587223]" />
              <span>
                {trEnFr(
                  lang,
                  'Ön, arka ve kol tasarım dosyaları siparişinizle birlikte kaydedilir.',
                  'Front, back, and sleeve design files are saved securely with your order.',
                  'Les fichiers devant, dos et manches sont sauvegardés avec votre commande.'
                )}
              </span>
            </p>
            <p className="flex items-center gap-2">
              <Truck className="w-3.5 h-3.5 text-[#587223]" />
              <span>
                {trEnFr(
                  lang,
                  'Kargo takip numaranız gönderim sonrası Sipariş Takip ekranında görünür.',
                  'Your carrier tracking number appears on the Track Order page once dispatched.',
                  'Votre numéro de suivi apparaît sur la page Suivi dès l’expédition.'
                )}
              </span>
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
