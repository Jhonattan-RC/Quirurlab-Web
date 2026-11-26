import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Plus, Trash2, Upload, X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  type Product,
  type ProductCategoryId,
  type ProductVariant,
} from '../data/products';
import { slugifyProductId } from '../data/siteConfig';
import { compressImageFileToDataUrl } from '../utils/imageCompress';
import { ProductImage } from './ProductImage';

type ProductCategory = Exclude<ProductCategoryId, 'todos'>;

interface AdminProductModalProps {
  open: boolean;
  product: Product | null;
  nextSortOrder: number;
  saving: boolean;
  onClose: () => void;
  onSave: (product: Product) => Promise<void>;
}

const CATEGORY_OPTIONS: { id: ProductCategory; label: string }[] = [
  { id: 'glucosa', label: CATEGORY_LABELS.glucosa },
  { id: 'tiras-puncion', label: CATEGORY_LABELS['tiras-puncion'] },
  { id: 'insumos', label: CATEGORY_LABELS.insumos },
  { id: 'signos-vitales', label: CATEGORY_LABELS['signos-vitales'] },
  { id: 'respiratoria-pruebas', label: CATEGORY_LABELS['respiratoria-pruebas'] },
];

export function AdminProductModal({
  open,
  product,
  nextSortOrder,
  saving,
  onClose,
  onSave,
}: AdminProductModalProps) {
  const isEditing = Boolean(product);

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<ProductCategory>('glucosa');
  const [unitPriceCop, setUnitPriceCop] = useState('50000');
  const [unitLabel, setUnitLabel] = useState('Unidad');
  const [invimaRegistration, setInvimaRegistration] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [fullDescription, setFullDescription] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [includesText, setIncludesText] = useState('');
  const [specs, setSpecs] = useState<{ label: string; value: string }[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [featured, setFeatured] = useState(false);
  const [active, setActive] = useState(true);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (product) {
      setName(product.name);
      setSku(product.sku);
      setBrand(product.brand);
      setCategory(product.category);
      setUnitPriceCop(String(product.unitPriceCop));
      setUnitLabel(product.unitLabel);
      setInvimaRegistration(product.invimaRegistration ?? '');
      setImageUrl(product.imageUrl);
      setShortDescription(product.shortDescription);
      setFullDescription(product.fullDescription);
      setHighlightsText(product.highlights.join('\n'));
      setIncludesText(product.includes.join('\n'));
      setSpecs(product.specs.length > 0 ? product.specs : [{ label: '', value: '' }]);
      setVariants(product.variants ?? []);
      setFeatured(Boolean(product.featured));
      setActive(product.active !== false);
    } else {
      setName('');
      setSku(`QL${String(nextSortOrder + 50).padStart(3, '0')}`);
      setBrand('');
      setCategory('glucosa');
      setUnitPriceCop('45000');
      setUnitLabel('Unidad');
      setInvimaRegistration('');
      setImageUrl('/src/assets/images/cat_glucose_monitoring_1795639146274.jpg');
      setShortDescription('');
      setFullDescription('');
      setHighlightsText('');
      setIncludesText('');
      setSpecs([{ label: '', value: '' }]);
      setVariants([]);
      setFeatured(false);
      setActive(true);
    }
    setUploadError(null);
    setFormError(null);
  }, [open, product, nextSortOrder]);

  if (!open) return null;

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setImageUrl(dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Error al procesar imagen.');
    }
  };

  const handleAddVariant = () => {
    const idx = variants.length + 1;
    setVariants((prev) => [
      ...prev,
      {
        id: `opcion-${idx}`,
        label: '',
        sku: `${sku || 'QL'}-${idx}`,
        priceCop: Math.max(0, Number(unitPriceCop) || 0),
      },
    ]);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (name.trim().length < 2) {
      setFormError('Ingresa el nombre del producto.');
      return;
    }
    if (!sku.trim()) {
      setFormError('Ingresa la referencia (SKU) del producto.');
      return;
    }
    if (shortDescription.trim().length < 5) {
      setFormError('Ingresa una descripción corta (mínimo 5 caracteres).');
      return;
    }

    const parsedPrice = Math.max(0, Math.round(Number(unitPriceCop) || 0));
    const cleanVariants = variants
      .filter((v) => v.label.trim().length > 0)
      .map((v, idx) => ({
        id: slugifyProductId(v.id || v.label || `var-${idx + 1}`),
        label: v.label.trim(),
        sku: v.sku.trim() || `${sku.trim()}-${idx + 1}`,
        priceCop: Math.max(0, Math.round(Number(v.priceCop) || 0)),
      }));

    const effectiveUnitPrice =
      cleanVariants.length > 0
        ? Math.min(...cleanVariants.map((v) => v.priceCop))
        : parsedPrice;

    const cleanSpecs = specs
      .filter((s) => s.label.trim() && s.value.trim())
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() }));

    const highlights = highlightsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 6);

    const includes = includesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 12);

    const nextProduct: Product = {
      id: product ? product.id : slugifyProductId(`${name}-${sku}`),
      sku: sku.trim(),
      name: name.trim(),
      brand: brand.trim() || 'Quirurlab',
      category,
      categoryLabel: CATEGORY_LABELS[category],
      shortDescription: shortDescription.trim(),
      fullDescription: fullDescription.trim() || shortDescription.trim(),
      highlights,
      specs: cleanSpecs,
      includes,
      unitPriceCop: effectiveUnitPrice,
      unitLabel: unitLabel.trim() || 'Unidad',
      invimaRegistration: invimaRegistration.trim() || undefined,
      imageUrl: imageUrl.trim() || '/src/assets/images/cat_glucose_monitoring_1795639146274.jpg',
      featured,
      active,
      sortOrder: product?.sortOrder ?? nextSortOrder,
      variants: cleanVariants.length > 0 ? cleanVariants : undefined,
    };

    try {
      await onSave(nextProduct);
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar el producto.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-product-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <h2 id="admin-product-modal-title" className="text-lg font-bold text-slate-950">
              {isEditing ? `Editar producto · ${product?.sku}` : 'Nuevo producto del catálogo'}
            </h2>
            <p className="text-xs text-slate-500">
              Los cambios se reflejan de inmediato en el catálogo público y el cotizador.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar editor de producto"
            className="min-h-10 min-w-10 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-950 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {formError && (
            <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {formError}
            </div>
          )}

          {/* Top Grid: Basic Info & Image */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div>
                <label htmlFor="prod-name" className="block text-xs font-semibold text-slate-700 mb-1">
                  Nombre del producto *
                </label>
                <input
                  id="prod-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="prod-sku" className="block text-xs font-semibold text-slate-700 mb-1">
                    Referencia / SKU *
                  </label>
                  <input
                    id="prod-sku"
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full min-h-10 px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="prod-brand" className="block text-xs font-semibold text-slate-700 mb-1">
                    Marca
                  </label>
                  <input
                    id="prod-brand"
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="prod-category" className="block text-xs font-semibold text-slate-700 mb-1">
                    Categoría
                  </label>
                  <select
                    id="prod-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="prod-price" className="block text-xs font-semibold text-slate-700 mb-1">
                    Precio base (COP) *
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    min={0}
                    step={500}
                    value={unitPriceCop}
                    onChange={(e) => setUnitPriceCop(e.target.value)}
                    className="w-full min-h-10 px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="prod-unit" className="block text-xs font-semibold text-slate-700 mb-1">
                    Presentación
                  </label>
                  <input
                    id="prod-unit"
                    type="text"
                    value={unitLabel}
                    onChange={(e) => setUnitLabel(e.target.value)}
                    placeholder="Unidad / Caja × 50"
                    className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="prod-invima" className="block text-xs font-semibold text-slate-700 mb-1">
                    Registro INVIMA
                  </label>
                  <input
                    id="prod-invima"
                    type="text"
                    value={invimaRegistration}
                    onChange={(e) => setInvimaRegistration(e.target.value)}
                    placeholder="Opcional"
                    className="w-full min-h-10 px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300"
                  />
                  <span>Visible en el catálogo público</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300"
                  />
                  <span>Producto destacado</span>
                </label>
              </div>
            </div>

            {/* Image Preview & Upload */}
            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs font-semibold text-slate-700">Fotografía del producto</p>
              <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                <ProductImage
                  src={imageUrl}
                  alt={name || 'Vista previa del producto'}
                  fallbackTitle={name || 'Vista previa'}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-2">
                <label className="inline-flex items-center justify-center gap-2 w-full min-h-10 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors">
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>Subir foto desde tu computador o celular</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="sr-only"
                  />
                </label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="O pega la URL directa de la imagen..."
                  aria-label="URL de imagen del producto"
                  className="w-full min-h-9 px-3 py-1.5 text-xs border border-slate-200 rounded-lg font-mono"
                />
                {uploadError && <p className="text-xs text-red-600">{uploadError}</p>}
              </div>
            </div>
          </div>

          {/* Descriptions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
            <div>
              <label htmlFor="prod-short" className="block text-xs font-semibold text-slate-700 mb-1">
                Descripción corta (tarjeta del catálogo) *
              </label>
              <textarea
                id="prod-short"
                rows={3}
                required
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="prod-full" className="block text-xs font-semibold text-slate-700 mb-1">
                Descripción completa (ficha técnica)
              </label>
              <textarea
                id="prod-full"
                rows={3}
                value={fullDescription}
                onChange={(e) => setFullDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          {/* Variants Editor */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Presentaciones / Variantes (opcional)
                </h3>
                <p className="text-xs text-slate-500">
                  Si el producto tiene calibres, modelos o tamaños con precios distintos, edítalos aquí.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddVariant}
                className="inline-flex items-center gap-1.5 min-h-9 px-3 py-1.5 text-xs font-semibold text-brand bg-brand-soft rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Agregar variante</span>
              </button>
            </div>

            {variants.length > 0 && (
              <div className="space-y-2">
                {variants.map((variant, idx) => (
                  <div
                    key={`${variant.id}-${idx}`}
                    className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-lg border border-slate-200"
                  >
                    <input
                      type="text"
                      value={variant.label}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) => (i === idx ? { ...v, label: e.target.value } : v))
                        )
                      }
                      placeholder="Nombre (ej. 31G × 4 mm)"
                      aria-label={`Nombre de variante ${idx + 1}`}
                      className="col-span-5 min-h-9 px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-md"
                    />
                    <input
                      type="text"
                      value={variant.sku}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) => (i === idx ? { ...v, sku: e.target.value } : v))
                        )
                      }
                      placeholder="SKU"
                      aria-label={`SKU de variante ${idx + 1}`}
                      className="col-span-3 min-h-9 px-2.5 py-1 text-xs font-mono bg-white border border-slate-200 rounded-md"
                    />
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={variant.priceCop}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) =>
                            i === idx ? { ...v, priceCop: Number(e.target.value) || 0 } : v
                          )
                        )
                      }
                      aria-label={`Precio COP de variante ${idx + 1}`}
                      className="col-span-3 min-h-9 px-2.5 py-1 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-md"
                    />
                    <button
                      type="button"
                      onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Eliminar variante ${idx + 1}`}
                      className="col-span-1 min-h-9 inline-flex items-center justify-center text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Highlights & Includes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
            <div>
              <label htmlFor="prod-highlights" className="block text-xs font-semibold text-slate-700 mb-1">
                Puntos clave (uno por línea, máx. 6)
              </label>
              <textarea
                id="prod-highlights"
                rows={3}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                placeholder={'Resultados en 5 s\n1.000 memorias\nSin codificación'}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="prod-includes" className="block text-xs font-semibold text-slate-700 mb-1">
                Contenido del empaque (uno por línea)
              </label>
              <textarea
                id="prod-includes"
                rows={3}
                value={includesText}
                onChange={(e) => setIncludesText(e.target.value)}
                placeholder={'1 Equipo\n1 Manual en español'}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-10 px-5 py-2 text-sm font-semibold btn-brand rounded-lg cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Guardando...' : isEditing ? 'Guardar cambios' : 'Crear producto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
