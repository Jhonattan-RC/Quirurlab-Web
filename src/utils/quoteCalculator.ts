import type { Product, ProductCategoryId } from '../data/products';

export interface QuoteItem {
  key: string;
  productId: string;
  sku: string;
  name: string;
  variantLabel?: string;
  unitPriceCop: number;
  unitLabel: string;
  quantity: number;
}

export interface DiscountConfig {
  wholesaleMinUnits: number;
  wholesaleDiscountPercent: number;
  institutionalMinUnits: number;
  institutionalDiscountPercent: number;
}

export const DEFAULT_DISCOUNT_CONFIG: DiscountConfig = {
  wholesaleMinUnits: 6,
  wholesaleDiscountPercent: 8,
  institutionalMinUnits: 25,
  institutionalDiscountPercent: 15,
};

export interface VolumeTier {
  id: 'base' | 'mayorista' | 'institucional';
  label: string;
  discountRate: number;
  minUnits: number;
  nextTierMinUnits: number | null;
  nextTierLabel: string | null;
  nextTierDiscountPercent: number | null;
}

export interface QuoteSummary {
  totalUnits: number;
  subtotal: number;
  discountRate: number;
  discountAmount: number;
  total: number;
  tier: VolumeTier;
  unitsToNextTier: number;
}

export type ClientType = 'ips' | 'laboratorio' | 'drogueria' | 'hogar';
export type ContactPreference = 'whatsapp' | 'llamada' | 'ambos';

export interface ShippingPolicy {
  caliFreeShippingMinCop: number;
  caliShippingCostCop: number;
  otherCityShippingMinCop: number;
  otherCityShippingMaxCop: number;
}

export const DEFAULT_SHIPPING_POLICY: ShippingPolicy = {
  caliFreeShippingMinCop: 100000,
  caliShippingCostCop: 10000,
  otherCityShippingMinCop: 10000,
  otherCityShippingMaxCop: 20000,
};

export interface ShippingEstimate {
  zone: 'cali' | 'nacional';
  isFree: boolean;
  minCostCop: number;
  maxCostCop: number;
  freeShippingGapCop: number;
  label: string;
  costDisplay: string;
  detailNote: string;
  grandTotalMinCop: number;
  grandTotalMaxCop: number;
}

export interface LeadFormValues {
  clientType: ClientType;
  fullName: string;
  organization: string;
  phone: string;
  contactPreference: ContactPreference;
  email: string;
  city: string;
  deliveryAddress: string;
  notes: string;
}

export type LeadFormErrors = Partial<Record<keyof LeadFormValues, string>>;

export const CONTACT_PREFERENCE_LABELS: Record<ContactPreference, string> = {
  whatsapp: 'WhatsApp',
  llamada: 'Llamada telefónica',
  ambos: 'WhatsApp o llamada',
};

export function buildVolumeTiers(config: DiscountConfig = DEFAULT_DISCOUNT_CONFIG): VolumeTier[] {
  const wMin = Math.max(2, config.wholesaleMinUnits);
  const iMin = Math.max(wMin + 1, config.institutionalMinUnits);
  const wPct = Math.max(0, Math.min(50, config.wholesaleDiscountPercent));
  const iPct = Math.max(0, Math.min(60, config.institutionalDiscountPercent));

  return [
    {
      id: 'base',
      label: `Tarifa Base (1–${wMin - 1} uds)`,
      discountRate: 0,
      minUnits: 1,
      nextTierMinUnits: wMin,
      nextTierLabel: 'Tarifa Mayorista',
      nextTierDiscountPercent: wPct,
    },
    {
      id: 'mayorista',
      label: `Tarifa Mayorista (${wMin}–${iMin - 1} uds · -${wPct}%)`,
      discountRate: wPct / 100,
      minUnits: wMin,
      nextTierMinUnits: iMin,
      nextTierLabel: 'Tarifa Institucional IPS',
      nextTierDiscountPercent: iPct,
    },
    {
      id: 'institucional',
      label: `Tarifa Institucional IPS (${iMin}+ uds · -${iPct}%)`,
      discountRate: iPct / 100,
      minUnits: iMin,
      nextTierMinUnits: null,
      nextTierLabel: null,
      nextTierDiscountPercent: null,
    },
  ];
}

export const VOLUME_TIERS: VolumeTier[] = buildVolumeTiers(DEFAULT_DISCOUNT_CONFIG);

export function getVolumeTier(
  totalUnits: number,
  config: DiscountConfig = DEFAULT_DISCOUNT_CONFIG
): VolumeTier {
  const tiers = buildVolumeTiers(config);
  if (totalUnits >= tiers[2].minUnits) {
    return tiers[2];
  }
  if (totalUnits >= tiers[1].minUnits) {
    return tiers[1];
  }
  return tiers[0];
}

export function calculateQuoteSummary(
  items: QuoteItem[],
  config: DiscountConfig = DEFAULT_DISCOUNT_CONFIG
): QuoteSummary {
  const safeItems = items.filter((item) => item.quantity > 0 && item.unitPriceCop >= 0);
  const totalUnits = safeItems.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = safeItems.reduce((acc, item) => acc + item.unitPriceCop * item.quantity, 0);
  const tier = getVolumeTier(totalUnits, config);
  const discountAmount = Math.round(subtotal * tier.discountRate);
  const total = Math.max(0, subtotal - discountAmount);
  const unitsToNextTier =
    tier.nextTierMinUnits !== null ? Math.max(0, tier.nextTierMinUnits - totalUnits) : 0;

  return {
    totalUnits,
    subtotal,
    discountRate: tier.discountRate,
    discountAmount,
    total,
    tier,
    unitsToNextTier,
  };
}

export function getDisplayPrice(
  unitPriceCop: number,
  pricingPreview: 'unit' | 'wholesale',
  wholesaleDiscountPercent = DEFAULT_DISCOUNT_CONFIG.wholesaleDiscountPercent
): number {
  if (pricingPreview === 'wholesale') {
    const rate = Math.max(0, Math.min(50, wholesaleDiscountPercent)) / 100;
    return Math.round(unitPriceCop * (1 - rate));
  }
  return unitPriceCop;
}

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function isCaliCity(cityInput: string): boolean {
  const norm = normalizeText(cityInput);
  if (!norm) return true;
  if (norm === 'cali' || norm === 'santiago de cali') return true;
  return /^(santiago\s+de\s+)?cali(\b|,|\s|-)/.test(norm);
}

export function calculateShippingEstimate(
  productsTotalCop: number,
  cityInput: string,
  policy: ShippingPolicy = DEFAULT_SHIPPING_POLICY
): ShippingEstimate {
  const safeTotal = Math.max(0, Math.round(productsTotalCop));
  const freeMin = Math.max(0, Math.round(policy.caliFreeShippingMinCop));
  const caliFee = Math.max(0, Math.round(policy.caliShippingCostCop));
  const otherMin = Math.max(0, Math.round(policy.otherCityShippingMinCop));
  const otherMax = Math.max(otherMin, Math.round(policy.otherCityShippingMaxCop));
  const inCali = isCaliCity(cityInput);

  if (inCali) {
    const isFree = safeTotal >= freeMin && safeTotal > 0;
    const gap = Math.max(0, freeMin - safeTotal);
    const shippingCost = safeTotal === 0 ? caliFee : isFree ? 0 : caliFee;
    return {
      zone: 'cali',
      isFree,
      minCostCop: safeTotal === 0 ? 0 : shippingCost,
      maxCostCop: safeTotal === 0 ? 0 : shippingCost,
      freeShippingGapCop: gap,
      label: isFree ? 'Domicilio GRATIS en Cali' : 'Domicilio en Cali',
      costDisplay:
        safeTotal === 0
          ? `Gratis desde ${formatCop(freeMin)} (menor: ${formatCop(caliFee)})`
          : isFree
            ? 'GRATIS ($0)'
            : formatCop(caliFee),
      detailNote:
        isFree
          ? `Tu pedido supera ${formatCop(freeMin)}: domicilio sin costo en Cali.`
          : `Domicilio gratis en Cali por compras desde ${formatCop(freeMin)}. Menor a ese valor: ${formatCop(caliFee)}.`,
      grandTotalMinCop: safeTotal + (safeTotal === 0 ? 0 : shippingCost),
      grandTotalMaxCop: safeTotal + (safeTotal === 0 ? 0 : shippingCost),
    };
  }

  return {
    zone: 'nacional',
    isFree: false,
    minCostCop: safeTotal === 0 ? 0 : otherMin,
    maxCostCop: safeTotal === 0 ? 0 : otherMax,
    freeShippingGapCop: 0,
    label: 'Envío a otras ciudades',
    costDisplay: `${formatCop(otherMin)} – ${formatCop(otherMax)} según distancia`,
    detailNote: `Envío nacional de ${formatCop(otherMin)} a ${formatCop(otherMax)} según la distancia. Un asesor confirmará el valor exacto antes del despacho.`,
    grandTotalMinCop: safeTotal + (safeTotal === 0 ? 0 : otherMin),
    grandTotalMaxCop: safeTotal + (safeTotal === 0 ? 0 : otherMax),
  };
}

export function filterProducts(
  products: Product[],
  filters: { category: ProductCategoryId; query: string }
): Product[] {
  const normalizedQuery = normalizeText(filters.query);

  return products.filter((product) => {
    if (product.active === false) {
      return false;
    }
    const matchesCategory = filters.category === 'todos' || product.category === filters.category;
    if (!matchesCategory) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const searchable = normalizeText(
      [
        product.name,
        product.brand,
        product.sku,
        product.categoryLabel,
        product.shortDescription,
        product.invimaRegistration ?? '',
        ...product.highlights,
        ...(product.variants?.map((v) => `${v.label} ${v.sku}`) ?? []),
      ].join(' ')
    );
    return searchable.includes(normalizedQuery);
  });
}

export function formatCop(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `$${formatted}`;
}

export function validateLeadForm(values: LeadFormValues, hasOrderItems = false): LeadFormErrors {
  const errors: LeadFormErrors = {};

  if (!values.fullName.trim() || values.fullName.trim().length < 3) {
    errors.fullName = 'Ingresa tu nombre completo (mínimo 3 caracteres).';
  }

  const digits = values.phone.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    errors.phone = 'Ingresa un teléfono o WhatsApp válido para que el asesor te contacte.';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(values.email.trim())) {
    errors.email = 'Ingresa un correo electrónico válido.';
  }

  if (!values.city.trim() || values.city.trim().length < 2) {
    errors.city = 'Indica la ciudad de entrega.';
  }

  if (hasOrderItems && (!values.deliveryAddress.trim() || values.deliveryAddress.trim().length < 5)) {
    errors.deliveryAddress = 'Indica la dirección y barrio de entrega para confirmar el envío.';
  }

  if (values.clientType !== 'hogar' && !values.organization.trim()) {
    errors.organization = 'Indica el nombre de tu IPS, laboratorio o droguería.';
  }

  return errors;
}

export function generateQuoteCode(date: Date = new Date()): string {
  const year = date.getFullYear().toString().slice(-2);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const suffix = String((date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds()) % 9000 + 1000);
  return `COT-QL-${year}${month}${day}-${suffix}`;
}

export const CLIENT_TYPE_LABELS: Record<ClientType, string> = {
  ips: 'IPS / Clínica',
  laboratorio: 'Laboratorio Clínico',
  drogueria: 'Droguería / Distribuidor',
  hogar: 'Paciente / Hogar',
};

export function buildOrderSummaryText(params: {
  items: QuoteItem[];
  summary: QuoteSummary;
  shipping?: ShippingEstimate;
  lead?: LeadFormValues;
  quoteCode?: string;
  greeting?: string;
}): string {
  const {
    items,
    summary,
    shipping,
    lead,
    quoteCode,
    greeting = 'Hola QUIRURLAB S.A.S., solicito confirmar el siguiente pedido:',
  } = params;

  const lines: string[] = [];
  lines.push(greeting);
  if (quoteCode) {
    lines.push(`Código de pedido: ${quoteCode}`);
  }
  if (lead) {
    lines.push(`Cliente: ${lead.fullName} (${CLIENT_TYPE_LABELS[lead.clientType]})`);
    if (lead.organization.trim()) {
      lines.push(`Entidad: ${lead.organization.trim()}`);
    }
    lines.push(`Teléfono: ${lead.phone.trim()}`);
    lines.push(`Medio de contacto preferido: ${CONTACT_PREFERENCE_LABELS[lead.contactPreference]}`);
    lines.push(`Correo: ${lead.email.trim()}`);
    lines.push(`Ciudad de entrega: ${lead.city.trim()}`);
    if (lead.deliveryAddress.trim()) {
      lines.push(`Dirección: ${lead.deliveryAddress.trim()}`);
    }
  }

  if (items.length > 0) {
    lines.push('');
    lines.push('Productos seleccionados:');
    for (const item of items) {
      const variantText = item.variantLabel ? ` — ${item.variantLabel}` : '';
      lines.push(
        `• ${item.quantity}x ${item.name}${variantText} [${item.sku}] (${formatCop(
          item.unitPriceCop * item.quantity
        )})`
      );
    }
    lines.push('');
    lines.push(`Unidades totales: ${summary.totalUnits}`);
    lines.push(`Nivel aplicado: ${summary.tier.label}`);
    lines.push(`Subtotal productos: ${formatCop(summary.total)} COP`);
    if (shipping) {
      lines.push(`Envío (${shipping.label}): ${shipping.costDisplay}`);
      if (shipping.grandTotalMinCop === shipping.grandTotalMaxCop) {
        lines.push(`Total estimado con envío: ${formatCop(shipping.grandTotalMinCop)} COP`);
      } else {
        lines.push(
          `Total estimado con envío: ${formatCop(shipping.grandTotalMinCop)} – ${formatCop(
            shipping.grandTotalMaxCop
          )} COP`
        );
      }
    }
  }

  if (lead?.notes.trim()) {
    lines.push('');
    lines.push(`Notas: ${lead.notes.trim()}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppQuoteUrl(
  phoneRaw: string,
  items: QuoteItem[],
  summary: QuoteSummary,
  lead?: LeadFormValues,
  quoteCode?: string,
  greeting = 'Hola QUIRURLAB S.A.S., solicito confirmar el siguiente pedido:',
  shipping?: ShippingEstimate
): string {
  const body = buildOrderSummaryText({ items, summary, shipping, lead, quoteCode, greeting });
  return `https://wa.me/${phoneRaw}?text=${encodeURIComponent(body)}`;
}

export function buildOrderMailtoUrl(
  recipientEmail: string,
  items: QuoteItem[],
  summary: QuoteSummary,
  lead: LeadFormValues,
  quoteCode: string,
  shipping?: ShippingEstimate
): string {
  const subject = `Nuevo pedido ${quoteCode} — ${lead.fullName} (${lead.city})`;
  const body = buildOrderSummaryText({
    items,
    summary,
    shipping,
    lead,
    quoteCode,
    greeting: 'Nuevo pedido / solicitud registrada desde el sitio web de QUIRURLAB S.A.S.:',
  });
  return `mailto:${recipientEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
