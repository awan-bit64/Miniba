import { useState } from 'react';
import { AlertTriangle, Edit3, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import type { CartItem, Currency, DiscountCode, Language, PricingConfig } from '../types';
import { calculateCartTotals, evaluateDiscountCode } from '../utils/pricing';
import {
  formatPrice,
  localizeColorLabel,
  localizeCraftMethod,
  localizeGarmentType,
  trEnFr,
} from '../i18n/translations';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  pricing: PricingConfig;
  discounts: DiscountCode[];
  appliedDiscountCode: string;
  lang: Language;
  currency: Currency;
  onApplyDiscountCode: (code: string) => void;
  onClose: () => void;
  onUpdateQty: (itemId: string, quantity: number) => void;
  onRemoveItem: (itemId: string) => void;
  onEditCustomDesign: (item: CartItem) => void;
  onProceedCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  pricing,
  discounts,
  appliedDiscountCode,
  lang,
  currency,
  onApplyDiscountCode,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onEditCustomDesign,
  onProceedCheckout,
}: CartDrawerProps) {
  const [couponInput, setCouponInput] = useState(appliedDiscountCode);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);

  if (!open) return null;

  const fmt = (tryAmt: number) => formatPrice(tryAmt, currency, lang, pricing.exchangeRates);
  const rawSubtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const discountEval = appliedDiscountCode
    ? evaluateDiscountCode(rawSubtotal, appliedDiscountCode, discounts)
    : { valid: false, discountAmount: 0, message: '' };
  const totals = calculateCartTotals(
    items,
    pricing,
    discountEval.valid ? discountEval.discountAmount : 0
  );

  function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = evaluateDiscountCode(rawSubtotal, couponInput, discounts);
    setCouponMessage(
      res.valid && res.appliedCode
        ? trEnFr(
            lang,
            `${res.appliedCode.code} uygulandı.`,
            `Discount code ${res.appliedCode.code} applied.`,
            `Code promo ${res.appliedCode.code} appliqué.`
          )
        : trEnFr(
            lang,
            res.message,
            'Discount code is invalid or minimum order amount not met.',
            'Code invalide ou montant minimum non atteint.'
          )
    );
    if (res.valid && res.appliedCode) {
      onApplyDiscountCode(res.appliedCode.code);
    } else {
      onApplyDiscountCode('');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#222916]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={trEnFr(lang, 'Alışveriş sepeti', 'Shopping bag', 'Panier')}
    >
      <div className="w-full max-w-md bg-[#FAFBF6] h-full flex flex-col border-l border-[#DDE3CE] shadow-2xl rounded-l-[32px] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-[#DDE3CE] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-[#EEF3E2] text-[#587223] flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </span>
            <h2 className="font-editorial text-2xl text-[#263214]">
              {trEnFr(lang, 'Alışveriş Sepeti', 'Shopping Bag', 'Panier')} (
              {items.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={trEnFr(lang, 'Sepeti kapat', 'Close bag', 'Fermer le panier')}
            className="w-9 h-9 rounded-full bg-[#F2F4EB] text-[#5E684B] hover:bg-[#587223] hover:text-white transition-colors flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Free Shipping Bar */}
        {items.length > 0 && (
          <div className="px-6 py-2.5 bg-[#F2F4EB] border-b border-[#DDE3CE] text-xs text-[#4A5438]">
            {totals.freeShippingRemaining === 0 ? (
              <span className="font-medium text-[#263214]">
                {trEnFr(
                  lang,
                  'Siparişiniz ücretsiz kargo limitine ulaştı.',
                  'Your order qualifies for complimentary shipping.',
                  'Votre commande bénéficie de la livraison offerte.'
                )}
              </span>
            ) : (
              <span>
                {trEnFr(
                  lang,
                  `Ücretsiz kargo için ${fmt(totals.freeShippingRemaining)} daha ekleyin.`,
                  `Add ${fmt(totals.freeShippingRemaining)} more for complimentary shipping.`,
                  `Ajoutez ${fmt(totals.freeShippingRemaining)} pour la livraison offerte.`
                )}
              </span>
            )}
          </div>
        )}

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 atelier-scroll">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="font-editorial text-2xl text-[#263214]">
                {trEnFr(lang, 'Sepetiniz şu an boş.', 'Your bag is currently empty.', 'Votre panier est vide.')}
              </p>
              <p className="text-xs text-[#5E684B]">
                {trEnFr(
                  lang,
                  'Miniba Bebek ürünlerini inceleyin veya kendi tişört, sweatshirt ya da hoodie tasarımınızı oluşturun.',
                  'Explore the Miniba Baby collection or design your own T-shirt, sweatshirt, or hoodie.',
                  'Découvrez Miniba Bébé ou créez votre T-shirt, sweat ou hoodie personnalisé.'
                )}
              </p>
            </div>
          ) : (
            items.map((item) => {
              const cd = item.customDesign;
              const armCount = (cd?.leftArmElements?.length || 0) + (cd?.rightArmElements?.length || 0);
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-[24px] bg-white border border-[#DDE3CE] flex gap-4 shadow-[0_2px_10px_rgba(34,41,22,0.03)]"
                >
                  <div className="w-20 shrink-0 space-y-1.5">
                    <div className="aspect-[3/4] rounded-2xl bg-[#F2F4EB] border border-[#E7ECDC] overflow-hidden">
                      <SafeImage
                        src={cd?.frontPreviewDataUrl || item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {cd?.backPreviewDataUrl && (
                      <div className="aspect-[3/4] rounded-2xl bg-[#F2F4EB] border border-[#E7ECDC] overflow-hidden">
                        <SafeImage
                          src={cd.backPreviewDataUrl}
                          alt={`${item.name} back`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#263214] leading-snug font-sans">
                          {item.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="p-1 text-[#5E684B] hover:text-red-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-[#5E684B] mt-1 leading-relaxed">
                        {item.garmentType ? `${localizeGarmentType(item.garmentType, lang)} · ` : ''}
                        {item.color
                          ? `${localizeColorLabel(item.color, lang, item.customColorHex || cd?.customColorHex)} · `
                          : ''}
                        {item.size ? `${trEnFr(lang, 'Beden', 'Size', 'Taille')}: ${item.size}` : ''}
                      </p>
                      {cd && (
                        <p className="text-[11px] text-[#587223] font-medium mt-0.5">
                          {localizeCraftMethod(cd.craftMethod, lang)}
                          {` · ${trEnFr(lang, 'Ön', 'Front', 'Devant')}: ${cd.frontElements.length} / ${trEnFr(lang, 'Arka', 'Back', 'Dos')}: ${cd.backElements.length}`}
                          {armCount > 0 ? ` / ${trEnFr(lang, 'Kol', 'Arms', 'Manches')}: ${armCount}` : ''}
                        </p>
                      )}
                      {cd?.requiresApproval && (
                        <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                          <AlertTriangle className="w-3 h-3 text-amber-700 shrink-0" />
                          <span>
                            {trEnFr(
                              lang,
                              'Özel Tasarım — Atölye Onayına Gönderilecek',
                              'Custom Design — Pending Atelier Approval',
                              'Sur Mesure — Validation Atelier Requise'
                            )}
                          </span>
                        </p>
                      )}

                      {item.kind === 'custom-tshirt' && cd && (
                        <div>
                          <button
                            type="button"
                            onClick={() => onEditCustomDesign(item)}
                            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#587223] underline underline-offset-2 hover:text-[#263214]"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>{trEnFr(lang, 'Tasarımı Düzenle', 'Edit Design', 'Modifier la création')}</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 mt-3 border-t border-[#E7ECDC] flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-[#D4DCC1] bg-[#FAFBF6] p-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, Math.max(1, item.quantity - 1))}
                          aria-label="Decrease"
                          className="w-7 h-7 rounded-full hover:bg-white flex items-center justify-center"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-mono tabular-nums font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                          aria-label="Increase"
                          className="w-7 h-7 rounded-full hover:bg-white flex items-center justify-center"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-[#263214] tabular-nums">
                        {fmt(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Totals & Checkout */}
        {items.length > 0 && (
          <div className="p-6 bg-white border-t border-[#DDE3CE] space-y-4">
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-[#5E684B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder={trEnFr(
                    lang,
                    'İndirim kodu (örn: HOSGELDIN10)',
                    'Discount code (e.g. HOSGELDIN10)',
                    'Code promo (ex: HOSGELDIN10)'
                  )}
                  className="w-full pl-9 pr-4 py-2 rounded-full border border-[#D4DCC1] bg-[#FAFBF6] text-xs uppercase focus:outline-none focus:border-[#587223] focus:bg-white"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-full border border-[#587223] text-xs font-medium text-[#263214] hover:bg-[#F2F4EB] transition-colors"
              >
                {trEnFr(lang, 'Uygula', 'Apply', 'Appliquer')}
              </button>
            </form>
            {couponMessage && <p className="text-[11px] text-[#4A5438]">{couponMessage}</p>}

            <div className="space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between text-[#4A5438]">
                <span>{trEnFr(lang, 'Ara Toplam', 'Subtotal', 'Sous-total')}</span>
                <span>{fmt(totals.subtotal)}</span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-[#435818] font-medium">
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
              <div className="pt-2 border-t border-[#E7ECDC] flex justify-between text-sm font-semibold text-[#263214]">
                <span>{trEnFr(lang, 'Genel Toplam', 'Total (VAT Included)', 'Total TTC')}</span>
                <span>{fmt(totals.total)}</span>
              </div>
            </div>

            <button
              type="button"
              data-testid="cart-proceed-checkout"
              onClick={onProceedCheckout}
              className="w-full py-3.5 rounded-full bg-[#587223] text-[#FAFBF6] text-sm font-medium hover:bg-[#435818] transition-colors shadow-sm"
            >
              {trEnFr(lang, 'Siparişi Tamamla', 'Proceed to Checkout', 'Passer la commande')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
