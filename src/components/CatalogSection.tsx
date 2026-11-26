import { Minus, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  CATEGORY_TABS,
  type Product,
  type ProductCategoryId,
  type ProductVariant,
} from '../data/products';
import type { SiteConfig } from '../data/siteConfig';
import {
  filterProducts,
  formatCop,
  getDisplayPrice,
  type QuoteItem,
} from '../utils/quoteCalculator';
import { ProductImage } from './ProductImage';

interface CatalogSectionProps {
  products: Product[];
  siteConfig: SiteConfig;
  selectedCategory: ProductCategoryId;
  onSelectCategory: (category: ProductCategoryId) => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  pricingPreview: 'unit' | 'wholesale';
  onPricingPreviewChange: (mode: 'unit' | 'wholesale') => void;
  quoteItems: QuoteItem[];
  onAddProduct: (product: Product, variant?: ProductVariant, quantity?: number) => void;
  onUpdateQuantity: (key: string, nextQuantity: number) => void;
  onOpenProductDetail: (product: Product) => void;
}

export function CatalogSection({
  products,
  siteConfig,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchQueryChange,
  pricingPreview,
  onPricingPreviewChange,
  quoteItems,
  onAddProduct,
  onUpdateQuantity,
  onOpenProductDetail,
}: CatalogSectionProps) {
  const filteredProducts = filterProducts(products, {
    category: selectedCategory,
    query: searchQuery,
  });

  const getDefaultItemKey = (product: Product) => {
    const firstVariant = product.variants?.[0];
    return firstVariant ? `${product.id}::${firstVariant.id}` : product.id;
  };

  const getProductTotalInQuote = (product: Product) =>
    quoteItems
      .filter((item) => item.productId === product.id)
      .reduce((acc, item) => acc + item.quantity, 0);

  return (
    <section id="catalogo" className="py-16 lg:py-20 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading & Pricing Preview Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-brand mb-2">
              Catálogo interactivo y cotizador inmediato
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-950">
              Equipos médicos, reactivos e insumos clínicos
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Filtra por línea clínica, consulta especificaciones o agrega referencias directamente
              a tu solicitud de cotización con cálculo automático de descuento mayorista.
            </p>
          </div>

          {/* Functional Segmented Pricing Mode Toggle */}
          <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
            <span className="text-xs font-medium text-slate-500">Visualizar referencia de tarifa</span>
            <div
              role="group"
              aria-label="Modo de tarifa de referencia"
              className="inline-flex items-center p-1 bg-slate-200/75 rounded-lg"
            >
              <button
                type="button"
                onClick={() => onPricingPreviewChange('unit')}
                aria-pressed={pricingPreview === 'unit'}
                className={`min-h-9 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  pricingPreview === 'unit'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tarifa Base (1–{siteConfig.wholesaleMinUnits - 1} uds)
              </button>
              <button
                type="button"
                onClick={() => onPricingPreviewChange('wholesale')}
                aria-pressed={pricingPreview === 'wholesale'}
                className={`min-h-9 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  pricingPreview === 'wholesale'
                    ? 'bg-white text-brand shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Mayorista {siteConfig.wholesaleMinUnits}+ uds (-{siteConfig.wholesaleDiscountPercent}%)
              </button>
            </div>
          </div>
        </div>

        {/* Filter Bar & Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-8 border-b border-slate-200">
          <div
            role="tablist"
            aria-label="Categorías de productos"
            className="flex items-center gap-1.5 overflow-x-auto lg:overflow-visible lg:flex-wrap pb-1 lg:pb-0"
          >
            {CATEGORY_TABS.map((tab) => {
              const isActive = selectedCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectCategory(tab.id)}
                  className={`min-h-10 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-slate-950'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <label htmlFor="catalog-search" className="sr-only">
              Buscar productos por nombre, marca o referencia
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="catalog-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Buscar OKMeter, Dripcare, QL001..."
              className="w-full min-h-11 pl-10 pr-9 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[var(--brand-primary)] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Result Count Line */}
        <div className="flex items-center justify-between text-xs sm:text-sm text-slate-500 mb-6">
          <p className="tabular-nums">
            Mostrando <span className="font-semibold text-slate-900">{filteredProducts.length}</span>{' '}
            {filteredProducts.length === 1 ? 'referencia disponible' : 'referencias disponibles'}
          </p>
          {(selectedCategory !== 'todos' || searchQuery.trim() !== '') && (
            <button
              type="button"
              onClick={() => {
                onSelectCategory('todos');
                onSearchQueryChange('');
              }}
              className="text-brand font-medium underline underline-offset-4 cursor-pointer"
            >
              Ver todo el catálogo
            </button>
          )}
        </div>

        {/* Empty State */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
            <SlidersHorizontal className="w-8 h-8 text-slate-400 mx-auto mb-3" aria-hidden="true" />
            <h3 className="text-lg font-semibold text-slate-900 mb-1">
              No encontramos referencias con ese criterio
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
              Prueba buscando por marca (OKMeter, GlucoLeader, Dripcare, Tensiocare, Oxicare) o
              limpia los filtros para ver todo el portafolio.
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('todos');
                onSearchQueryChange('');
              }}
              className="min-h-10 px-5 py-2 text-sm font-semibold btn-brand rounded-lg transition-colors cursor-pointer"
            >
              Mostrar todo el catálogo
            </button>
          </div>
        ) : (
          /* Uniform 3-Column Product Grid */
          <div
            data-testid="catalog-grid"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {filteredProducts.map((product) => {
              const basePrice =
                product.variants && product.variants.length > 0
                  ? Math.min(...product.variants.map((v) => v.priceCop))
                  : product.unitPriceCop;
              const displayedPrice = getDisplayPrice(
                basePrice,
                pricingPreview,
                siteConfig.wholesaleDiscountPercent
              );
              const defaultKey = getDefaultItemKey(product);
              const defaultItemInQuote = quoteItems.find((item) => item.key === defaultKey);
              const totalForProduct = getProductTotalInQuote(product);

              return (
                <article
                  key={product.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 hover:-translate-y-0.5 transition-[transform,border-color] duration-150"
                >
                  {/* 4:3 Uniform Imagery Container */}
                  <div className="aspect-[4/3] w-full bg-slate-100 overflow-hidden border-b border-slate-100">
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      fallbackTitle={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Card Body — Strict Field Order & Zero-Pill Metadata */}
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-2 flex-wrap">
                      <span className="font-medium text-brand">{product.categoryLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{product.sku}</span>
                      {product.invimaRegistration && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-slate-700">
                            INVIMA {product.invimaRegistration}
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="text-base font-semibold text-slate-950 leading-snug mb-2">
                      {product.name}
                    </h3>

                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-2 mb-3">
                      {product.shortDescription}
                    </p>

                    <p className="text-xs text-slate-500 mb-4 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      {product.highlights.map((hl, idx) => (
                        <span key={`${hl}-${idx}`} className="inline-flex items-center gap-1.5">
                          {idx > 0 && <span aria-hidden="true">·</span>}
                          <span>{hl}</span>
                        </span>
                      ))}
                    </p>

                    {product.variants && product.variants.length > 0 && (
                      <p className="text-xs font-medium text-slate-600 mb-4">
                        {product.variants.length} presentaciones disponibles (seleccionables en ficha)
                      </p>
                    )}

                    {/* Price Baseline & Conversion Controls */}
                    <div className="mt-auto pt-4 border-t border-slate-100 flex items-end justify-between gap-3">
                      <div>
                        <span className="block text-xs text-slate-500">
                          {product.variants && product.variants.length > 0 ? 'Desde' : product.unitLabel}
                          {pricingPreview === 'wholesale' ? ' · Mayorista' : ''}
                        </span>
                        <span className="text-lg font-bold text-slate-950 font-mono tabular-nums">
                          {formatCop(displayedPrice)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenProductDetail(product)}
                          aria-label={`Ver ficha técnica de ${product.name}`}
                          className="min-h-10 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-950 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Ver ficha
                        </button>

                        {!(product.variants && product.variants.length > 0) && defaultItemInQuote ? (
                          <div className="inline-flex items-center border border-brand bg-brand-soft rounded-lg">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQuantity(defaultKey, defaultItemInQuote.quantity - 1)
                              }
                              aria-label={`Reducir cantidad de ${product.name}`}
                              className="min-h-10 min-w-9 inline-flex items-center justify-center text-brand hover:opacity-80 rounded-l-lg cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <span className="px-2 text-xs font-bold text-slate-950 font-mono tabular-nums">
                              {defaultItemInQuote.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQuantity(defaultKey, defaultItemInQuote.quantity + 1)
                              }
                              aria-label={`Aumentar cantidad de ${product.name}`}
                              className="min-h-10 min-w-9 inline-flex items-center justify-center text-brand hover:opacity-80 rounded-r-lg cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              product.variants && product.variants.length > 0
                                ? onOpenProductDetail(product)
                                : onAddProduct(product, undefined, 1)
                            }
                            aria-label={
                              product.variants && product.variants.length > 0
                                ? `Elegir presentación de ${product.name}`
                                : `Agregar ${product.name} a la cotización`
                            }
                            className="inline-flex items-center gap-1 min-h-10 px-3.5 py-2 text-xs font-semibold btn-brand rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {product.variants && product.variants.length > 0
                                ? totalForProduct > 0
                                  ? `Opciones (${totalForProduct})`
                                  : 'Elegir'
                                : 'Cotizar'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
