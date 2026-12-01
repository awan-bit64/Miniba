import type {
  CraftMethod,
  Currency,
  DesignElement,
  DiscountCode,
  GarmentType,
  PricingConfig,
  TShirtColor,
  TShirtSize,
} from '../types.ts';

export interface TShirtPriceBreakdown {
  basePrice: number;
  garmentSurcharge: number;
  sizeSurcharge: number;
  craftMethodFee: number;
  frontPrintFee: number;
  backPrintFee: number;
  leftArmPrintFee: number;
  rightArmPrintFee: number;
  customColorFee: number;
  rawUnitPrice: number;
  quantityDiscountPercent: number;
  promoDiscountPercent: number;
  finalUnitPrice: number;
  lineTotal: number;
  savingsTotal: number;
}

export const DEFAULT_EXCHANGE_RATES: Record<Currency, number> = {
  TRY: 1,
  USD: 0.029,
  EUR: 0.027,
};

export function convertFromTRY(
  amountTry: number,
  currency: Currency,
  rates: Partial<Record<Currency, number>> = DEFAULT_EXCHANGE_RATES
): number {
  const rate = rates[currency] ?? DEFAULT_EXCHANGE_RATES[currency] ?? 1;
  return roundCurrency(amountTry * rate);
}

export function evaluateDesignApproval(options: {
  color: TShirtColor;
  frontElements?: DesignElement[];
  backElements?: DesignElement[];
  leftArmElements?: DesignElement[];
  rightArmElements?: DesignElement[];
}): { requiresApproval: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (options.color === 'custom') {
    reasons.push('custom_color');
  }
  const allElements = [
    ...(options.frontElements || []),
    ...(options.backElements || []),
    ...(options.leftArmElements || []),
    ...(options.rightArmElements || []),
  ];
  const hasUserUpload = allElements.some(
    (el) => el.type === 'image' && el.imageSource !== 'library'
  );
  if (hasUserUpload) {
    reasons.push('user_uploaded_design');
  }
  return {
    requiresApproval: reasons.length > 0,
    reasons,
  };
}

export function calculateCustomTShirtPrice(
  config: PricingConfig,
  options: {
    garmentType?: GarmentType;
    color: TShirtColor;
    craftMethod?: CraftMethod;
    size: TShirtSize;
    quantity: number;
    hasFrontDesign: boolean;
    hasBackDesign: boolean;
    hasLeftArmDesign?: boolean;
    hasRightArmDesign?: boolean;
  }
): TShirtPriceBreakdown {
  const qty = Math.max(1, Math.floor(options.quantity));
  const garmentType: GarmentType = options.garmentType || 'tshirt';
  const craftMethod: CraftMethod = options.craftMethod || 'pressing';

  const basePrice =
    options.color === 'white' ? config.whiteBasePrice : config.blackBasePrice;
  const garmentSurcharge = config.garmentSurcharges?.[garmentType] ?? 0;
  const sizeSurcharge = config.sizeSurcharges[options.size] ?? 0;

  const hasAnyDesign =
    options.hasFrontDesign ||
    options.hasBackDesign ||
    Boolean(options.hasLeftArmDesign) ||
    Boolean(options.hasRightArmDesign);

  const craftMethodFee = hasAnyDesign
    ? craftMethod === 'sewing'
      ? config.sewingFee ?? 180
      : config.pressingFee ?? 0
    : 0;

  const frontPrintFee = options.hasFrontDesign ? config.frontPrintFee : 0;
  const backPrintFee = options.hasBackDesign ? config.backPrintFee : 0;
  const armFee = config.armPrintFee ?? 75;
  const leftArmPrintFee = options.hasLeftArmDesign ? armFee : 0;
  const rightArmPrintFee = options.hasRightArmDesign ? armFee : 0;
  const customColorFee =
    options.color === 'custom' ? config.customColorFee ?? 120 : 0;

  const rawUnitPrice =
    basePrice +
    garmentSurcharge +
    sizeSurcharge +
    craftMethodFee +
    frontPrintFee +
    backPrintFee +
    leftArmPrintFee +
    rightArmPrintFee +
    customColorFee;

  // Highest matching quantity tier
  const matchedTier = [...config.quantityDiscounts]
    .filter((tier) => qty >= tier.minQty)
    .sort((a, b) => b.minQty - a.minQty)[0];
  const quantityDiscountPercent = matchedTier ? matchedTier.discountPercent : 0;
  const promoDiscountPercent = Math.max(0, Math.min(80, config.promoDiscountPercent || 0));

  const combinedDiscountFactor =
    (1 - quantityDiscountPercent / 100) * (1 - promoDiscountPercent / 100);
  const finalUnitPrice = roundCurrency(rawUnitPrice * combinedDiscountFactor);
  const lineTotal = roundCurrency(finalUnitPrice * qty);
  const savingsTotal = roundCurrency(rawUnitPrice * qty - lineTotal);

  return {
    basePrice,
    garmentSurcharge,
    sizeSurcharge,
    craftMethodFee,
    frontPrintFee,
    backPrintFee,
    leftArmPrintFee,
    rightArmPrintFee,
    customColorFee,
    rawUnitPrice,
    quantityDiscountPercent,
    promoDiscountPercent,
    finalUnitPrice,
    lineTotal,
    savingsTotal,
  };
}

export interface CartTotals {
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  vatIncludedAmount: number;
  total: number;
  freeShippingRemaining: number;
}

export function evaluateDiscountCode(
  subtotal: number,
  codeInput: string,
  codes: DiscountCode[]
): { valid: boolean; discountAmount: number; appliedCode?: DiscountCode; message: string } {
  const normalized = codeInput.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, discountAmount: 0, message: 'Lütfen bir indirim kodu girin.' };
  }
  const found = codes.find((c) => c.code.toUpperCase() === normalized && c.active);
  if (!found) {
    return { valid: false, discountAmount: 0, message: 'İndirim kodu geçersiz veya süresi dolmuş.' };
  }
  if (subtotal < found.minOrderAmount) {
    return {
      valid: false,
      discountAmount: 0,
      message: `Bu kod en az ${found.minOrderAmount.toLocaleString('tr-TR')} TL sepet tutarında geçerlidir.`,
    };
  }
  const discountAmount =
    found.type === 'percent'
      ? roundCurrency((subtotal * found.value) / 100)
      : Math.min(subtotal, roundCurrency(found.value));
  return {
    valid: true,
    discountAmount,
    appliedCode: found,
    message: `${found.code} uygulandı.`,
  };
}

export function calculateCartTotals(
  items: Array<{ unitPrice: number; quantity: number }>,
  config: PricingConfig,
  discountAmount = 0
): CartTotals {
  const subtotal = roundCurrency(
    items.reduce((sum, item) => sum + item.unitPrice * Math.max(1, item.quantity), 0)
  );
  const safeDiscount = Math.min(subtotal, Math.max(0, roundCurrency(discountAmount)));
  const discountedSubtotal = roundCurrency(subtotal - safeDiscount);
  const shippingCost =
    discountedSubtotal === 0 || discountedSubtotal >= config.freeShippingThreshold
      ? 0
      : config.shippingFee;
  const total = roundCurrency(discountedSubtotal + shippingCost);
  const vatIncludedAmount = roundCurrency(
    discountedSubtotal - discountedSubtotal / (1 + (config.vatRate || 10) / 100)
  );
  const freeShippingRemaining = Math.max(
    0,
    roundCurrency(config.freeShippingThreshold - discountedSubtotal)
  );

  return {
    subtotal,
    discountAmount: safeDiscount,
    shippingCost,
    vatIncludedAmount,
    total,
    freeShippingRemaining,
  };
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
