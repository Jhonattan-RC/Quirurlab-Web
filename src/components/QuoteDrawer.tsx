import { useEffect } from 'react';
import { ExternalLink, Minus, Plus, Trash2, Truck, X } from 'lucide-react';
import type { SiteConfig } from '../data/siteConfig';
import {
  buildWhatsAppQuoteUrl,
  calculateShippingEstimate,
  formatCop,
  type QuoteItem,
  type QuoteSummary,
} from '../utils/quoteCalculator';

interface QuoteDrawerProps {
  open: boolean;
  siteConfig: SiteConfig;
  items: QuoteItem[];
  summary: QuoteSummary;
  onClose: () => void;
  onUpdateQuantity: (key: string, nextQuantity: number) => void;
  onRemoveItem: (key: string) => void;
  onProceedToForm: () => void;
}

export function QuoteDrawer({
  open,
  siteConfig,
  items,
  summary,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToForm,
}: QuoteDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const caliShipping = calculateShippingEstimate(summary.total, 'Cali', {
    caliFreeShippingMinCop: siteConfig.caliFreeShippingMinCop,
    caliShippingCostCop: siteConfig.caliShippingCostCop,
    otherCityShippingMinCop: siteConfig.otherCityShippingMinCop,
    otherCityShippingMaxCop: siteConfig.otherCityShippingMaxCop,
  });

  const whatsappUrl = buildWhatsAppQuoteUrl(
    siteConfig.primaryWhatsappRaw,
    items,
    summary,
    undefined,
    undefined,
    siteConfig.whatsappGreeting,
    items.length > 0 ? caliShipping : undefined
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quote-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white h-full flex flex-col border-l border-slate-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="quote-drawer-title" className="text-lg font-bold text-slate-950">
              Tu pedido / cotización
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {summary.totalUnits}{' '}
              {summary.totalUnits === 1 ? 'unidad seleccionada' : 'unidades seleccionadas'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de cotización"
            className="min-h-10 min-w-10 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-950 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Shipping & Tier Guidance Strip */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 text-xs text-slate-700 space-y-1.5">
          <div className="flex items-start gap-2">
            <Truck className="w-4 h-4 text-brand shrink-0 mt-0.5" aria-hidden="true" />
            {items.length === 0 ? (
              <p>
                <strong>Domicilio gratis en Cali</strong> desde{' '}
                <strong className="font-mono">{formatCop(siteConfig.caliFreeShippingMinCop)}</strong>{' '}
                (menor: <span className="font-mono">{formatCop(siteConfig.caliShippingCostCop)}</span>
                ). Otras ciudades:{' '}
                <span className="font-mono">
                  {formatCop(siteConfig.otherCityShippingMinCop)}–
                  {formatCop(siteConfig.otherCityShippingMaxCop)}
                </span>{' '}
                según distancia.
              </p>
            ) : caliShipping.isFree ? (
              <p className="font-semibold text-emerald-700">
                ¡Domicilio GRATIS en Cali activado! Para otras ciudades:{' '}
                {formatCop(siteConfig.otherCityShippingMinCop)} a{' '}
                {formatCop(siteConfig.otherCityShippingMaxCop)} según distancia.
              </p>
            ) : (
              <p className="tabular-nums">
                Te faltan{' '}
                <strong className="text-brand font-mono">
                  {formatCop(caliShipping.freeShippingGapCop)}
                </strong>{' '}
                para <strong>domicilio gratis en Cali</strong> (envío actual en Cali:{' '}
                <span className="font-mono">{formatCop(siteConfig.caliShippingCostCop)}</span>).
              </p>
            )}
          </div>

          {items.length > 0 && summary.unitsToNextTier > 0 && summary.tier.nextTierLabel && (
            <p className="tabular-nums text-slate-600 pl-6">
              Agrega <strong className="text-brand">{summary.unitsToNextTier} uds más</strong> para{' '}
              {summary.tier.nextTierLabel} (-{summary.tier.nextTierDiscountPercent}%).
            </p>
          )}
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-base font-semibold text-slate-900">
                Aún no has agregado productos
              </p>
              <p className="text-sm text-slate-600 max-w-xs mx-auto">
                Selecciona glucómetros, tiras reactivas, agujas Dripcare o equipos de signos vitales
                del catálogo para calcular tu pedido y envío al instante.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 min-h-10 px-4 py-2 text-sm font-semibold text-brand bg-brand-soft hover:opacity-90 rounded-lg transition-opacity cursor-pointer"
              >
                Explorar catálogo
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {items.map((item) => (
                <li key={item.key} className="py-4 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono text-slate-500 tabular-nums">{item.sku}</p>
                      <p className="text-sm font-semibold text-slate-950 leading-snug">
                        {item.name}
                      </p>
                      {item.variantLabel && (
                        <p className="text-xs text-slate-600 mt-0.5">{item.variantLabel}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.key)}
                      aria-label={`Eliminar ${item.name} de la cotización`}
                      className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="inline-flex items-center border border-slate-200 rounded-lg">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.key, item.quantity - 1)}
                        aria-label={`Disminuir cantidad de ${item.name}`}
                        className="min-h-9 min-w-9 inline-flex items-center justify-center text-slate-700 hover:bg-slate-100 rounded-l-lg cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-9 text-center text-xs font-bold font-mono text-slate-950 tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.key, item.quantity + 1)}
                        aria-label={`Aumentar cantidad de ${item.name}`}
                        className="min-h-9 min-w-9 inline-flex items-center justify-center text-slate-700 hover:bg-slate-100 rounded-r-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="text-right">
                      <span className="block text-xs text-slate-500 font-mono tabular-nums">
                        {formatCop(item.unitPriceCop)} c/u
                      </span>
                      <span className="text-sm font-bold text-slate-950 font-mono tabular-nums">
                        {formatCop(item.unitPriceCop * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Drawer Footer Totals & Actions */}
        {items.length > 0 && (
          <div className="border-t border-slate-200 px-6 py-5 bg-slate-50 space-y-4">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <dt>Subtotal productos</dt>
                <dd className="font-mono tabular-nums">{formatCop(summary.subtotal)}</dd>
              </div>
              {summary.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <dt>Descuento volumen ({Math.round(summary.discountRate * 100)}%)</dt>
                  <dd className="font-mono tabular-nums">-{formatCop(summary.discountAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-slate-600 text-xs pt-1">
                <dt>Envío estimado en Cali</dt>
                <dd
                  className={`font-mono tabular-nums font-semibold ${
                    caliShipping.isFree ? 'text-emerald-700' : 'text-slate-800'
                  }`}
                >
                  {caliShipping.costDisplay}
                </dd>
              </div>
              <div className="flex justify-between text-[11px] text-slate-500">
                <dt>Otras ciudades (según distancia)</dt>
                <dd className="font-mono tabular-nums">
                  {formatCop(siteConfig.otherCityShippingMinCop)} –{' '}
                  {formatCop(siteConfig.otherCityShippingMaxCop)}
                </dd>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-950 pt-2 border-t border-slate-200">
                <dt>Total productos COP</dt>
                <dd className="font-mono tabular-nums">{formatCop(summary.total)}</dd>
              </div>
            </dl>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onProceedToForm}
                className="w-full min-h-11 px-4 py-2.5 text-sm font-semibold btn-brand rounded-lg transition-colors cursor-pointer"
              >
                Continuar y registrar pedido
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-11 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors inline-flex items-center justify-center gap-2"
              >
                <span>Enviar al asesor ({siteConfig.primaryWhatsappDisplay})</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
