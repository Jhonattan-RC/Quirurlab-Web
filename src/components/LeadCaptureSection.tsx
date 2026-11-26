import { useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Truck,
} from 'lucide-react';
import type { SiteConfig } from '../data/siteConfig';
import { submitQuoteRequestToFirestore } from '../services/firestoreService';
import {
  buildOrderMailtoUrl,
  buildOrderSummaryText,
  buildWhatsAppQuoteUrl,
  calculateShippingEstimate,
  CONTACT_PREFERENCE_LABELS,
  formatCop,
  generateQuoteCode,
  isCaliCity,
  validateLeadForm,
  type ClientType,
  type ContactPreference,
  type LeadFormErrors,
  type LeadFormValues,
  type QuoteItem,
  type QuoteSummary,
  type ShippingEstimate,
} from '../utils/quoteCalculator';

interface LeadCaptureSectionProps {
  siteConfig: SiteConfig;
  quoteItems: QuoteItem[];
  quoteSummary: QuoteSummary;
  onOpenQuoteDrawer: () => void;
  onClearQuote: () => void;
}

interface SubmittedReceipt {
  quoteCode: string;
  lead: LeadFormValues;
  items: QuoteItem[];
  summary: QuoteSummary;
  shipping: ShippingEstimate;
  whatsappUrl: string;
  mailtoUrl: string;
  submittedAt: string;
  savedInCloud: boolean;
}

const CLIENT_OPTIONS: { id: ClientType; label: string }[] = [
  { id: 'ips', label: 'IPS / Clínica' },
  { id: 'laboratorio', label: 'Laboratorio' },
  { id: 'drogueria', label: 'Droguería' },
  { id: 'hogar', label: 'Paciente / Hogar' },
];

const CONTACT_PREFERENCE_OPTIONS: { id: ContactPreference; label: string }[] = [
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'llamada', label: 'Llamada telefónica' },
  { id: 'ambos', label: 'WhatsApp o llamada' },
];

const INITIAL_FORM: LeadFormValues = {
  clientType: 'hogar',
  fullName: '',
  organization: '',
  phone: '',
  contactPreference: 'ambos',
  email: '',
  city: 'Cali',
  deliveryAddress: '',
  notes: '',
};

export function LeadCaptureSection({
  siteConfig,
  quoteItems,
  quoteSummary,
  onOpenQuoteDrawer,
  onClearQuote,
}: LeadCaptureSectionProps) {
  const [formValues, setFormValues] = useState<LeadFormValues>(INITIAL_FORM);
  const [errors, setErrors] = useState<LeadFormErrors>({});
  const [receipt, setReceipt] = useState<SubmittedReceipt | null>(null);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const shippingPolicy = useMemo(
    () => ({
      caliFreeShippingMinCop: siteConfig.caliFreeShippingMinCop,
      caliShippingCostCop: siteConfig.caliShippingCostCop,
      otherCityShippingMinCop: siteConfig.otherCityShippingMinCop,
      otherCityShippingMaxCop: siteConfig.otherCityShippingMaxCop,
    }),
    [siteConfig]
  );

  const liveShipping = useMemo(
    () => calculateShippingEstimate(quoteSummary.total, formValues.city, shippingPolicy),
    [quoteSummary.total, formValues.city, shippingPolicy]
  );

  const inCali = isCaliCity(formValues.city);

  const handleFieldChange = <K extends keyof LeadFormValues>(field: K, value: LeadFormValues[K]) => {
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateLeadForm(formValues, quoteItems.length > 0);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    const now = new Date();
    const quoteCode = generateQuoteCode(now);
    const snapshotItems = [...quoteItems];
    const shippingSnapshot = calculateShippingEstimate(
      quoteSummary.total,
      formValues.city,
      shippingPolicy
    );

    const whatsappUrl = buildWhatsAppQuoteUrl(
      siteConfig.primaryWhatsappRaw,
      snapshotItems,
      quoteSummary,
      formValues,
      quoteCode,
      siteConfig.whatsappGreeting,
      shippingSnapshot
    );
    const mailtoUrl = buildOrderMailtoUrl(
      siteConfig.email,
      snapshotItems,
      quoteSummary,
      formValues,
      quoteCode,
      shippingSnapshot
    );

    let savedInCloud = false;
    try {
      await submitQuoteRequestToFirestore({
        quoteCode,
        lead: formValues,
        items: snapshotItems,
        summary: quoteSummary,
        shipping: shippingSnapshot,
      });
      savedInCloud = true;
    } catch {
      savedInCloud = false;
    } finally {
      setSubmitting(false);
    }

    setReceipt({
      quoteCode,
      lead: { ...formValues },
      items: snapshotItems,
      summary: { ...quoteSummary },
      shipping: shippingSnapshot,
      whatsappUrl,
      mailtoUrl,
      submittedAt: now.toLocaleString('es-CO', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
      savedInCloud,
    });
    setErrors({});
  };

  const handleCopySummary = async () => {
    if (!receipt) return;
    const summaryText = buildOrderSummaryText({
      items: receipt.items,
      summary: receipt.summary,
      shipping: receipt.shipping,
      lead: receipt.lead,
      quoteCode: receipt.quoteCode,
      greeting: `Pedido ${receipt.quoteCode} — ${siteConfig.legalName}`,
    });

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleStartNewRequest = () => {
    setReceipt(null);
    setFormValues(INITIAL_FORM);
    onClearQuote();
  };

  const primaryWhatsAppDirect = `https://wa.me/${siteConfig.primaryWhatsappRaw}?text=${encodeURIComponent(
    siteConfig.whatsappGreeting
  )}`;
  const secondaryWhatsAppDirect = siteConfig.secondaryPhoneRaw
    ? `https://wa.me/${siteConfig.secondaryPhoneRaw}?text=${encodeURIComponent(
        siteConfig.whatsappGreeting
      )}`
    : null;

  return (
    <section id="cotizar" className="bg-slate-50 py-16 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Column: Shipping Policy + Official Contact Details */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-sm font-semibold text-brand mb-2">
                Pedidos y atención comercial directa
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-950">
                Realiza tu pedido y un asesor confirmará contigo
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
                Registra tus datos de contacto y productos seleccionados. Tu pedido entra directo a
                nuestro control interno y un asesor se comunicará contigo por{' '}
                <strong className="text-slate-900">WhatsApp o llamada</strong> para confirmar
                disponibilidad, valor exacto del envío y despacho.
              </p>
            </div>

            {/* Shipping Policy Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <Truck className="w-5 h-5 text-brand shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-bold text-slate-950">
                  Tarifas de domicilios y envíos nacionales
                </h3>
              </div>
              <dl className="space-y-2 text-xs sm:text-sm">
                <div className="flex items-baseline justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-700">
                    <strong className="text-slate-950">Cali</strong> · Pedidos desde{' '}
                    <span className="font-mono font-semibold">
                      {formatCop(siteConfig.caliFreeShippingMinCop)}
                    </span>
                  </dt>
                  <dd className="font-bold text-emerald-700 whitespace-nowrap">GRATIS ($0)</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-700">
                    <strong className="text-slate-950">Cali</strong> · Pedidos menores a{' '}
                    <span className="font-mono">
                      {formatCop(siteConfig.caliFreeShippingMinCop)}
                    </span>
                  </dt>
                  <dd className="font-mono font-semibold text-slate-950 whitespace-nowrap">
                    {formatCop(siteConfig.caliShippingCostCop)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 pt-1">
                  <dt className="text-slate-700">
                    <strong className="text-slate-950">Otras ciudades</strong> (según distancia)
                  </dt>
                  <dd className="font-mono font-semibold text-slate-950 whitespace-nowrap">
                    {formatCop(siteConfig.otherCityShippingMinCop)} –{' '}
                    {formatCop(siteConfig.otherCityShippingMaxCop)}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Direct Contact Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              {/* Primary Advisor WhatsApp */}
              <div className="flex items-start gap-3.5">
                <MessageSquare
                  className="w-5 h-5 text-brand shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="flex-1">
                  <p className="text-xs font-semibold text-brand">
                    WhatsApp Principal · {siteConfig.primaryAdvisorLabel}
                  </p>
                  <a
                    href={primaryWhatsAppDirect}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-base font-bold text-slate-950 hover:text-brand font-mono tabular-nums mt-0.5"
                  >
                    <span>{siteConfig.primaryWhatsappDisplay}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* Secondary Company Phone / WhatsApp */}
              {siteConfig.secondaryPhoneDisplay && (
                <div className="flex items-start gap-3.5">
                  <Phone className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      {siteConfig.secondaryPhoneLabel || 'Línea adicional y WhatsApp'}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5">
                      <a
                        href={`tel:+${siteConfig.secondaryPhoneRaw}`}
                        className="text-sm sm:text-base font-semibold text-slate-900 hover:text-brand font-mono tabular-nums"
                      >
                        {siteConfig.secondaryPhoneDisplay}
                      </a>
                      {secondaryWhatsAppDirect && (
                        <a
                          href={secondaryWhatsAppDirect}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-brand underline underline-offset-4"
                        >
                          Escribir por WhatsApp
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3.5">
                <Mail className="w-5 h-5 text-brand shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">Correo de pedidos</p>
                  <a
                    href={`mailto:${siteConfig.email}`}
                    className="text-sm sm:text-base font-semibold text-slate-950 hover:text-brand"
                  >
                    {siteConfig.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <MapPin className="w-5 h-5 text-brand shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">Sede principal</p>
                  <p className="text-sm font-medium text-slate-900">{siteConfig.address}</p>
                  <p className="text-xs text-slate-500 mt-1">{siteConfig.schedule}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 text-xs text-slate-600 leading-relaxed">
                <p className="font-semibold text-slate-800">{siteConfig.taxRegime}</p>
                <p className="mt-1">{siteConfig.taxBenefit}</p>
              </div>
            </div>
          </div>

          {/* Right Column: Order Form or Confirmation Receipt */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
            {receipt ? (
              <div data-testid="quote-confirmation" className="space-y-6">
                <div className="flex items-start gap-3.5">
                  <CheckCircle2
                    className="w-7 h-7 text-emerald-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold text-emerald-700">
                      {receipt.savedInCloud
                        ? 'Pedido registrado en el sistema de QUIRURLAB'
                        : 'Resumen de pedido generado'}
                    </p>
                    <h3 className="text-2xl font-bold text-slate-950 mt-0.5">
                      Pedido {receipt.quoteCode}
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      Gracias, <strong className="text-slate-900">{receipt.lead.fullName}</strong>.
                      Recibimos tu solicitud ({receipt.submittedAt}). Un asesor comercial se
                      comunicará contigo por{' '}
                      <strong className="text-slate-900">
                        {CONTACT_PREFERENCE_LABELS[receipt.lead.contactPreference]}
                      </strong>{' '}
                      al <span className="font-mono font-semibold">{receipt.lead.phone}</span> para
                      confirmar tu pedido y coordinar la entrega en{' '}
                      <strong className="text-slate-900">{receipt.lead.city}</strong>.
                    </p>
                  </div>
                </div>

                {/* Delivery & Contact Summary */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs sm:text-sm space-y-1 text-slate-700">
                  <p>
                    <strong className="text-slate-950">Contacto preferido:</strong>{' '}
                    {CONTACT_PREFERENCE_LABELS[receipt.lead.contactPreference]} ({receipt.lead.phone})
                  </p>
                  <p>
                    <strong className="text-slate-950">Destino:</strong> {receipt.lead.city}
                    {receipt.lead.deliveryAddress ? ` · ${receipt.lead.deliveryAddress}` : ''}
                  </p>
                  <p>
                    <strong className="text-slate-950">Envío estimado:</strong>{' '}
                    {receipt.shipping.label} —{' '}
                    <span
                      className={
                        receipt.shipping.isFree
                          ? 'font-bold text-emerald-700'
                          : 'font-mono font-semibold text-slate-950'
                      }
                    >
                      {receipt.shipping.costDisplay}
                    </span>
                  </p>
                </div>

                {receipt.items.length > 0 && (
                  <div className="border-t border-b border-slate-200 py-4 space-y-2.5">
                    <p className="text-xs font-semibold text-slate-800">
                      Detalle de productos ({receipt.summary.totalUnits} unidades ·{' '}
                      {receipt.summary.tier.label})
                    </p>
                    <ul className="space-y-1.5 text-sm text-slate-700">
                      {receipt.items.map((item) => (
                        <li key={item.key} className="flex justify-between gap-4">
                          <span>
                            <span className="font-mono font-semibold tabular-nums">
                              {item.quantity}×
                            </span>{' '}
                            {item.name}
                            {item.variantLabel ? ` — ${item.variantLabel}` : ''}
                          </span>
                          <span className="font-mono font-medium text-slate-900 tabular-nums shrink-0">
                            {formatCop(item.unitPriceCop * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {receipt.summary.discountAmount > 0 && (
                      <div className="flex justify-between text-xs text-emerald-700 pt-1">
                        <span>Descuento por volumen aplicado</span>
                        <span className="font-mono tabular-nums">
                          -{formatCop(receipt.summary.discountAmount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-xs text-slate-700 pt-1">
                      <span>{receipt.shipping.label}</span>
                      <span
                        className={`font-mono tabular-nums font-semibold ${
                          receipt.shipping.isFree ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {receipt.shipping.costDisplay}
                      </span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-slate-950 pt-2 border-t border-slate-100">
                      <span>Total estimado con envío</span>
                      <span className="font-mono tabular-nums">
                        {receipt.shipping.grandTotalMinCop === receipt.shipping.grandTotalMaxCop
                          ? `${formatCop(receipt.shipping.grandTotalMinCop)} COP`
                          : `${formatCop(receipt.shipping.grandTotalMinCop)} – ${formatCop(
                              receipt.shipping.grandTotalMaxCop
                            )} COP`}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={receipt.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 text-sm font-semibold btn-brand rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>Confirmar por WhatsApp</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>

                  <a
                    href={receipt.mailtoUrl}
                    className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                    <span>Enviar copia al correo</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>{copied ? 'Copiado' : 'Copiar resumen'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleStartNewRequest}
                    className="min-h-11 px-2 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-950 underline underline-offset-4 cursor-pointer"
                  >
                    Nuevo pedido
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                {/* Attached Order & Live Shipping Summary Banner */}
                {quoteItems.length > 0 && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <FileText className="w-5 h-5 text-brand shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <p className="text-sm font-semibold text-slate-950 tabular-nums">
                            {quoteItems.length}{' '}
                            {quoteItems.length === 1 ? 'producto en tu pedido' : 'productos en tu pedido'}{' '}
                            ({quoteSummary.totalUnits} uds) · Subtotal{' '}
                            <span className="font-mono">{formatCop(quoteSummary.total)}</span>
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5">{quoteSummary.tier.label}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenQuoteDrawer}
                        className="text-xs font-semibold text-brand underline underline-offset-4 whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                      >
                        Editar productos
                      </button>
                    </div>

                    <div
                      data-testid="live-shipping-summary"
                      className="pt-2.5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-slate-800">
                          {liveShipping.label}:{' '}
                          <span
                            className={
                              liveShipping.isFree
                                ? 'text-emerald-700 font-bold'
                                : 'font-mono text-slate-950'
                            }
                          >
                            {liveShipping.costDisplay}
                          </span>
                        </p>
                        {liveShipping.zone === 'cali' && !liveShipping.isFree && (
                          <p className="text-slate-600">
                            Agrega{' '}
                            <strong className="font-mono text-brand">
                              {formatCop(liveShipping.freeShippingGapCop)}
                            </strong>{' '}
                            más para obtener <strong>domicilio gratis en Cali</strong>.
                          </p>
                        )}
                        {liveShipping.zone === 'nacional' && (
                          <p className="text-slate-600">
                            El asesor confirmará el costo exacto del envío según tu ciudad.
                          </p>
                        )}
                      </div>

                      <div className="text-left sm:text-right shrink-0">
                        <span className="block text-[11px] text-slate-500">Total estimado</span>
                        <span className="text-sm font-bold font-mono tabular-nums text-slate-950">
                          {liveShipping.grandTotalMinCop === liveShipping.grandTotalMaxCop
                            ? `${formatCop(liveShipping.grandTotalMinCop)} COP`
                            : `${formatCop(liveShipping.grandTotalMinCop)} – ${formatCop(
                                liveShipping.grandTotalMaxCop
                              )}`}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Client Type Selector */}
                <fieldset>
                  <legend className="text-xs font-semibold text-slate-700 mb-2">
                    Tipo de cliente
                  </legend>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {CLIENT_OPTIONS.map((opt) => {
                      const isSelected = formValues.clientType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleFieldChange('clientType', opt.id)}
                          aria-pressed={isSelected}
                          className={`min-h-10 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                            isSelected
                              ? 'border-brand-solid bg-brand-soft text-brand'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* Preferred Advisor Contact Channel */}
                <fieldset>
                  <legend className="text-xs font-semibold text-slate-700 mb-2">
                    ¿Cómo prefieres que nuestro asesor confirme tu pedido? *
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {CONTACT_PREFERENCE_OPTIONS.map((opt) => {
                      const isSelected = formValues.contactPreference === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleFieldChange('contactPreference', opt.id)}
                          aria-pressed={isSelected}
                          className={`min-h-10 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                            isSelected
                              ? 'border-brand-solid bg-brand-soft text-brand'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="lead-fullName"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Nombre completo *
                    </label>
                    <input
                      id="lead-fullName"
                      name="fullName"
                      type="text"
                      required
                      value={formValues.fullName}
                      onChange={(e) => handleFieldChange('fullName', e.target.value)}
                      placeholder="Ej. Dra. Laura Martínez"
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={errors.fullName ? 'error-fullName' : undefined}
                      className={`w-full min-h-11 px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 ${
                        errors.fullName
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-slate-200 focus:border-[var(--brand-primary)]'
                      }`}
                    />
                    {errors.fullName && (
                      <p id="error-fullName" role="alert" className="text-xs text-red-600 mt-1">
                        {errors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="lead-organization"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      {formValues.clientType === 'hogar'
                        ? 'Empresa / Entidad (opcional)'
                        : 'IPS, Laboratorio o Droguería *'}
                    </label>
                    <input
                      id="lead-organization"
                      name="organization"
                      type="text"
                      required={formValues.clientType !== 'hogar'}
                      value={formValues.organization}
                      onChange={(e) => handleFieldChange('organization', e.target.value)}
                      placeholder={
                        formValues.clientType === 'hogar'
                          ? 'Opcional'
                          : 'Ej. Geocare S.A.S. / Droguería Sur'
                      }
                      aria-invalid={Boolean(errors.organization)}
                      aria-describedby={errors.organization ? 'error-organization' : undefined}
                      className={`w-full min-h-11 px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 ${
                        errors.organization
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-slate-200 focus:border-[var(--brand-primary)]'
                      }`}
                    />
                    {errors.organization && (
                      <p id="error-organization" role="alert" className="text-xs text-red-600 mt-1">
                        {errors.organization}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="lead-phone"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      WhatsApp o celular para confirmar *
                    </label>
                    <input
                      id="lead-phone"
                      name="phone"
                      type="tel"
                      required
                      value={formValues.phone}
                      onChange={(e) => handleFieldChange('phone', e.target.value)}
                      placeholder="Ej. 302 429 7456"
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'error-phone' : undefined}
                      className={`w-full min-h-11 px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 ${
                        errors.phone
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-slate-200 focus:border-[var(--brand-primary)]'
                      }`}
                    />
                    {errors.phone && (
                      <p id="error-phone" role="alert" className="text-xs text-red-600 mt-1">
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="lead-email"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Correo electrónico *
                    </label>
                    <input
                      id="lead-email"
                      name="email"
                      type="email"
                      required
                      value={formValues.email}
                      onChange={(e) => handleFieldChange('email', e.target.value)}
                      placeholder="correo@ejemplo.com"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'error-email' : undefined}
                      className={`w-full min-h-11 px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 ${
                        errors.email
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-slate-200 focus:border-[var(--brand-primary)]'
                      }`}
                    />
                    {errors.email && (
                      <p id="error-email" role="alert" className="text-xs text-red-600 mt-1">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="lead-city"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Ciudad de entrega *
                      </label>
                      <div className="inline-flex items-center gap-1.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => handleFieldChange('city', 'Cali')}
                          className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                            inCali
                              ? 'bg-brand-soft text-brand'
                              : 'text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          Cali
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFieldChange('city', inCali ? '' : formValues.city)}
                          className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                            !inCali
                              ? 'bg-brand-soft text-brand'
                              : 'text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          Otra ciudad
                        </button>
                      </div>
                    </div>
                    <input
                      id="lead-city"
                      name="city"
                      type="text"
                      required
                      value={formValues.city}
                      onChange={(e) => handleFieldChange('city', e.target.value)}
                      placeholder="Ej. Cali, Palmira, Bogotá, Medellín..."
                      aria-invalid={Boolean(errors.city)}
                      aria-describedby={errors.city ? 'error-city' : undefined}
                      className={`w-full min-h-11 px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 ${
                        errors.city
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-slate-200 focus:border-[var(--brand-primary)]'
                      }`}
                    />
                    {errors.city && (
                      <p id="error-city" role="alert" className="text-xs text-red-600 mt-1">
                        {errors.city}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="lead-deliveryAddress"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Dirección y barrio de entrega {quoteItems.length > 0 ? '*' : '(opcional)'}
                    </label>
                    <input
                      id="lead-deliveryAddress"
                      name="deliveryAddress"
                      type="text"
                      required={quoteItems.length > 0}
                      value={formValues.deliveryAddress}
                      onChange={(e) => handleFieldChange('deliveryAddress', e.target.value)}
                      placeholder="Ej. Cra 66B # 6-29, Barrio El Refugio"
                      aria-invalid={Boolean(errors.deliveryAddress)}
                      aria-describedby={errors.deliveryAddress ? 'error-deliveryAddress' : undefined}
                      className={`w-full min-h-11 px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 ${
                        errors.deliveryAddress
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-slate-200 focus:border-[var(--brand-primary)]'
                      }`}
                    />
                    {errors.deliveryAddress && (
                      <p
                        id="error-deliveryAddress"
                        role="alert"
                        className="text-xs text-red-600 mt-1"
                      >
                        {errors.deliveryAddress}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="lead-notes"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Indicaciones adicionales o horario preferido de contacto
                  </label>
                  <textarea
                    id="lead-notes"
                    name="notes"
                    rows={3}
                    value={formValues.notes}
                    onChange={(e) => handleFieldChange('notes', e.target.value)}
                    placeholder="Ej. Llamar en la mañana, pagar contra entrega en Cali o requerimiento de factura electrónica DIAN..."
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[var(--brand-primary)]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="min-h-12 px-6 py-3 text-sm font-semibold btn-brand rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    {submitting
                      ? 'Registrando pedido...'
                      : quoteItems.length > 0
                        ? 'Confirmar y registrar pedido'
                        : 'Enviar solicitud al asesor'}
                  </button>
                  <p className="text-xs text-slate-500">
                    Un asesor te contactará por{' '}
                    <strong className="text-slate-700">
                      {CONTACT_PREFERENCE_LABELS[formValues.contactPreference]}
                    </strong>{' '}
                    para confirmar tu pedido.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
