import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCustomTShirtPrice,
  calculateCartTotals,
  convertFromTRY,
  evaluateDesignApproval,
  evaluateDiscountCode,
} from './pricing';
import type { DiscountCode, PricingConfig } from '../types';

const sampleConfig: PricingConfig = {
  whiteBasePrice: 490,
  blackBasePrice: 520,
  garmentSurcharges: {
    tshirt: 0,
    sweatshirt: 320,
    hoodie: 460,
  },
  sizeSurcharges: { S: 0, M: 0, L: 0, XL: 25, XXL: 50 },
  frontPrintFee: 110,
  backPrintFee: 140,
  armPrintFee: 75,
  pressingFee: 40,
  sewingFee: 190,
  customColorFee: 120,
  exchangeRates: { TRY: 1, USD: 0.03, EUR: 0.025 },
  quantityDiscounts: [
    { minQty: 3, discountPercent: 10 },
    { minQty: 10, discountPercent: 20 },
  ],
  promoDiscountPercent: 0,
  vatRate: 10,
  shippingFee: 79,
  freeShippingThreshold: 1500,
  availableSizes: ['S', 'M', 'L', 'XL', 'XXL'],
  printAreaCm: { width: 30, height: 40 },
  targetDpi: 300,
  isPlaceholderPricing: true,
};

const sampleCodes: DiscountCode[] = [
  {
    code: 'HOSGELDIN10',
    type: 'percent',
    value: 10,
    minOrderAmount: 500,
    active: true,
    description: '%10 indirim',
  },
  {
    code: 'ATELIER100',
    type: 'fixed',
    value: 100,
    minOrderAmount: 1000,
    active: true,
    description: '100 TL indirim',
  },
];

test('calculates white single-side custom T-shirt price with pressing accurately', () => {
  const res = calculateCustomTShirtPrice(sampleConfig, {
    garmentType: 'tshirt',
    color: 'white',
    craftMethod: 'pressing',
    size: 'M',
    quantity: 1,
    hasFrontDesign: true,
    hasBackDesign: false,
  });
  assert.equal(res.basePrice, 490);
  assert.equal(res.garmentSurcharge, 0);
  assert.equal(res.craftMethodFee, 40);
  assert.equal(res.frontPrintFee, 110);
  assert.equal(res.backPrintFee, 0);
  assert.equal(res.finalUnitPrice, 640);
  assert.equal(res.lineTotal, 640);
});

test('calculates sewing hoodie with sleeve prints, custom color surcharge, and quantity discount', () => {
  const res = calculateCustomTShirtPrice(sampleConfig, {
    garmentType: 'hoodie',
    color: 'custom',
    craftMethod: 'sewing',
    size: 'XXL',
    quantity: 4,
    hasFrontDesign: true,
    hasBackDesign: true,
    hasLeftArmDesign: true,
    hasRightArmDesign: false,
  });
  // base(520) + hoodie(460) + XXL(50) + sewing(190) + front(110) + back(140) + leftArm(75) + customColor(120) = 1665
  // 10% quantity discount => 1498.5; * 4 = 5994
  assert.equal(res.rawUnitPrice, 1665);
  assert.equal(res.craftMethodFee, 190);
  assert.equal(res.leftArmPrintFee, 75);
  assert.equal(res.rightArmPrintFee, 0);
  assert.equal(res.customColorFee, 120);
  assert.equal(res.quantityDiscountPercent, 10);
  assert.equal(res.finalUnitPrice, 1498.5);
  assert.equal(res.lineTotal, 5994);
});

test('evaluates atelier approval requirement for custom colors and user uploads vs atelier library pictures', () => {
  const libraryOnly = evaluateDesignApproval({
    color: 'sea-blue',
    frontElements: [
      {
        id: '1',
        type: 'image',
        imageSource: 'library',
        x: 50,
        y: 50,
        width: 40,
        height: 40,
        rotation: 0,
        zIndex: 1,
      },
    ],
  });
  assert.equal(libraryOnly.requiresApproval, false);
  assert.deepEqual(libraryOnly.reasons, []);

  const userUploadAndCustomColor = evaluateDesignApproval({
    color: 'custom',
    leftArmElements: [
      {
        id: '2',
        type: 'image',
        imageSource: 'upload',
        x: 50,
        y: 50,
        width: 40,
        height: 40,
        rotation: 0,
        zIndex: 1,
      },
    ],
  });
  assert.equal(userUploadAndCustomColor.requiresApproval, true);
  assert.deepEqual(userUploadAndCustomColor.reasons, ['custom_color', 'user_uploaded_design']);
});

test('converts TRY amounts to USD and EUR cleanly', () => {
  assert.equal(convertFromTRY(1000, 'TRY', sampleConfig.exchangeRates), 1000);
  assert.equal(convertFromTRY(1000, 'USD', sampleConfig.exchangeRates), 30);
  assert.equal(convertFromTRY(1000, 'EUR', sampleConfig.exchangeRates), 25);
});

test('evaluates discount codes and minimum order thresholds', () => {
  const belowMin = evaluateDiscountCode(400, 'HOSGELDIN10', sampleCodes);
  assert.equal(belowMin.valid, false);
  assert.equal(belowMin.discountAmount, 0);

  const validPct = evaluateDiscountCode(1200, 'hosgeldin10', sampleCodes);
  assert.equal(validPct.valid, true);
  assert.equal(validPct.discountAmount, 120);

  const validFixed = evaluateDiscountCode(1500, 'ATELIER100', sampleCodes);
  assert.equal(validFixed.valid, true);
  assert.equal(validFixed.discountAmount, 100);
});

test('calculates cart totals with shipping threshold and Turkish KDV extraction', () => {
  const smallCart = calculateCartTotals([{ unitPrice: 600, quantity: 1 }], sampleConfig, 0);
  assert.equal(smallCart.shippingCost, 79);
  assert.equal(smallCart.total, 679);
  assert.equal(smallCart.freeShippingRemaining, 900);

  const freeShipCart = calculateCartTotals(
    [{ unitPrice: 1190, quantity: 2 }],
    sampleConfig,
    200
  );
  assert.equal(freeShipCart.shippingCost, 0);
  assert.equal(freeShipCart.total, 2180);
  assert.equal(freeShipCart.freeShippingRemaining, 0);
});
