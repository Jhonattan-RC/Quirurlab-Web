import { useEffect, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import type { Product, ProductVariant } from '../data/products';
import type { SiteConfig } from '../data/siteConfig';
import { formatCop, getDisplayPrice } from '../utils/quoteCalculator';
import { ProductImage } from './ProductImage';

interface ProductDetailModalProps {
  product: Product | null;
  siteConfig: SiteConfig;
  onClose: () => void;
  onAddToQuote: (product: Product, variant?: ProductVariant, quantity?: number) => void;
}

export function ProductDetailModal({
  product,
  siteConfig,
  onClose,
  onAddToQuote,
}: ProductDetailModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants?.[0]?.id);
      setQuantity(1);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const activeVariant =
    product.variants?.find((v) => v.id === selectedVariantId) ?? product.variants?.[0];
  const unitPrice = activeVariant ? activeVariant.priceCop : product.unitPriceCop;
  const activeSku = activeVariant ? activeVariant.sku : product.sku;
  const wholesalePreviewPrice = getDisplayPrice(
    unitPrice,
    'wholesale',
    siteConfig.wholesaleDiscountPercent
  );

  const handleConfirmAdd = () => {
    onAddToQuote(product, activeVariant, quantity);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-brand">{product.categoryLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Ref. {activeSku}</span>
            {product.invimaRegistration && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-slate-700">
                  Reg. Sanitario INVIMA {product.invimaRegistration}
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha técnica"
            className="min-h-10 min-w-10 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-5 space-y-4">
            <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
              <ProductImage
                src={product.imageUrl}
                alt={product.name}
                fallbackTitle={product.name}
                className="w-full h-full object-cover"
              />
            </div>

            {product.includes.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-slate-900 mb-2">Incluye en empaque</h4>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  {product.includes.map((item, idx) => (
                    <li key={`${item}-${idx}`} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-brand shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="md:col-span-7 flex flex-col">
            <h3 id="product-modal-title" className="text-xl sm:text-2xl font-bold text-slate-950 mb-2">
              {product.name}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-5">{product.fullDescription}</p>

            {/* Variant Selector */}
            {product.variants && product.variants.length > 0 && (
              <div className="mb-5">
                <p className="text-xs font-semibold text-slate-800 mb-2">
                  Selecciona referencia / medida:
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const isSelected = activeVariant?.id === variant.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariantId(variant.id)}
                        aria-pressed={isSelected}
                        className={`min-h-10 px-3 py-2 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
                          isSelected
                            ? 'border-brand-solid btn-brand font-semibold'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {variant.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Technical Specs Table */}
            {product.specs.length > 0 && (
              <div className="border-t border-b border-slate-200 py-4 mb-5">
                <h4 className="text-xs font-semibold text-slate-900 mb-3">
                  Especificaciones técnicas
                </h4>
                <dl className="space-y-2 text-xs sm:text-sm">
                  {product.specs.map((spec, idx) => (
                    <div key={`${spec.label}-${idx}`} className="flex justify-between gap-4">
                      <dt className="text-slate-500">{spec.label}</dt>
                      <dd className="text-slate-900 font-medium text-right">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {/* Pricing & Add Module */}
            <div className="mt-auto space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <span className="block text-xs text-slate-500">
                    Precio base ({product.unitLabel})
                  </span>
                  <span className="text-2xl font-bold text-slate-950 font-mono tabular-nums">
                    {formatCop(unitPrice)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="block text-xs text-slate-500">
                    Desde {siteConfig.wholesaleMinUnits} uds (-{siteConfig.wholesaleDiscountPercent}%)
                  </span>
                  <span className="text-base font-semibold text-brand font-mono tabular-nums">
                    {formatCop(wholesalePreviewPrice)} c/u
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                <div className="inline-flex items-center border border-slate-200 rounded-lg bg-slate-50">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Disminuir cantidad"
                    className="min-h-11 min-w-11 inline-flex items-center justify-center text-slate-700 hover:bg-slate-200/70 rounded-l-lg cursor-pointer"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span
                    aria-label="Cantidad seleccionada"
                    className="w-10 text-center text-sm font-bold text-slate-950 font-mono tabular-nums"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Aumentar cantidad"
                    className="min-h-11 min-w-11 inline-flex items-center justify-center text-slate-700 hover:bg-slate-200/70 rounded-r-lg cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleConfirmAdd}
                  className="flex-1 min-h-11 px-5 py-2.5 text-sm font-semibold btn-brand rounded-lg transition-colors whitespace-nowrap cursor-pointer tabular-nums"
                >
                  Agregar a cotización · {formatCop(unitPrice * quantity)}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
