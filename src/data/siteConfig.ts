import { HERO_IMAGE_URL, QUIRURLAB_COMPANY, type Product } from './products';

export interface SiteConfig {
  brandAccent: string;
  brandAccentName: string;
  heroKicker: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroImageUrl: string;
  featuredProductId: string;
  announcementText: string;
  legalName: string;
  nit: string;
  taxRegime: string;
  taxBenefit: string;
  address: string;
  schedule: string;
  email: string;
  primaryWhatsappDisplay: string;
  primaryWhatsappRaw: string;
  primaryAdvisorLabel: string;
  secondaryPhoneDisplay: string;
  secondaryPhoneRaw: string;
  secondaryPhoneLabel: string;
  whatsappGreeting: string;
  wholesaleMinUnits: number;
  wholesaleDiscountPercent: number;
  institutionalMinUnits: number;
  institutionalDiscountPercent: number;
  caliFreeShippingMinCop: number;
  caliShippingCostCop: number;
  otherCityShippingMinCop: number;
  otherCityShippingMaxCop: number;
}

export interface BrandAccentPreset {
  name: string;
  hex: string;
  hover: string;
  text: string;
  soft: string;
  border: string;
}

export const BRAND_ACCENT_PRESETS: BrandAccentPreset[] = [
  {
    name: 'Azul Cobalto Quirurlab',
    hex: '#2563EB',
    hover: '#1D4ED8',
    text: '#1D4ED8',
    soft: '#EFF6FF',
    border: '#BFDBFE',
  },
  {
    name: 'Azul Clínico Profundo',
    hex: '#0369A1',
    hover: '#075985',
    text: '#0369A1',
    soft: '#F0F9FF',
    border: '#BAE6FD',
  },
  {
    name: 'Turquesa Diagnóstico',
    hex: '#0F766E',
    hover: '#115E59',
    text: '#0F766E',
    soft: '#F0FDFA',
    border: '#99F6E4',
  },
  {
    name: 'Esmeralda Salud',
    hex: '#047857',
    hover: '#065F46',
    text: '#047857',
    soft: '#ECFDF5',
    border: '#A7F3D0',
  },
  {
    name: 'Índigo Institucional',
    hex: '#4338CA',
    hover: '#3730A3',
    text: '#4338CA',
    soft: '#EEF2FF',
    border: '#C7D2FE',
  },
  {
    name: 'Grafito Quirúrgico',
    hex: '#0F172A',
    hover: '#1E293B',
    text: '#0F172A',
    soft: '#F1F5F9',
    border: '#CBD5E1',
  },
];

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brandAccent: '#2563EB',
  brandAccentName: 'Azul Cobalto Quirurlab',
  heroKicker: 'Cali, Valle del Cauca · Domicilio gratis desde $100.000 · Envíos a toda Colombia',
  heroHeadline: 'Diagnóstico clínico y suministros médicos listos para despacho inmediato',
  heroSubtitle:
    'Abastecemos IPS, laboratorios clínicos, droguerías y pacientes con sistemas de monitoreo de glucosa OKMeter y GlucoLeader, agujas de insulina Dripcare con registro INVIMA, signos vitales y pruebas rápidas. Realiza tu pedido en línea y un asesor confirmará contigo por WhatsApp o llamada.',
  heroPrimaryCta: 'Explorar catálogo y pedir',
  heroImageUrl: HERO_IMAGE_URL,
  featuredProductId: 'okmeter-match-combo',
  announcementText: '',
  legalName: QUIRURLAB_COMPANY.legalName,
  nit: QUIRURLAB_COMPANY.nit,
  taxRegime: QUIRURLAB_COMPANY.taxRegime,
  taxBenefit: QUIRURLAB_COMPANY.taxBenefit,
  address: QUIRURLAB_COMPANY.address,
  schedule: QUIRURLAB_COMPANY.schedule,
  email: QUIRURLAB_COMPANY.email,
  primaryWhatsappDisplay: QUIRURLAB_COMPANY.phoneDisplay,
  primaryWhatsappRaw: QUIRURLAB_COMPANY.phoneRaw,
  primaryAdvisorLabel: QUIRURLAB_COMPANY.primaryAdvisorLabel,
  secondaryPhoneDisplay: QUIRURLAB_COMPANY.secondaryPhoneDisplay,
  secondaryPhoneRaw: QUIRURLAB_COMPANY.secondaryPhoneRaw,
  secondaryPhoneLabel: QUIRURLAB_COMPANY.secondaryPhoneLabel,
  whatsappGreeting:
    'Hola QUIRURLAB S.A.S., deseo recibir asesoría y confirmar un pedido de equipos médicos y diagnóstico.',
  wholesaleMinUnits: 6,
  wholesaleDiscountPercent: 8,
  institutionalMinUnits: 25,
  institutionalDiscountPercent: 15,
  caliFreeShippingMinCop: 100000,
  caliShippingCostCop: 10000,
  otherCityShippingMinCop: 10000,
  otherCityShippingMaxCop: 20000,
};

function clampChannel(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [37, 99, 235];
  }
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((c) => clampChannel(c).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function resolveAccentTokens(hex: string): BrandAccentPreset {
  const normalized = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.toUpperCase() : '#2563EB';
  const preset = BRAND_ACCENT_PRESETS.find((p) => p.hex.toUpperCase() === normalized);
  if (preset) return preset;

  const [r, g, b] = hexToRgb(normalized);
  const hover = rgbToHex(r * 0.84, g * 0.84, b * 0.84);
  const soft = rgbToHex(r + (255 - r) * 0.92, g + (255 - g) * 0.92, b + (255 - b) * 0.92);
  const border = rgbToHex(r + (255 - r) * 0.72, g + (255 - g) * 0.72, b + (255 - b) * 0.72);

  return {
    name: 'Personalizado',
    hex: normalized,
    hover,
    text: hover,
    soft,
    border,
  };
}

export function normalizePhoneRaw(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('3')) {
    return `57${digits}`;
  }
  return digits.slice(0, 15);
}

export function slugifyProductId(input: string): string {
  const slug = input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return slug || `prod-${Date.now()}`;
}

export function applyBulkPriceAdjustment(
  products: Product[],
  percentChange: number,
  categoryFilter: Product['category'] | 'todos' = 'todos'
): Product[] {
  const clamped = Math.max(-50, Math.min(100, percentChange));
  const multiplier = 1 + clamped / 100;
  const roundTo100 = (val: number) => Math.max(0, Math.round((val * multiplier) / 100) * 100);

  return products.map((product) => {
    if (categoryFilter !== 'todos' && product.category !== categoryFilter) {
      return product;
    }
    const nextVariants = product.variants?.map((variant) => ({
      ...variant,
      priceCop: roundTo100(variant.priceCop),
    }));
    const nextUnitPrice =
      nextVariants && nextVariants.length > 0
        ? Math.min(...nextVariants.map((v) => v.priceCop))
        : roundTo100(product.unitPriceCop);

    return {
      ...product,
      unitPriceCop: nextUnitPrice,
      variants: nextVariants,
    };
  });
}

export function sanitizeSiteConfig(config: Partial<SiteConfig>): SiteConfig {
  const merged = { ...DEFAULT_SITE_CONFIG, ...config };
  const wholesaleMinUnits = Math.max(2, Math.min(1000, Math.round(Number(merged.wholesaleMinUnits) || 6)));
  const institutionalMinUnits = Math.max(
    wholesaleMinUnits + 1,
    Math.min(5000, Math.round(Number(merged.institutionalMinUnits) || 25))
  );
  const wholesaleDiscountPercent = Math.max(
    0,
    Math.min(50, Math.round(Number(merged.wholesaleDiscountPercent) || 0))
  );
  const institutionalDiscountPercent = Math.max(
    0,
    Math.min(60, Math.round(Number(merged.institutionalDiscountPercent) || 0))
  );

  const caliFreeShippingMinCop = Math.max(
    0,
    Math.min(10000000, Math.round(Number(merged.caliFreeShippingMinCop ?? DEFAULT_SITE_CONFIG.caliFreeShippingMinCop)))
  );
  const caliShippingCostCop = Math.max(
    0,
    Math.min(500000, Math.round(Number(merged.caliShippingCostCop ?? DEFAULT_SITE_CONFIG.caliShippingCostCop)))
  );
  const otherCityShippingMinCop = Math.max(
    0,
    Math.min(500000, Math.round(Number(merged.otherCityShippingMinCop ?? DEFAULT_SITE_CONFIG.otherCityShippingMinCop)))
  );
  const otherCityShippingMaxCop = Math.max(
    otherCityShippingMinCop,
    Math.min(500000, Math.round(Number(merged.otherCityShippingMaxCop ?? DEFAULT_SITE_CONFIG.otherCityShippingMaxCop)))
  );

  const primaryRaw = normalizePhoneRaw(merged.primaryWhatsappRaw || merged.primaryWhatsappDisplay);
  const secondaryRaw = normalizePhoneRaw(merged.secondaryPhoneRaw || merged.secondaryPhoneDisplay);

  return {
    brandAccent: /^#[0-9a-fA-F]{6}$/.test(merged.brandAccent)
      ? merged.brandAccent.toUpperCase()
      : DEFAULT_SITE_CONFIG.brandAccent,
    brandAccentName: String(merged.brandAccentName || 'Personalizado').trim().slice(0, 40),
    heroKicker: String(merged.heroKicker ?? '').trim().slice(0, 160),
    heroHeadline: (String(merged.heroHeadline ?? '').trim() || DEFAULT_SITE_CONFIG.heroHeadline).slice(0, 200),
    heroSubtitle: (String(merged.heroSubtitle ?? '').trim() || DEFAULT_SITE_CONFIG.heroSubtitle).slice(0, 600),
    heroPrimaryCta: (String(merged.heroPrimaryCta ?? '').trim() || DEFAULT_SITE_CONFIG.heroPrimaryCta).slice(0, 60),
    heroImageUrl: (String(merged.heroImageUrl ?? '').trim() || DEFAULT_SITE_CONFIG.heroImageUrl).slice(0, 250000),
    featuredProductId: slugifyProductId(merged.featuredProductId || DEFAULT_SITE_CONFIG.featuredProductId),
    announcementText: String(merged.announcementText ?? '').trim().slice(0, 220),
    legalName: (String(merged.legalName ?? '').trim() || DEFAULT_SITE_CONFIG.legalName).slice(0, 120),
    nit: (String(merged.nit ?? '').trim() || DEFAULT_SITE_CONFIG.nit).slice(0, 40),
    taxRegime: String(merged.taxRegime ?? '').trim().slice(0, 160),
    taxBenefit: String(merged.taxBenefit ?? '').trim().slice(0, 260),
    address: String(merged.address ?? '').trim().slice(0, 200),
    schedule: String(merged.schedule ?? '').trim().slice(0, 160),
    email: String(merged.email ?? '').trim().slice(0, 120),
    primaryWhatsappDisplay: (
      String(merged.primaryWhatsappDisplay ?? '').trim() || DEFAULT_SITE_CONFIG.primaryWhatsappDisplay
    ).slice(0, 40),
    primaryWhatsappRaw: primaryRaw.length >= 7 ? primaryRaw : DEFAULT_SITE_CONFIG.primaryWhatsappRaw,
    primaryAdvisorLabel: String(merged.primaryAdvisorLabel ?? '').trim().slice(0, 60),
    secondaryPhoneDisplay: String(merged.secondaryPhoneDisplay ?? '').trim().slice(0, 40),
    secondaryPhoneRaw: secondaryRaw,
    secondaryPhoneLabel: String(merged.secondaryPhoneLabel ?? '').trim().slice(0, 60),
    whatsappGreeting: String(merged.whatsappGreeting ?? '').trim().slice(0, 240),
    wholesaleMinUnits,
    wholesaleDiscountPercent,
    institutionalMinUnits,
    institutionalDiscountPercent,
    caliFreeShippingMinCop,
    caliShippingCostCop,
    otherCityShippingMinCop,
    otherCityShippingMaxCop,
  };
}
