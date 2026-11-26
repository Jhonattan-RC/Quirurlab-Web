import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS, QUIRURLAB_COMPANY } from '../data/products';
import {
  applyBulkPriceAdjustment,
  DEFAULT_SITE_CONFIG,
  normalizePhoneRaw,
  resolveAccentTokens,
  sanitizeSiteConfig,
  slugifyProductId,
} from '../data/siteConfig';
import {
  buildOrderMailtoUrl,
  buildWhatsAppQuoteUrl,
  calculateQuoteSummary,
  calculateShippingEstimate,
  filterProducts,
  formatCop,
  generateQuoteCode,
  getDisplayPrice,
  getVolumeTier,
  isCaliCity,
  validateLeadForm,
  type QuoteItem,
} from './quoteCalculator';

test('getVolumeTier applies default and custom dynamic thresholds', () => {
  assert.equal(getVolumeTier(0).id, 'base');
  assert.equal(getVolumeTier(5).id, 'base');
  assert.equal(getVolumeTier(6).id, 'mayorista');
  assert.equal(getVolumeTier(6).discountRate, 0.08);
  assert.equal(getVolumeTier(24).id, 'mayorista');
  assert.equal(getVolumeTier(25).id, 'institucional');
  assert.equal(getVolumeTier(25).discountRate, 0.15);

  const customConfig = {
    wholesaleMinUnits: 10,
    wholesaleDiscountPercent: 12,
    institutionalMinUnits: 30,
    institutionalDiscountPercent: 20,
  };
  assert.equal(getVolumeTier(9, customConfig).id, 'base');
  assert.equal(getVolumeTier(10, customConfig).id, 'mayorista');
  assert.equal(getVolumeTier(10, customConfig).discountRate, 0.12);
  assert.equal(getVolumeTier(30, customConfig).discountRate, 0.2);
});

test('calculateQuoteSummary computes exact subtotals, discounts, and next tier gap', () => {
  const baseItems: QuoteItem[] = [
    {
      key: 'okmeter-match-combo',
      productId: 'okmeter-match-combo',
      sku: 'QL001',
      name: 'Combo Especial Glucómetro OKMeter Match II',
      unitPriceCop: 58000,
      unitLabel: 'Combo completo',
      quantity: 2,
    },
  ];

  const baseSummary = calculateQuoteSummary(baseItems);
  assert.equal(baseSummary.totalUnits, 2);
  assert.equal(baseSummary.subtotal, 116000);
  assert.equal(baseSummary.discountAmount, 0);
  assert.equal(baseSummary.total, 116000);
  assert.equal(baseSummary.unitsToNextTier, 4);

  const wholesaleSummary = calculateQuoteSummary([{ ...baseItems[0], quantity: 6 }]);
  assert.equal(wholesaleSummary.totalUnits, 6);
  assert.equal(wholesaleSummary.subtotal, 348000);
  assert.equal(wholesaleSummary.tier.id, 'mayorista');
  assert.equal(wholesaleSummary.discountAmount, 27840);
  assert.equal(wholesaleSummary.total, 320160);
  assert.equal(wholesaleSummary.unitsToNextTier, 19);

  const institutionalSummary = calculateQuoteSummary([{ ...baseItems[0], quantity: 25 }]);
  assert.equal(institutionalSummary.tier.id, 'institucional');
  assert.equal(institutionalSummary.unitsToNextTier, 0);
  assert.equal(institutionalSummary.discountAmount, Math.round(58000 * 25 * 0.15));
});

test('isCaliCity and calculateShippingEstimate enforce Cali $100k free shipping, $10k fee, and $10k-$20k national range', () => {
  assert.equal(isCaliCity('Cali'), true);
  assert.equal(isCaliCity('Santiago de Cali'), true);
  assert.equal(isCaliCity('cali, valle'), true);
  assert.equal(isCaliCity('Bogotá'), false);
  assert.equal(isCaliCity('Palmira'), false);

  const caliPaid = calculateShippingEstimate(58000, 'Cali');
  assert.equal(caliPaid.zone, 'cali');
  assert.equal(caliPaid.isFree, false);
  assert.equal(caliPaid.minCostCop, 10000);
  assert.equal(caliPaid.maxCostCop, 10000);
  assert.equal(caliPaid.freeShippingGapCop, 42000);
  assert.equal(caliPaid.grandTotalMinCop, 68000);

  const caliFree = calculateShippingEstimate(100000, 'Santiago de Cali');
  assert.equal(caliFree.zone, 'cali');
  assert.equal(caliFree.isFree, true);
  assert.equal(caliFree.minCostCop, 0);
  assert.equal(caliFree.freeShippingGapCop, 0);
  assert.equal(caliFree.grandTotalMinCop, 100000);

  const bogota = calculateShippingEstimate(120000, 'Bogotá');
  assert.equal(bogota.zone, 'nacional');
  assert.equal(bogota.isFree, false);
  assert.equal(bogota.minCostCop, 10000);
  assert.equal(bogota.maxCostCop, 20000);
  assert.equal(bogota.grandTotalMinCop, 130000);
  assert.equal(bogota.grandTotalMaxCop, 140000);
});

test('catalog has unique image per product and primary WhatsApp is 573024297456', () => {
  const imageUrls = PRODUCTS.map((p) => p.imageUrl);
  const uniqueImages = new Set(imageUrls);
  assert.equal(uniqueImages.size, PRODUCTS.length);
  assert.equal(QUIRURLAB_COMPANY.phoneRaw, '573024297456');
  assert.equal(DEFAULT_SITE_CONFIG.primaryWhatsappRaw, '573024297456');
  assert.equal(DEFAULT_SITE_CONFIG.secondaryPhoneRaw, '573152112207');
  assert.equal(DEFAULT_SITE_CONFIG.caliFreeShippingMinCop, 100000);
  assert.equal(DEFAULT_SITE_CONFIG.caliShippingCostCop, 10000);
  assert.equal(DEFAULT_SITE_CONFIG.otherCityShippingMinCop, 10000);
  assert.equal(DEFAULT_SITE_CONFIG.otherCityShippingMaxCop, 20000);
});

test('filterProducts filters by category, active status, and accent-insensitive query', () => {
  const insulinOnly = filterProducts(PRODUCTS, { category: 'insumos', query: '' });
  assert.equal(insulinOnly.length, 1);
  assert.equal(insulinOnly[0].invimaRegistration, '2024DM-0028769');

  const withHidden = PRODUCTS.map((p) => (p.id === 'okmeter-match-combo' ? { ...p, active: false } : p));
  const hiddenResult = filterProducts(withHidden, { category: 'todos', query: 'QL001' });
  assert.equal(hiddenResult.length, 0);

  const queryMatch = filterProducts(PRODUCTS, { category: 'todos', query: 'tensiometro' });
  assert.equal(queryMatch.length, 1);
  assert.equal(queryMatch[0].id, 'tensiometro-tensiocare');
});

test('validateLeadForm validates contact details and requires deliveryAddress when ordering items', () => {
  const emptyErrors = validateLeadForm(
    {
      clientType: 'ips',
      fullName: '',
      organization: '',
      phone: '123',
      contactPreference: 'llamada',
      email: 'not-an-email',
      city: '',
      deliveryAddress: '',
      notes: '',
    },
    true
  );
  assert.ok(emptyErrors.fullName);
  assert.ok(emptyErrors.organization);
  assert.ok(emptyErrors.phone);
  assert.ok(emptyErrors.email);
  assert.ok(emptyErrors.city);
  assert.ok(emptyErrors.deliveryAddress);

  const validHomeErrors = validateLeadForm(
    {
      clientType: 'hogar',
      fullName: 'María Fernanda Gómez',
      organization: '',
      phone: '302 429 7456',
      contactPreference: 'whatsapp',
      email: 'maria.gomez@correo.co',
      city: 'Cali',
      deliveryAddress: 'Cra 66B # 6-29, El Refugio',
      notes: '',
    },
    true
  );
  assert.deepEqual(validHomeErrors, {});
});

test('admin siteConfig helpers normalize phones, compute accents, and adjust bulk prices', () => {
  assert.equal(normalizePhoneRaw('302 429 7456'), '573024297456');
  assert.equal(normalizePhoneRaw('+57 315-211-2207'), '573152112207');
  assert.equal(slugifyProductId('Glucómetro Nuevo Pro 2026!'), 'glucometro-nuevo-pro-2026');

  const tokens = resolveAccentTokens('#0F766E');
  assert.equal(tokens.hex, '#0F766E');

  const sanitized = sanitizeSiteConfig({
    brandAccent: 'invalid-color',
    wholesaleMinUnits: 10,
    institutionalMinUnits: 5,
    primaryWhatsappDisplay: '302 429 7456',
    primaryWhatsappRaw: '3024297456',
  });
  assert.equal(sanitized.brandAccent, '#2563EB');
  assert.equal(sanitized.institutionalMinUnits, 11);
  assert.equal(sanitized.primaryWhatsappRaw, '573024297456');
  assert.equal(sanitized.caliFreeShippingMinCop, 100000);

  const adjusted = applyBulkPriceAdjustment(PRODUCTS.slice(0, 2), 10, 'glucosa');
  assert.equal(adjusted[0].unitPriceCop, 63800);
  assert.equal(adjusted[1].unitPriceCop, 36000);
});

test('formatCop, getDisplayPrice, generateQuoteCode, and order WhatsApp/Email URLs format properly', () => {
  assert.equal(formatCop(58000), '$58.000');
  assert.equal(formatCop(1240000), '$1.240.000');
  assert.equal(getDisplayPrice(100000, 'unit'), 100000);
  assert.equal(getDisplayPrice(100000, 'wholesale', 8), 92000);
  assert.equal(getDisplayPrice(100000, 'wholesale', 12), 88000);

  const code = generateQuoteCode(new Date('2026-11-25T14:30:10Z'));
  assert.match(code, /^COT-QL-\d{6}-\d{4}$/);

  const items: QuoteItem[] = [
    {
      key: 'okmeter-match-combo',
      productId: 'okmeter-match-combo',
      sku: 'QL001',
      name: 'Combo Especial Glucómetro OKMeter Match II',
      unitPriceCop: 58000,
      unitLabel: 'Combo completo',
      quantity: 1,
    },
  ];
  const summary = calculateQuoteSummary(items);
  const shipping = calculateShippingEstimate(summary.total, 'Cali');
  const lead = {
    clientType: 'hogar' as const,
    fullName: 'Carlos Pérez',
    organization: '',
    phone: '310 555 1234',
    contactPreference: 'llamada' as const,
    email: 'carlos@correo.com',
    city: 'Cali',
    deliveryAddress: 'Calle 5 # 38-20',
    notes: '',
  };

  const waUrl = buildWhatsAppQuoteUrl(
    '573024297456',
    items,
    summary,
    lead,
    code,
    undefined,
    shipping
  );
  const decodedWa = decodeURIComponent(waUrl);
  assert.ok(waUrl.startsWith('https://wa.me/573024297456?text='));
  assert.ok(decodedWa.includes('QL001'));
  assert.ok(decodedWa.includes('Llamada telefónica'));
  assert.ok(decodedWa.includes('$10.000'));
  assert.ok(decodedWa.includes('$68.000'));

  const mailUrl = buildOrderMailtoUrl('quirurlab@gmail.com', items, summary, lead, code, shipping);
  assert.ok(mailUrl.startsWith('mailto:quirurlab@gmail.com?subject='));
  assert.ok(decodeURIComponent(mailUrl).includes(code));
});
