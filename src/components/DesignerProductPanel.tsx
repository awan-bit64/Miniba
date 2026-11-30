import { useRef } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  Minus,
  Plus,
  Scissors,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import type {
  CraftMethod,
  Currency,
  GarmentType,
  Language,
  PricingConfig,
  TShirtColor,
  TShirtSize,
} from '../types';
import type { TShirtPriceBreakdown } from '../utils/pricing';
import { GARMENT_COLOR_HEX, isDarkColorHex } from '../constants/assets';
import {
  formatPrice,
  localizeColorLabel,
  localizeCraftMethod,
  localizeGarmentType,
  trEnFr,
} from '../i18n/translations';

interface DesignerProductPanelProps {
  lang: Language;
  currency: Currency;
  pricing: PricingConfig;
  designName: string;
  onChangeDesignName: (name: string) => void;
  garmentType: GarmentType;
  onChangeGarmentType: (g: GarmentType) => void;
  color: TShirtColor;
  customColorHex: string;
  onChangeColor: (c: TShirtColor) => void;
  onChangeCustomColorHex: (hex: string) => void;
  craftMethod: CraftMethod;
  onChangeCraftMethod: (m: CraftMethod) => void;
  size: TShirtSize;
  onChangeSize: (s: TShirtSize) => void;
  quantity: number;
  onChangeQuantity: (q: number) => void;
  counts: { front: number; back: number; leftArm: number; rightArm: number };
  priceBreakdown: TShirtPriceBreakdown;
  approvalCheck: { requiresApproval: boolean; reasons: string[] };
  savingToCart: boolean;
  exportingPng: boolean;
  canExportCurrentSide: boolean;
  editingCartItemId?: string | null;
  onSaveToCart: () => void;
  onCancelEdit?: () => void;
  onDownloadPng: () => void;
}

const PRESET_COLORS: Array<{ id: Exclude<TShirtColor, 'custom'>; hex: string }> = [
  { id: 'white', hex: GARMENT_COLOR_HEX.white },
  { id: 'black', hex: GARMENT_COLOR_HEX.black },
  { id: 'sea-blue', hex: GARMENT_COLOR_HEX['sea-blue'] },
  { id: 'red', hex: GARMENT_COLOR_HEX.red },
];

export function DesignerProductPanel({
  lang,
  currency,
  pricing,
  designName,
  onChangeDesignName,
  garmentType,
  onChangeGarmentType,
  color,
  customColorHex,
  onChangeColor,
  onChangeCustomColorHex,
  craftMethod,
  onChangeCraftMethod,
  size,
  onChangeSize,
  quantity,
  onChangeQuantity,
  counts,
  priceBreakdown,
  approvalCheck,
  savingToCart,
  exportingPng,
  canExportCurrentSide,
  editingCartItemId,
  onSaveToCart,
  onCancelEdit,
  onDownloadPng,
}: DesignerProductPanelProps) {
  const customColorInputRef = useRef<HTMLInputElement | null>(null);
  const fmt = (tryAmt: number) => formatPrice(tryAmt, currency, lang, pricing.exchangeRates);

  return (
    <div className="space-y-5">
      {/* Design Name Pill Input */}
      <div>
        <label
          htmlFor="design-title-input"
          className="block text-[11px] font-medium text-[#5E684B] mb-1.5 pl-1"
        >
          {trEnFr(lang, 'Tasarım Adı', 'Design Name', 'Nom de la création')}
        </label>
        <input
          id="design-title-input"
          type="text"
          value={designName}
          onChange={(e) => onChangeDesignName(e.target.value)}
          className="w-full px-4 py-2.5 rounded-full bg-[#FAFBF6] border border-[#D4DCC1] text-xs font-medium text-[#222916] focus:outline-none focus:border-[#587223] focus:bg-white transition-colors"
        />
      </div>

      {/* Garment Style: Sculpted Capsule Segmented Control */}
      <div>
        <span className="block text-xs font-semibold text-[#263214] mb-2 pl-1">
          {trEnFr(lang, 'Ürün Modeli', 'Garment Style', 'Modèle de vêtement')}
        </span>
        <div className="p-1 rounded-full bg-[#EEF2E3] border border-[#DCE3CA] grid grid-cols-3 gap-1">
          {(['tshirt', 'sweatshirt', 'hoodie'] as GarmentType[]).map((g) => {
            const delta = pricing.garmentSurcharges?.[g] ?? 0;
            const active = garmentType === g;
            return (
              <button
                key={g}
                type="button"
                data-testid={`garment-btn-${g}`}
                onClick={() => onChangeGarmentType(g)}
                className={`py-2 px-2 rounded-full text-center transition-all ${
                  active
                    ? 'bg-[#587223] text-[#FAFBF6] shadow-sm'
                    : 'text-[#394524] hover:bg-white/70'
                }`}
              >
                <span className="block text-[11px] font-semibold leading-tight">
                  {g === 'tshirt'
                    ? trEnFr(lang, 'Tişört', 'T-Shirt', 'T-Shirt')
                    : g === 'sweatshirt'
                      ? trEnFr(lang, 'Sweat', 'Sweatshirt', 'Sweat')
                      : trEnFr(lang, 'Hoodie', 'Hoodie', 'Hoodie')}
                </span>
                <span
                  className={`block text-[10px] mt-0.5 tabular-nums ${
                    active ? 'text-[#E3EACA]' : 'text-[#5E684B]'
                  }`}
                >
                  {delta > 0 ? `+${fmt(delta)}` : trEnFr(lang, 'Baz', 'Base', 'Base')}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Craft Method: Botanical Leaf Cards (Pressing vs. Sewing) */}
      <div>
        <span className="block text-xs font-semibold text-[#263214] mb-2 pl-1">
          {trEnFr(lang, 'Uygulama Tekniği', 'Craft Method', 'Technique')}
        </span>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            data-testid="craft-btn-pressing"
            onClick={() => onChangeCraftMethod('pressing')}
            className={`p-3 shape-leaf border text-left transition-all ${
              craftMethod === 'pressing'
                ? 'border-[#587223] bg-[#F2F6E7] text-[#263214] shadow-sm'
                : 'border-[#DCE3CA] bg-white text-[#4A5438] hover:border-[#8AA159]'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <span className="w-6 h-6 rounded-full bg-[#E6EDD3] text-[#587223] flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                </span>
                <span>{trEnFr(lang, 'Pres Baskı', 'Pressing', 'Pressage')}</span>
              </span>
              {craftMethod === 'pressing' && (
                <span className="w-5 h-5 rounded-full bg-[#587223] text-white flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3" />
                </span>
              )}
            </div>
            <span className="block text-[10px] text-[#5E684B] mt-2 leading-snug tabular-nums">
              +{fmt(pricing.pressingFee ?? 40)} ·{' '}
              {trEnFr(lang, 'Pürüzsüz transfer', 'Smooth heat press', 'Transfert à chaud')}
            </span>
          </button>

          <button
            type="button"
            data-testid="craft-btn-sewing"
            onClick={() => onChangeCraftMethod('sewing')}
            className={`p-3 shape-leaf border text-left transition-all ${
              craftMethod === 'sewing'
                ? 'border-[#587223] bg-[#F2F6E7] text-[#263214] shadow-sm'
                : 'border-[#DCE3CA] bg-white text-[#4A5438] hover:border-[#8AA159]'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <span className="w-6 h-6 rounded-full bg-[#E6EDD3] text-[#587223] flex items-center justify-center shrink-0">
                  <Scissors className="w-3.5 h-3.5" />
                </span>
                <span>{trEnFr(lang, 'Dikiş / Nakış', 'Sewing', 'Couture')}</span>
              </span>
              {craftMethod === 'sewing' && (
                <span className="w-5 h-5 rounded-full bg-[#587223] text-white flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3" />
                </span>
              )}
            </div>
            <span className="block text-[10px] text-[#5E684B] mt-2 leading-snug tabular-nums">
              +{fmt(pricing.sewingFee ?? 190)} ·{' '}
              {trEnFr(lang, 'İplik nakış işleme', 'Stitched embroidery', 'Broderie cousue')}
            </span>
          </button>
        </div>
      </div>

      {/* Garment Color: Tactile Circular Medallions (Zero Rectangular Swatches!) */}
      <div>
        <div className="flex items-center justify-between mb-2.5 pl-1">
          <span className="text-xs font-semibold text-[#263214]">
            {trEnFr(lang, 'Kumaş Rengi', 'Fabric Color', 'Couleur du tissu')}
          </span>
          <span className="text-[11px] font-medium text-[#587223] bg-[#EEF2E3] px-2.5 py-0.5 rounded-full">
            {localizeColorLabel(color, lang, customColorHex)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 px-1">
          {PRESET_COLORS.map((preset) => {
            const active = color === preset.id;
            const dark = isDarkColorHex(preset.hex);
            return (
              <button
                key={preset.id}
                type="button"
                data-testid={`color-btn-${preset.id}`}
                aria-label={localizeColorLabel(preset.id, lang)}
                title={localizeColorLabel(preset.id, lang)}
                onClick={() => onChangeColor(preset.id)}
                className={`relative w-11 h-11 rounded-full transition-all flex items-center justify-center border ${
                  active
                    ? 'ring-2 ring-[#587223] ring-offset-2 border-[#587223] scale-105 shadow-sm'
                    : 'border-[#C6CFAF] hover:scale-105'
                }`}
                style={{ backgroundColor: preset.hex }}
              >
                {active && (
                  <Check
                    className={`w-4 h-4 ${dark ? 'text-[#FAFBF6]' : 'text-[#263214]'}`}
                    strokeWidth={2.4}
                  />
                )}
              </button>
            );
          })}

          {/* Conic Rainbow Circular Medallion for Any Custom Color */}
          <div className="relative">
            <input
              ref={customColorInputRef}
              type="color"
              aria-label={trEnFr(
                lang,
                'Özel kumaş rengi seç',
                'Pick custom garment color',
                'Choisir une couleur sur mesure'
              )}
              value={customColorHex}
              onChange={(e) => {
                onChangeCustomColorHex(e.target.value);
                onChangeColor('custom');
              }}
              className="sr-only"
            />
            <button
              type="button"
              data-testid="color-btn-custom"
              aria-label={trEnFr(lang, 'Özel Renk Seç', 'Any Custom Color', 'Couleur Sur Mesure')}
              title={trEnFr(lang, 'İstediğin Özel Rengi Seç', 'Pick any custom color', 'Couleur sur mesure')}
              onClick={() => {
                onChangeColor('custom');
                customColorInputRef.current?.click();
              }}
              className={`relative w-11 h-11 rounded-full transition-all flex items-center justify-center border ${
                color === 'custom'
                  ? 'ring-2 ring-[#587223] ring-offset-2 border-[#587223] scale-105 shadow-sm'
                  : 'border-[#C6CFAF] hover:scale-105'
              }`}
              style={{
                background:
                  color === 'custom'
                    ? customColorHex
                    : 'conic-gradient(from 0deg, #E87D72, #E6BE6C, #7AB56B, #4F94B8, #8E7CC3, #E87D72)',
              }}
            >
              {color === 'custom' ? (
                <Check
                  className={`w-4 h-4 ${isDarkColorHex(customColorHex) ? 'text-white' : 'text-[#263214]'}`}
                  strokeWidth={2.4}
                />
              ) : (
                <Plus className="w-4 h-4 text-white drop-shadow" strokeWidth={2.5} />
              )}
            </button>
          </div>
        </div>

        {/* Soft pill note for custom color */}
        <div className="mt-2.5 flex items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-[#FAFBF6] border border-[#E3E9D5]">
          <p className="text-[10px] text-[#5E684B] leading-snug">
            {trEnFr(
              lang,
              `Gökkuşağı daireden özel renk (+${fmt(pricing.customColorFee ?? 120)}) seçebilirsiniz — atölye onayına gönderilir.`,
              `Tap the rainbow circle for any custom shade (+${fmt(pricing.customColorFee ?? 120)}) — reviewed by our atelier.`,
              `Touchez le cercle arc-en-ciel pour une teinte sur mesure (+${fmt(pricing.customColorFee ?? 120)}).`
            )}
          </p>
          {color === 'custom' && (
            <button
              type="button"
              onClick={() => customColorInputRef.current?.click()}
              className="px-2.5 py-1 rounded-full bg-white border border-[#C6CFAF] text-[10px] font-mono uppercase text-[#263214] shrink-0 hover:border-[#587223]"
            >
              {customColorHex}
            </button>
          )}
        </div>
      </div>

      {/* Size Selector: Circular Sewn-Button Medallions */}
      <div>
        <span className="block text-xs font-semibold text-[#263214] mb-2 pl-1">
          {trEnFr(lang, 'Beden', 'Size', 'Taille')}
        </span>
        <div className="flex items-center justify-between gap-1.5">
          {pricing.availableSizes.map((s) => {
            const active = size === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => onChangeSize(s)}
                className={`w-11 h-11 rounded-full text-xs font-semibold border transition-all flex items-center justify-center ${
                  active
                    ? 'bg-[#587223] text-[#FAFBF6] border-[#587223] shadow-sm scale-105'
                    : 'bg-white text-[#222916] border-[#D4DCC1] hover:border-[#587223] hover:bg-[#F6F8F0]'
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quantity Capsule Stepper */}
      <div>
        <div className="flex items-center justify-between mb-2 pl-1">
          <span className="text-xs font-semibold text-[#263214]">
            {trEnFr(lang, 'Adet', 'Quantity', 'Quantité')}
          </span>
          {pricing.quantityDiscounts[0] && (
            <span className="text-[11px] text-[#587223] font-medium bg-[#EEF2E3] px-2.5 py-0.5 rounded-full">
              {trEnFr(
                lang,
                `${pricing.quantityDiscounts[0].minQty}+ adette %${pricing.quantityDiscounts[0].discountPercent} indirim`,
                `${pricing.quantityDiscounts[0].discountPercent}% off ${pricing.quantityDiscounts[0].minQty}+`,
                `-${pricing.quantityDiscounts[0].discountPercent}% dès ${pricing.quantityDiscounts[0].minQty}`
              )}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between p-1 rounded-full border border-[#D4DCC1] bg-[#FAFBF6]">
          <button
            type="button"
            onClick={() => onChangeQuantity(Math.max(1, quantity - 1))}
            aria-label={trEnFr(lang, 'Adedi azalt', 'Decrease quantity', 'Diminuer la quantité')}
            className="w-9 h-9 rounded-full bg-white border border-[#E3E9D5] flex items-center justify-center text-[#263214] hover:border-[#587223] transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="text-sm font-mono tabular-nums font-semibold text-[#263214]">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => onChangeQuantity(Math.min(100, quantity + 1))}
            aria-label={trEnFr(lang, 'Adedi artır', 'Increase quantity', 'Augmenter la quantité')}
            className="w-9 h-9 rounded-full bg-white border border-[#E3E9D5] flex items-center justify-center text-[#263214] hover:border-[#587223] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Atelier Approval Banner */}
      {approvalCheck.requiresApproval && (
        <div
          data-testid="atelier-approval-notice"
          className="p-3.5 rounded-[22px] bg-amber-50/90 border border-amber-300/80 text-amber-950 text-[11px] space-y-1"
        >
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span>
              {trEnFr(
                lang,
                'Özel Tasarım — Atölye Onayı Gerekli',
                'Custom Design — Sent for Atelier Approval',
                'Création Sur Mesure — Validation Atelier'
              )}
            </span>
          </div>
          <p className="leading-relaxed text-amber-900">
            {trEnFr(
              lang,
              'Kendi görseliniz veya özel renk tercihiniz sipariş sonrası ekibimizce onaylanıp üretime alınır. Onaylanmayan tasarımlarda cashback / iade anında yapılır.',
              'Your uploaded design and/or custom color choice will be reviewed by our atelier before production. If a design is not approved, your cashback is instant.',
              'Votre visuel personnel et/ou couleur sur mesure sera validé avant fabrication. En cas de non-approbation, le cashback est instantané.'
            )}
          </p>
        </div>
      )}

      {/* Live Price Breakdown Card (Soft Organic Rounded Shell) */}
      <div className="p-4 rounded-[26px] bg-[#FAFBF6] border border-[#DDE3CE] space-y-2 text-xs tabular-nums">
        <div className="flex justify-between text-[#4A5438]">
          <span>
            {localizeGarmentType(garmentType, lang)} ({localizeColorLabel(color, lang)})
          </span>
          <span>{fmt(priceBreakdown.basePrice + priceBreakdown.garmentSurcharge)}</span>
        </div>
        {priceBreakdown.customColorFee > 0 && (
          <div className="flex justify-between text-[#4A5438]">
            <span>
              {trEnFr(lang, 'Özel renk boyama', 'Custom color shade', 'Teinte sur mesure')}
            </span>
            <span>+{fmt(priceBreakdown.customColorFee)}</span>
          </div>
        )}
        {priceBreakdown.craftMethodFee > 0 && (
          <div className="flex justify-between text-[#4A5438]">
            <span>{localizeCraftMethod(craftMethod, lang)}</span>
            <span>+{fmt(priceBreakdown.craftMethodFee)}</span>
          </div>
        )}
        {priceBreakdown.sizeSurcharge > 0 && (
          <div className="flex justify-between text-[#4A5438]">
            <span>
              {trEnFr(lang, `Beden farkı (${size})`, `Size surcharge (${size})`, `Taille (${size})`)}
            </span>
            <span>+{fmt(priceBreakdown.sizeSurcharge)}</span>
          </div>
        )}
        {priceBreakdown.frontPrintFee > 0 && (
          <div className="flex justify-between text-[#4A5438]">
            <span>
              {trEnFr(lang, `Ön alan (${counts.front})`, `Front (${counts.front})`, `Devant (${counts.front})`)}
            </span>
            <span>+{fmt(priceBreakdown.frontPrintFee)}</span>
          </div>
        )}
        {priceBreakdown.backPrintFee > 0 && (
          <div className="flex justify-between text-[#4A5438]">
            <span>
              {trEnFr(lang, `Arka alan (${counts.back})`, `Back (${counts.back})`, `Dos (${counts.back})`)}
            </span>
            <span>+{fmt(priceBreakdown.backPrintFee)}</span>
          </div>
        )}
        {priceBreakdown.leftArmPrintFee > 0 && (
          <div className="flex justify-between text-[#4A5438]">
            <span>
              {trEnFr(lang, `Sol kol (${counts.leftArm})`, `Left arm (${counts.leftArm})`, `Manche G (${counts.leftArm})`)}
            </span>
            <span>+{fmt(priceBreakdown.leftArmPrintFee)}</span>
          </div>
        )}
        {priceBreakdown.rightArmPrintFee > 0 && (
          <div className="flex justify-between text-[#4A5438]">
            <span>
              {trEnFr(lang, `Sağ kol (${counts.rightArm})`, `Right arm (${counts.rightArm})`, `Manche D (${counts.rightArm})`)}
            </span>
            <span>+{fmt(priceBreakdown.rightArmPrintFee)}</span>
          </div>
        )}
        {priceBreakdown.quantityDiscountPercent > 0 && (
          <div className="flex justify-between text-[#435818] font-medium">
            <span>
              {trEnFr(
                lang,
                `Çoklu adet indirimi (%${priceBreakdown.quantityDiscountPercent})`,
                `Multi-piece discount (${priceBreakdown.quantityDiscountPercent}%)`,
                `Remise quantité (-${priceBreakdown.quantityDiscountPercent}%)`
              )}
            </span>
            <span>-{fmt(priceBreakdown.savingsTotal)}</span>
          </div>
        )}
        <div className="pt-2.5 mt-1 border-t border-[#D4DCC1] flex items-baseline justify-between">
          <span className="font-semibold text-[#263214]">
            {trEnFr(lang, `Toplam (${quantity} adet)`, `Total (${quantity} pcs)`, `Total (${quantity} pcs)`)}
          </span>
          <span data-testid="designer-live-total" className="text-lg font-semibold text-[#263214]">
            {fmt(priceBreakdown.lineTotal)}
          </span>
        </div>
        <p className="text-[10px] text-[#5E684B]">
          {trEnFr(
            lang,
            `Baskı / İşleme: ${pricing.printAreaCm.width} × ${pricing.printAreaCm.height} cm · ${pricing.targetDpi} DPI`,
            `Craft area: ${pricing.printAreaCm.width} × ${pricing.printAreaCm.height} cm · ${pricing.targetDpi} DPI`,
            `Zone : ${pricing.printAreaCm.width} × ${pricing.printAreaCm.height} cm · ${pricing.targetDpi} DPI`
          )}
        </p>
      </div>

      {/* Primary Sculpted Capsule CTAs */}
      <div className="space-y-2.5">
        <button
          type="button"
          data-testid="designer-add-to-cart"
          disabled={savingToCart}
          onClick={onSaveToCart}
          className="w-full py-3.5 px-5 rounded-full bg-[#587223] text-[#FAFBF6] text-sm font-medium hover:bg-[#435818] transition-all shadow-sm inline-flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>
            {savingToCart
              ? trEnFr(lang, 'Tasarım Kaydediliyor...', 'Saving Design...', 'Enregistrement...')
              : editingCartItemId
                ? trEnFr(lang, 'Sepetteki Tasarımı Güncelle', 'Update Design in Bag', 'Mettre à jour')
                : trEnFr(lang, 'Sepete Ekle', 'Add to Bag', 'Ajouter au panier')}
          </span>
        </button>

        {editingCartItemId && onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="w-full py-2 rounded-full text-xs text-[#5E684B] hover:text-[#263214] hover:bg-[#F2F4EB] transition-colors"
          >
            {trEnFr(lang, 'Düzenlemeyi İptal Et', 'Cancel Editing', 'Annuler la modification')}
          </button>
        )}

        <button
          type="button"
          disabled={exportingPng || !canExportCurrentSide}
          onClick={onDownloadPng}
          className="w-full py-2.5 px-4 rounded-full border border-[#D4DCC1] bg-white text-[#263214] text-xs font-medium hover:border-[#587223] hover:bg-[#FAFBF6] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-40"
        >
          <Download className="w-3.5 h-3.5" />
          <span>
            {exportingPng
              ? trEnFr(lang, 'PNG Oluşturuluyor...', 'Exporting PNG...', 'Exportation PNG...')
              : trEnFr(
                  lang,
                  `Üretim Dosyası İndir (${pricing.targetDpi} DPI PNG)`,
                  `Download Production PNG (${pricing.targetDpi} DPI)`,
                  `Télécharger PNG (${pricing.targetDpi} DPI)`
                )}
          </span>
        </button>
      </div>
    </div>
  );
}
