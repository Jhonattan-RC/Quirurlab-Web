import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Building2,
  Check,
  CloudUpload,
  ExternalLink,
  FileSpreadsheet,
  Inbox,
  LogOut,
  Palette,
  Pencil,
  Percent,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  Truck,
  Upload,
} from 'lucide-react';
import {
  CATEGORY_TABS,
  QUIRURLAB_LOGO_URL,
  type Product,
  type ProductCategoryId,
} from '../data/products';
import {
  applyBulkPriceAdjustment,
  BRAND_ACCENT_PRESETS,
  DEFAULT_SITE_CONFIG,
  normalizePhoneRaw,
  type SiteConfig,
} from '../data/siteConfig';
import { OWNER_ADMIN_EMAIL, signInAdminWithGoogle, signOutAdmin } from '../firebase';
import {
  deleteProductFromFirestore,
  deleteQuoteFromFirestore,
  saveMultipleProductsToFirestore,
  saveProductToFirestore,
  saveSiteConfigToFirestore,
  seedInitialStorefrontToFirestore,
  subscribeAdminQuotes,
  updateQuoteStatusInFirestore,
  type QuoteStatus,
  type StoredQuote,
} from '../services/firestoreService';
import { compressImageFileToDataUrl } from '../utils/imageCompress';
import {
  CLIENT_TYPE_LABELS,
  CONTACT_PREFERENCE_LABELS,
  formatCop,
} from '../utils/quoteCalculator';
import { AdminProductModal } from './AdminProductModal';
import { ProductImage } from './ProductImage';

type AdminTab = 'productos' | 'diseno' | 'empresa' | 'cotizaciones';

interface AdminPanelProps {
  user: User | null;
  authLoading: boolean;
  isAdmin: boolean;
  products: Product[];
  isProductsSynced: boolean;
  siteConfig: SiteConfig;
  onExitAdmin: () => void;
}

const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  nuevo: 'Nuevo pedido',
  contactado: 'Contactado',
  cotizado: 'Confirmado',
  cerrado: 'Despachado / Cerrado',
};

const QUOTE_STATUS_STYLES: Record<QuoteStatus, string> = {
  nuevo: 'text-blue-700 font-semibold',
  contactado: 'text-amber-700 font-semibold',
  cotizado: 'text-indigo-700 font-semibold',
  cerrado: 'text-emerald-700 font-semibold',
};

export function AdminPanel({
  user,
  authLoading,
  isAdmin,
  products,
  isProductsSynced,
  siteConfig,
  onExitAdmin,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('productos');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ProductCategoryId>('todos');
  const [priceDrafts, setPriceDrafts] = useState<Record<string, number>>({});
  const [variantDrafts, setVariantDrafts] = useState<Record<string, Record<string, number>>>({});
  const [expandedProductId, setExpandedProductId] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Bulk percentage adjustment
  const [bulkPercent, setBulkPercent] = useState('5');
  const [bulkCategory, setBulkCategory] = useState<ProductCategoryId>('todos');
  const [bulkConfirming, setBulkConfirming] = useState(false);

  // Design & Company drafts
  const [configDraft, setConfigDraft] = useState<SiteConfig>(siteConfig);
  const [configDirty, setConfigDirty] = useState(false);

  // Quotes state (subscribed only when verified admin)
  const [quotes, setQuotes] = useState<StoredQuote[]>([]);
  const [quoteStatusFilter, setQuoteStatusFilter] = useState<QuoteStatus | 'todas'>('todas');
  const [quotesError, setQuotesError] = useState<string | null>(null);

  // Operation feedback
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const autoSeedAttemptedRef = useRef(false);

  useEffect(() => {
    if (!configDirty) {
      setConfigDraft(siteConfig);
    }
  }, [siteConfig, configDirty]);

  // Automatically initialize the 14-product catalog in Firestore the first time a verified admin enters
  useEffect(() => {
    if (!isAdmin || !user || isProductsSynced || autoSeedAttemptedRef.current) {
      return;
    }
    autoSeedAttemptedRef.current = true;
    void seedInitialStorefrontToFirestore(user.uid)
      .then(() => {
        setStatusBanner({
          type: 'ok',
          text: 'Catálogo inicial de 14 productos conectado a la nube. Ya puedes editar cualquier precio o texto.',
        });
      })
      .catch((err) => {
        autoSeedAttemptedRef.current = false;
        setStatusBanner({
          type: 'err',
          text:
            err instanceof Error
              ? `No se pudo inicializar el catálogo automáticamente: ${err.message}`
              : 'No se pudo inicializar el catálogo en la nube.',
        });
      });
  }, [isAdmin, user, isProductsSynced]);

  useEffect(() => {
    if (!isAdmin) {
      setQuotes([]);
      return;
    }
    const unsubscribe = subscribeAdminQuotes(
      (list) => {
        setQuotes(list);
        setQuotesError(null);
      },
      (err) => {
        setQuotesError(err.message);
      }
    );
    return unsubscribe;
  }, [isAdmin]);

  useEffect(() => {
    if (!statusBanner) return;
    const timer = window.setTimeout(() => setStatusBanner(null), 4500);
    return () => window.clearTimeout(timer);
  }, [statusBanner]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'todos' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, categoryFilter]);

  const filteredQuotes = useMemo(() => {
    if (quoteStatusFilter === 'todas') return quotes;
    return quotes.filter((q) => q.status === quoteStatusFilter);
  }, [quotes, quoteStatusFilter]);

  const newQuotesCount = useMemo(
    () => quotes.filter((q) => q.status === 'nuevo').length,
    [quotes]
  );

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInAdminWithGoogle();
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        setAuthError(
          'Tu navegador bloqueó la ventana emergente de Google. Usa el botón «Abrir panel en nueva pestaña» debajo o permite ventanas emergentes.'
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(
          'La ventana de inicio de sesión se cerró antes de completar el acceso. Intenta nuevamente.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Este dominio (${window.location.hostname}) no está autorizado en Firebase Authentication. Abre la aplicación desde su URL principal.`
        );
      } else {
        setAuthError(
          `No se pudo iniciar sesión con Google${code ? ` (${code})` : ''}. Intenta abrir el panel en una nueva pestaña.`
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSeedCloud = async () => {
    if (!user) return;
    setBusyKey('seed');
    try {
      await seedInitialStorefrontToFirestore(user.uid);
      setStatusBanner({
        type: 'ok',
        text: 'Catálogo inicial de 14 productos y configuración sincronizados en la nube.',
      });
    } catch (err) {
      setStatusBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error al sincronizar catálogo.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  // Safely persists a product edit; if cloud hasn't been seeded yet, seeds all 14 products together
  const persistProductSafely = async (nextProduct: Product, uid: string) => {
    if (!isProductsSynced) {
      const merged = products.some((p) => p.id === nextProduct.id)
        ? products.map((p) => (p.id === nextProduct.id ? nextProduct : p))
        : [...products, nextProduct];
      await saveMultipleProductsToFirestore(merged, uid);
      return;
    }
    await saveProductToFirestore(nextProduct, uid);
  };

  const handleQuickSavePrice = async (product: Product) => {
    if (!user) return;
    setBusyKey(`price-${product.id}`);
    try {
      const nextVariants = product.variants?.map((v) => ({
        ...v,
        priceCop:
          variantDrafts[product.id]?.[v.id] !== undefined
            ? Math.max(0, Math.round(variantDrafts[product.id][v.id]))
            : v.priceCop,
      }));
      const nextUnitPrice =
        nextVariants && nextVariants.length > 0
          ? Math.min(...nextVariants.map((v) => v.priceCop))
          : priceDrafts[product.id] !== undefined
            ? Math.max(0, Math.round(priceDrafts[product.id]))
            : product.unitPriceCop;

      await persistProductSafely(
        {
          ...product,
          unitPriceCop: nextUnitPrice,
          variants: nextVariants,
        },
        user.uid
      );

      setPriceDrafts((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
      setVariantDrafts((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });

      setStatusBanner({
        type: 'ok',
        text: `Precio actualizado: ${product.name} (${formatCop(nextUnitPrice)}).`,
      });
    } catch (err) {
      setStatusBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'No se pudo actualizar el precio.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleProductVisibility = async (product: Product) => {
    if (!user) return;
    setBusyKey(`vis-${product.id}`);
    try {
      await persistProductSafely(
        {
          ...product,
          active: product.active === false ? true : false,
        },
        user.uid
      );
      setStatusBanner({
        type: 'ok',
        text:
          product.active === false
            ? `${product.name} activado en el catálogo.`
            : `${product.name} ocultado del catálogo público.`,
      });
    } catch (err) {
      setStatusBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error al cambiar visibilidad.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveModalProduct = async (nextProduct: Product) => {
    if (!user) return;
    setBusyKey('modal-save');
    try {
      await persistProductSafely(nextProduct, user.uid);
      setStatusBanner({
        type: 'ok',
        text: `Producto "${nextProduct.name}" guardado correctamente.`,
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    setBusyKey(`del-${product.id}`);
    try {
      await deleteProductFromFirestore(product.id);
      setConfirmDeleteId(null);
      setStatusBanner({ type: 'ok', text: `Producto "${product.name}" eliminado.` });
    } catch (err) {
      setStatusBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'No se pudo eliminar el producto.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleApplyBulkPercent = async () => {
    if (!user) return;
    const pct = Number(bulkPercent);
    if (!Number.isFinite(pct) || pct === 0) return;
    setBusyKey('bulk');
    try {
      const updated = applyBulkPriceAdjustment(
        products,
        pct,
        bulkCategory === 'todos' ? 'todos' : bulkCategory
      );
      await saveMultipleProductsToFirestore(updated, user.uid);
      setBulkConfirming(false);
      setStatusBanner({
        type: 'ok',
        text: `Ajuste de ${pct > 0 ? `+${pct}%` : `${pct}%`} aplicado y guardado en la nube.`,
      });
    } catch (err) {
      setStatusBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'No se pudo aplicar el ajuste masivo.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleConfigChange = <K extends keyof SiteConfig>(field: K, value: SiteConfig[K]) => {
    setConfigDraft((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'primaryWhatsappDisplay' && typeof value === 'string') {
        const raw = normalizePhoneRaw(value);
        if (raw.length >= 7) {
          next.primaryWhatsappRaw = raw;
        }
      }
      if (field === 'secondaryPhoneDisplay' && typeof value === 'string') {
        next.secondaryPhoneRaw = normalizePhoneRaw(value);
      }
      return next;
    });
    setConfigDirty(true);
  };

  const handleHeroImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1280, 0.8);
      handleConfigChange('heroImageUrl', dataUrl);
    } catch (err) {
      setStatusBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error al subir imagen.',
      });
    }
  };

  const handleSaveSiteConfig = async () => {
    if (!user) return;
    setBusyKey('config');
    try {
      const saved = await saveSiteConfigToFirestore(configDraft, user.uid);
      setConfigDraft(saved);
      setConfigDirty(false);
      setStatusBanner({
        type: 'ok',
        text: 'Diseño, WhatsApp y configuración de empresa guardados en vivo.',
      });
    } catch (err) {
      setStatusBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'No se pudo guardar la configuración.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleQuoteStatusChange = async (quote: StoredQuote, nextStatus: QuoteStatus) => {
    setBusyKey(`quote-${quote.id}`);
    try {
      await updateQuoteStatusInFirestore(quote.id, nextStatus, quote.notes);
      setStatusBanner({
        type: 'ok',
        text: `Cotización ${quote.quoteCode} marcada como "${QUOTE_STATUS_LABELS[nextStatus]}".`,
      });
    } catch (err) {
      setStatusBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error al actualizar estado.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteQuote = async (quote: StoredQuote) => {
    setBusyKey(`del-q-${quote.id}`);
    try {
      await deleteQuoteFromFirestore(quote.id);
      setStatusBanner({ type: 'ok', text: `Cotización ${quote.quoteCode} eliminada.` });
    } catch (err) {
      setStatusBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error al eliminar cotización.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  // Auth Loading or Gate
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <p className="text-sm font-medium text-slate-600">Verificando sesión administrativa...</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <img
              src={QUIRURLAB_LOGO_URL}
              alt="Quirurlab"
              referrerPolicy="no-referrer"
              className="h-9 w-auto object-contain"
            />
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Volver a la tienda</span>
            </button>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-slate-950 tracking-tight">
              Panel Administrativo
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Inicia sesión con tu cuenta autorizada de Google para editar precios, gestionar fotos
              del catálogo, cambiar colores/textos, actualizar números de WhatsApp y ver cotizaciones
              recibidas.
            </p>
          </div>

          {user && !isAdmin && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2"
            >
              <p className="font-semibold">Cuenta sin permisos de administrador</p>
              <p>
                Sesión actual: <span className="font-mono">{user.email}</span>. Inicia sesión con la
                cuenta propietaria (<span className="font-mono">{OWNER_ADMIN_EMAIL}</span>).
              </p>
              <button
                type="button"
                onClick={() => void signOutAdmin()}
                className="text-amber-950 font-semibold underline underline-offset-4 cursor-pointer"
              >
                Cerrar sesión y cambiar cuenta
              </button>
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
            >
              {authError}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleSignIn}
              className="w-full min-h-12 px-5 py-3 text-sm font-semibold btn-brand rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>
                {signingIn ? 'Abriendo acceso con Google...' : 'Iniciar sesión con Google'}
              </span>
            </button>

            <a
              href="#admin"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-10 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Abrir panel en nueva pestaña</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          <p className="text-xs text-slate-500 text-center leading-relaxed">
            No necesitas subir la web a otro servidor: inicia sesión con{' '}
            <span className="font-mono text-slate-700">{OWNER_ADMIN_EMAIL}</span> y tus cambios se
            guardarán en vivo automáticamente.
          </p>
        </div>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: typeof FileSpreadsheet; count?: number }[] = [
    { id: 'productos', label: 'Precios y Catálogo', icon: FileSpreadsheet, count: products.length },
    { id: 'diseno', label: 'Diseño y Envíos', icon: Palette },
    { id: 'empresa', label: 'Empresa y WhatsApp', icon: Building2 },
    { id: 'cotizaciones', label: 'Pedidos y Cotizaciones', icon: Inbox, count: newQuotesCount || undefined },
  ];

  const activeTabTitle = navItems.find((n) => n.id === activeTab)?.label ?? '';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col shrink-0">
        <div className="px-5 h-16 border-b border-slate-200 flex items-center justify-between gap-3">
          <img
            src={QUIRURLAB_LOGO_URL}
            alt="Quirurlab"
            referrerPolicy="no-referrer"
            className="h-8 w-auto object-contain"
          />
          <span className="text-xs font-mono text-slate-500">Admin</span>
        </div>

        <nav
          aria-label="Secciones administrativas"
          className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isSelected ? 'page' : undefined}
                className={`min-h-10 px-3.5 py-2 rounded-lg text-sm font-medium flex items-center justify-between gap-3 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-brand-soft text-brand font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto hidden lg:block p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-slate-900 truncate">{user.displayName || 'Administrador'}</p>
            <p className="text-slate-500 truncate font-mono">{user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExitAdmin}
              className="flex-1 min-h-9 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ver tienda</span>
            </button>
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              aria-label="Cerrar sesión"
              className="min-h-9 min-w-9 inline-flex items-center justify-center text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, max 1-2 actions on right */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-slate-500 hidden sm:inline">Panel Quirurlab</span>
            <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
            <h1 className="font-bold text-slate-950 truncate">{activeTabTitle}</h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onExitAdmin}
              className="lg:hidden min-h-9 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg whitespace-nowrap cursor-pointer"
            >
              Ver tienda
            </button>

            {activeTab === 'productos' && (
              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setProductModalOpen(true);
                }}
                className="min-h-10 px-4 py-2 text-xs sm:text-sm font-semibold btn-brand rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Nuevo producto</span>
              </button>
            )}

            {(activeTab === 'diseno' || activeTab === 'empresa') && (
              <button
                type="button"
                disabled={busyKey === 'config'}
                onClick={handleSaveSiteConfig}
                className="min-h-10 px-4 py-2 text-xs sm:text-sm font-semibold btn-brand rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>{busyKey === 'config' ? 'Guardando...' : 'Guardar cambios'}</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full space-y-6">
          {statusBanner && (
            <div
              role="status"
              className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 ${
                statusBanner.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              <span>{statusBanner.text}</span>
              <button
                type="button"
                onClick={() => setStatusBanner(null)}
                className="text-xs underline underline-offset-2 cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          )}

          {/* First-time Cloud Sync Prompt */}
          {!isProductsSynced && activeTab === 'productos' && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-950">
                  Inicializar catálogo en la nube (Firestore)
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Guarda los 14 productos iniciales y la configuración actual en tu base de datos
                  para habilitar ajustes masivos y sincronización inmediata.
                </p>
              </div>
              <button
                type="button"
                disabled={busyKey === 'seed'}
                onClick={handleSeedCloud}
                className="min-h-10 px-4 py-2 text-xs font-semibold btn-brand rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                <CloudUpload className="w-4 h-4" aria-hidden="true" />
                <span>{busyKey === 'seed' ? 'Sincronizando...' : 'Cargar catálogo en la nube'}</span>
              </button>
            </div>
          )}

          {/* TAB 1: PRECIOS Y CATÁLOGO */}
          {activeTab === 'productos' && (
            <div className="space-y-6">
              {/* Filters + Bulk Price Adjustment Bar */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search
                      className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar por nombre, SKU o marca..."
                      aria-label="Buscar producto en tabla administrativa"
                      className="w-full min-h-10 pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>

                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value as ProductCategoryId)}
                    aria-label="Filtrar categoría"
                    className="min-h-10 px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {CATEGORY_TABS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Bulk % Price Adjustment */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <Percent className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />
                    <span className="font-semibold text-slate-800">Ajuste masivo de precios:</span>
                    <input
                      type="number"
                      step={1}
                      min={-50}
                      max={100}
                      value={bulkPercent}
                      onChange={(e) => setBulkPercent(e.target.value)}
                      aria-label="Porcentaje de ajuste masivo"
                      className="w-20 min-h-9 px-2 py-1 text-xs font-mono tabular-nums border border-slate-200 rounded-md"
                    />
                    <span className="text-slate-500">% en</span>
                    <select
                      value={bulkCategory}
                      onChange={(e) => setBulkCategory(e.target.value as ProductCategoryId)}
                      aria-label="Categoría para ajuste masivo"
                      className="min-h-9 px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-white"
                    >
                      {CATEGORY_TABS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {bulkConfirming ? (
                    <div className="flex items-center gap-2">
                      <span className="text-amber-700 font-medium">
                        ¿Aplicar {Number(bulkPercent) > 0 ? `+${bulkPercent}%` : `${bulkPercent}%`}?
                      </span>
                      <button
                        type="button"
                        disabled={busyKey === 'bulk'}
                        onClick={handleApplyBulkPercent}
                        className="min-h-8 px-3 py-1 font-semibold btn-brand rounded-md cursor-pointer"
                      >
                        Confirmar
                      </button>
                      <button
                        type="button"
                        onClick={() => setBulkConfirming(false)}
                        className="min-h-8 px-2.5 py-1 text-slate-600 hover:text-slate-950 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setBulkConfirming(true)}
                      className="min-h-9 px-3 py-1.5 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      Aplicar ajuste %
                    </button>
                  )}
                </div>
              </div>

              {/* High-Density Price & Catalog Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="py-3 px-4">Producto</th>
                        <th className="py-3 px-3">SKU</th>
                        <th className="py-3 px-3">Precio COP (editable)</th>
                        <th className="py-3 px-3">Estado</th>
                        <th className="py-3 px-4 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {filteredProducts.map((product) => {
                        const hasVariants = Boolean(product.variants && product.variants.length > 0);
                        const draftPrice =
                          priceDrafts[product.id] !== undefined
                            ? priceDrafts[product.id]
                            : product.unitPriceCop;
                        const hasPriceChange =
                          (priceDrafts[product.id] !== undefined &&
                            priceDrafts[product.id] !== product.unitPriceCop) ||
                          Boolean(variantDrafts[product.id]);
                        const isExpanded = expandedProductId === product.id;

                        return (
                          <tr key={product.id} className="hover:bg-slate-50/70 align-top">
                            <td className="py-3.5 px-4">
                              <div className="flex items-start gap-3 min-w-[240px]">
                                <div className="w-12 h-9 rounded-md overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                                  <ProductImage
                                    src={product.imageUrl}
                                    alt={product.name}
                                    fallbackTitle={product.name}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div>
                                  <p className="font-semibold text-slate-950 leading-snug">
                                    {product.name}
                                  </p>
                                  <p className="text-xs text-slate-500 mt-0.5">
                                    {product.brand} · {product.categoryLabel}
                                  </p>
                                  {hasVariants && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedProductId(isExpanded ? null : product.id)
                                      }
                                      className="mt-1 text-xs font-semibold text-brand underline underline-offset-4 cursor-pointer"
                                    >
                                      {isExpanded
                                        ? 'Ocultar precios por variante'
                                        : `Editar ${product.variants?.length} precios de variantes`}
                                    </button>
                                  )}

                                  {isExpanded && product.variants && (
                                    <div className="mt-3 space-y-2 border-t border-slate-200 pt-2.5">
                                      {product.variants.map((variant) => {
                                        const vVal =
                                          variantDrafts[product.id]?.[variant.id] ??
                                          variant.priceCop;
                                        return (
                                          <div
                                            key={variant.id}
                                            className="flex items-center justify-between gap-3 text-xs"
                                          >
                                            <span className="text-slate-700 truncate max-w-[200px]">
                                              {variant.label}
                                            </span>
                                            <input
                                              type="number"
                                              min={0}
                                              step={500}
                                              value={vVal}
                                              onChange={(e) =>
                                                setVariantDrafts((prev) => ({
                                                  ...prev,
                                                  [product.id]: {
                                                    ...(prev[product.id] ?? {}),
                                                    [variant.id]: Number(e.target.value) || 0,
                                                  },
                                                }))
                                              }
                                              aria-label={`Precio de ${variant.label}`}
                                              className="w-28 min-h-8 px-2 py-1 font-mono tabular-nums bg-white border border-slate-300 rounded-md text-right"
                                            />
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                              {product.sku}
                            </td>

                            <td className="py-3.5 px-3 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                {hasVariants ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedProductId(isExpanded ? null : product.id)
                                    }
                                    className="text-left group cursor-pointer"
                                  >
                                    <span className="block text-sm font-bold font-mono tabular-nums text-slate-950 group-hover:text-brand">
                                      Desde{' '}
                                      {formatCop(
                                        Math.min(
                                          ...(product.variants ?? []).map(
                                            (v) =>
                                              variantDrafts[product.id]?.[v.id] ?? v.priceCop
                                          )
                                        )
                                      )}
                                    </span>
                                    <span className="block text-[11px] font-semibold text-brand underline underline-offset-2">
                                      {isExpanded ? 'Cerrar variantes' : 'Clic para editar'}
                                    </span>
                                  </button>
                                ) : (
                                  <input
                                    type="number"
                                    min={0}
                                    step={500}
                                    value={draftPrice}
                                    onChange={(e) =>
                                      setPriceDrafts((prev) => ({
                                        ...prev,
                                        [product.id]: Number(e.target.value) || 0,
                                      }))
                                    }
                                    aria-label={`Precio COP de ${product.name}`}
                                    className="w-28 min-h-9 px-2.5 py-1 text-sm font-mono font-semibold tabular-nums bg-white border border-slate-300 rounded-lg text-right"
                                  />
                                )}

                                {hasPriceChange && (
                                  <button
                                    type="button"
                                    disabled={busyKey === `price-${product.id}`}
                                    onClick={() => handleQuickSavePrice(product)}
                                    className="min-h-9 px-2.5 py-1 text-xs font-semibold btn-brand rounded-lg inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Guardar</span>
                                  </button>
                                )}
                              </div>
                            </td>

                            <td className="py-3.5 px-3 whitespace-nowrap">
                              <button
                                type="button"
                                disabled={busyKey === `vis-${product.id}`}
                                onClick={() => handleToggleProductVisibility(product)}
                                className={`text-xs font-semibold underline underline-offset-4 cursor-pointer ${
                                  product.active === false ? 'text-slate-400' : 'text-emerald-700'
                                }`}
                              >
                                {product.active === false ? 'Oculto' : 'Activo'}
                              </button>
                            </td>

                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              {confirmDeleteId === product.id ? (
                                <div className="inline-flex items-center gap-2 text-xs">
                                  <button
                                    type="button"
                                    disabled={busyKey === `del-${product.id}`}
                                    onClick={() => handleDeleteProduct(product)}
                                    className="px-2.5 py-1 font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md cursor-pointer"
                                  >
                                    Confirmar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1 text-slate-600 hover:text-slate-950 cursor-pointer"
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingProduct(product);
                                      setProductModalOpen(true);
                                    }}
                                    aria-label={`Editar producto completo ${product.name}`}
                                    className="min-h-9 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Editar</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(product.id)}
                                    aria-label={`Eliminar ${product.name}`}
                                    className="min-h-9 min-w-9 inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DISEÑO Y TEXTOS */}
          {activeTab === 'diseno' && (
            <div className="space-y-6">
              {/* Brand Color Accent */}
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-950">Color principal de marca</h2>
                    <p className="text-xs text-slate-500">
                      Se aplica a botones de acción, enlaces destacados y selectores activos.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setConfigDraft(DEFAULT_SITE_CONFIG);
                      setConfigDirty(true);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-950 cursor-pointer self-start sm:self-auto"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Restaurar valores iniciales</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {BRAND_ACCENT_PRESETS.map((preset) => {
                    const selected =
                      configDraft.brandAccent.toUpperCase() === preset.hex.toUpperCase();
                    return (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() => {
                          handleConfigChange('brandAccent', preset.hex);
                          handleConfigChange('brandAccentName', preset.name);
                        }}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-slate-950 bg-slate-50'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <span
                          className="block w-full h-7 rounded-md mb-2"
                          style={{ backgroundColor: preset.hex }}
                        />
                        <span className="block text-xs font-semibold text-slate-900 leading-tight">
                          {preset.name}
                        </span>
                        <span className="block text-[11px] font-mono text-slate-500 mt-0.5">
                          {preset.hex}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <label htmlFor="custom-hex" className="text-xs font-semibold text-slate-700">
                    Color personalizado (Hex):
                  </label>
                  <input
                    id="custom-hex"
                    type="color"
                    value={configDraft.brandAccent}
                    onChange={(e) => {
                      handleConfigChange('brandAccent', e.target.value.toUpperCase());
                      handleConfigChange('brandAccentName', 'Personalizado');
                    }}
                    className="w-10 h-9 rounded border border-slate-200 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={configDraft.brandAccent}
                    onChange={(e) => handleConfigChange('brandAccent', e.target.value.toUpperCase())}
                    aria-label="Código hexadecimal del color"
                    className="w-28 min-h-9 px-2.5 py-1 text-xs font-mono border border-slate-200 rounded-lg"
                  />
                </div>
              </section>

              {/* Hero Copy & Image */}
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-950">Portada principal (Hero)</h2>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 space-y-4">
                    <div>
                      <label htmlFor="cfg-announce" className="block text-xs font-semibold text-slate-700 mb-1">
                        Aviso comercial destacado (opcional — déjalo vacío para ocultarlo)
                      </label>
                      <input
                        id="cfg-announce"
                        type="text"
                        value={configDraft.announcementText}
                        onChange={(e) => handleConfigChange('announcementText', e.target.value)}
                        placeholder="Ej. Promoción del mes: Envío gratis en Cali por compras superiores a $250.000"
                        className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="cfg-kicker" className="block text-xs font-semibold text-slate-700 mb-1">
                        Línea superior (ubicación / beneficios)
                      </label>
                      <input
                        id="cfg-kicker"
                        type="text"
                        value={configDraft.heroKicker}
                        onChange={(e) => handleConfigChange('heroKicker', e.target.value)}
                        className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="cfg-headline" className="block text-xs font-semibold text-slate-700 mb-1">
                        Título principal
                      </label>
                      <input
                        id="cfg-headline"
                        type="text"
                        value={configDraft.heroHeadline}
                        onChange={(e) => handleConfigChange('heroHeadline', e.target.value)}
                        className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="cfg-subtitle" className="block text-xs font-semibold text-slate-700 mb-1">
                        Subtítulo descriptivo
                      </label>
                      <textarea
                        id="cfg-subtitle"
                        rows={3}
                        value={configDraft.heroSubtitle}
                        onChange={(e) => handleConfigChange('heroSubtitle', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="cfg-cta" className="block text-xs font-semibold text-slate-700 mb-1">
                          Texto botón principal
                        </label>
                        <input
                          id="cfg-cta"
                          type="text"
                          value={configDraft.heroPrimaryCta}
                          onChange={(e) => handleConfigChange('heroPrimaryCta', e.target.value)}
                          className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label htmlFor="cfg-featured" className="block text-xs font-semibold text-slate-700 mb-1">
                          Producto destacado en portada
                        </label>
                        <select
                          id="cfg-featured"
                          value={configDraft.featuredProductId}
                          onChange={(e) => handleConfigChange('featuredProductId', e.target.value)}
                          className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.sku} · {p.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-3">
                    <p className="text-xs font-semibold text-slate-700">Imagen de portada</p>
                    <div className="aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                      <ProductImage
                        src={configDraft.heroImageUrl}
                        alt="Vista previa portada"
                        fallbackTitle="Imagen Hero"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <label className="inline-flex items-center justify-center gap-2 w-full min-h-10 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">
                      <Upload className="w-4 h-4" aria-hidden="true" />
                      <span>Subir nueva imagen de portada</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleHeroImageUpload}
                        className="sr-only"
                      />
                    </label>
                    <input
                      type="text"
                      value={configDraft.heroImageUrl}
                      onChange={(e) => handleConfigChange('heroImageUrl', e.target.value)}
                      placeholder="URL de imagen..."
                      aria-label="URL de imagen de portada"
                      className="w-full min-h-9 px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              </section>

              {/* Volume Discount Tiers */}
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-slate-950">Escalas de descuento por volumen</h2>
                  <p className="text-xs text-slate-500">
                    Define a partir de cuántas unidades se activan automáticamente las tarifas mayorista e institucional.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label htmlFor="cfg-w-min" className="block text-xs font-semibold text-slate-700 mb-1">
                      Mínimo Mayorista (uds)
                    </label>
                    <input
                      id="cfg-w-min"
                      type="number"
                      min={2}
                      max={1000}
                      value={configDraft.wholesaleMinUnits}
                      onChange={(e) =>
                        handleConfigChange('wholesaleMinUnits', Number(e.target.value) || 6)
                      }
                      className="w-full min-h-10 px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-w-pct" className="block text-xs font-semibold text-slate-700 mb-1">
                      Descuento Mayorista (%)
                    </label>
                    <input
                      id="cfg-w-pct"
                      type="number"
                      min={0}
                      max={50}
                      value={configDraft.wholesaleDiscountPercent}
                      onChange={(e) =>
                        handleConfigChange('wholesaleDiscountPercent', Number(e.target.value) || 0)
                      }
                      className="w-full min-h-10 px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-i-min" className="block text-xs font-semibold text-slate-700 mb-1">
                      Mínimo Institucional (uds)
                    </label>
                    <input
                      id="cfg-i-min"
                      type="number"
                      min={3}
                      max={5000}
                      value={configDraft.institutionalMinUnits}
                      onChange={(e) =>
                        handleConfigChange('institutionalMinUnits', Number(e.target.value) || 25)
                      }
                      className="w-full min-h-10 px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-i-pct" className="block text-xs font-semibold text-slate-700 mb-1">
                      Descuento Institucional (%)
                    </label>
                    <input
                      id="cfg-i-pct"
                      type="number"
                      min={0}
                      max={60}
                      value={configDraft.institutionalDiscountPercent}
                      onChange={(e) =>
                        handleConfigChange(
                          'institutionalDiscountPercent',
                          Number(e.target.value) || 0
                        )
                      }
                      className="w-full min-h-10 px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              </section>

              {/* Shipping & Delivery Policy */}
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-start gap-2.5">
                  <Truck className="w-5 h-5 text-brand shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h2 className="text-base font-bold text-slate-950">
                      Tarifas de domicilios en Cali y envíos nacionales
                    </h2>
                    <p className="text-xs text-slate-500">
                      Define el monto mínimo para domicilio gratis en Cali y las tarifas que verán tus clientes al hacer un pedido.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label htmlFor="cfg-cali-free" className="block text-xs font-semibold text-slate-700 mb-1">
                      Mínimo gratis en Cali (COP)
                    </label>
                    <input
                      id="cfg-cali-free"
                      type="number"
                      min={0}
                      step={5000}
                      value={configDraft.caliFreeShippingMinCop}
                      onChange={(e) =>
                        handleConfigChange('caliFreeShippingMinCop', Number(e.target.value) || 0)
                      }
                      className="w-full min-h-10 px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-cali-fee" className="block text-xs font-semibold text-slate-700 mb-1">
                      Domicilio en Cali si es menor (COP)
                    </label>
                    <input
                      id="cfg-cali-fee"
                      type="number"
                      min={0}
                      step={1000}
                      value={configDraft.caliShippingCostCop}
                      onChange={(e) =>
                        handleConfigChange('caliShippingCostCop', Number(e.target.value) || 0)
                      }
                      className="w-full min-h-10 px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-other-min" className="block text-xs font-semibold text-slate-700 mb-1">
                      Otras ciudades desde (COP)
                    </label>
                    <input
                      id="cfg-other-min"
                      type="number"
                      min={0}
                      step={1000}
                      value={configDraft.otherCityShippingMinCop}
                      onChange={(e) =>
                        handleConfigChange('otherCityShippingMinCop', Number(e.target.value) || 0)
                      }
                      className="w-full min-h-10 px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-other-max" className="block text-xs font-semibold text-slate-700 mb-1">
                      Otras ciudades hasta (COP)
                    </label>
                    <input
                      id="cfg-other-max"
                      type="number"
                      min={0}
                      step={1000}
                      value={configDraft.otherCityShippingMaxCop}
                      onChange={(e) =>
                        handleConfigChange('otherCityShippingMaxCop', Number(e.target.value) || 0)
                      }
                      className="w-full min-h-10 px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: EMPRESA Y WHATSAPP */}
          {activeTab === 'empresa' && (
            <div className="space-y-6">
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div>
                  <h2 className="text-base font-bold text-slate-950">Líneas de WhatsApp y Asesoría</h2>
                  <p className="text-xs text-slate-500">
                    El número principal recibe todos los botones de cotización rápida por WhatsApp del sitio.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="cfg-wa-display" className="block text-xs font-semibold text-slate-700 mb-1">
                      WhatsApp Principal (visible)
                    </label>
                    <input
                      id="cfg-wa-display"
                      type="text"
                      value={configDraft.primaryWhatsappDisplay}
                      onChange={(e) => handleConfigChange('primaryWhatsappDisplay', e.target.value)}
                      placeholder="+57 302 429 7456"
                      className="w-full min-h-10 px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-wa-label" className="block text-xs font-semibold text-slate-700 mb-1">
                      Etiqueta asesor principal
                    </label>
                    <input
                      id="cfg-wa-label"
                      type="text"
                      value={configDraft.primaryAdvisorLabel}
                      onChange={(e) => handleConfigChange('primaryAdvisorLabel', e.target.value)}
                      placeholder="Asesor comercial principal"
                      className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-sec-display" className="block text-xs font-semibold text-slate-700 mb-1">
                      Línea secundaria / Facturación (visible)
                    </label>
                    <input
                      id="cfg-sec-display"
                      type="text"
                      value={configDraft.secondaryPhoneDisplay}
                      onChange={(e) => handleConfigChange('secondaryPhoneDisplay', e.target.value)}
                      placeholder="+57 315 211 2207"
                      className="w-full min-h-10 px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-sec-label" className="block text-xs font-semibold text-slate-700 mb-1">
                      Etiqueta línea secundaria
                    </label>
                    <input
                      id="cfg-sec-label"
                      type="text"
                      value={configDraft.secondaryPhoneLabel}
                      onChange={(e) => handleConfigChange('secondaryPhoneLabel', e.target.value)}
                      className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cfg-wa-greeting" className="block text-xs font-semibold text-slate-700 mb-1">
                    Mensaje inicial predeterminado de WhatsApp
                  </label>
                  <input
                    id="cfg-wa-greeting"
                    type="text"
                    value={configDraft.whatsappGreeting}
                    onChange={(e) => handleConfigChange('whatsappGreeting', e.target.value)}
                    className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </section>

              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-950">Información Corporativa y DIAN</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="cfg-legal" className="block text-xs font-semibold text-slate-700 mb-1">
                      Razón social
                    </label>
                    <input
                      id="cfg-legal"
                      type="text"
                      value={configDraft.legalName}
                      onChange={(e) => handleConfigChange('legalName', e.target.value)}
                      className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-nit" className="block text-xs font-semibold text-slate-700 mb-1">
                      NIT
                    </label>
                    <input
                      id="cfg-nit"
                      type="text"
                      value={configDraft.nit}
                      onChange={(e) => handleConfigChange('nit', e.target.value)}
                      className="w-full min-h-10 px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-email" className="block text-xs font-semibold text-slate-700 mb-1">
                      Correo comercial
                    </label>
                    <input
                      id="cfg-email"
                      type="email"
                      value={configDraft.email}
                      onChange={(e) => handleConfigChange('email', e.target.value)}
                      className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-schedule" className="block text-xs font-semibold text-slate-700 mb-1">
                      Horario de atención
                    </label>
                    <input
                      id="cfg-schedule"
                      type="text"
                      value={configDraft.schedule}
                      onChange={(e) => handleConfigChange('schedule', e.target.value)}
                      className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="cfg-address" className="block text-xs font-semibold text-slate-700 mb-1">
                    Dirección sede principal
                  </label>
                  <input
                    id="cfg-address"
                    type="text"
                    value={configDraft.address}
                    onChange={(e) => handleConfigChange('address', e.target.value)}
                    className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="cfg-regime" className="block text-xs font-semibold text-slate-700 mb-1">
                      Régimen tributario
                    </label>
                    <input
                      id="cfg-regime"
                      type="text"
                      value={configDraft.taxRegime}
                      onChange={(e) => handleConfigChange('taxRegime', e.target.value)}
                      className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-benefit" className="block text-xs font-semibold text-slate-700 mb-1">
                      Nota beneficio tributario
                    </label>
                    <input
                      id="cfg-benefit"
                      type="text"
                      value={configDraft.taxBenefit}
                      onChange={(e) => handleConfigChange('taxBenefit', e.target.value)}
                      className="w-full min-h-10 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* TAB 4: PEDIDOS Y COTIZACIONES RECIBIDAS */}
          {activeTab === 'cotizaciones' && (
            <div className="space-y-5">
              {/* Order Control KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {(['nuevo', 'contactado', 'cotizado', 'cerrado'] as const).map((st) => {
                  const count = quotes.filter((q) => q.status === st).length;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setQuoteStatusFilter(quoteStatusFilter === st ? 'todas' : st)}
                      className={`text-left bg-white border rounded-xl p-4 transition-colors cursor-pointer ${
                        quoteStatusFilter === st
                          ? 'border-brand-solid bg-brand-soft/40'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-xs text-slate-500 font-medium">{QUOTE_STATUS_LABELS[st]}</p>
                      <p className="text-2xl font-bold font-mono tabular-nums text-slate-950 mt-1">
                        {count}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
                  {(['todas', 'nuevo', 'contactado', 'cotizado', 'cerrado'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setQuoteStatusFilter(st)}
                      className={`min-h-8 px-3 py-1 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                        quoteStatusFilter === st
                          ? 'bg-white text-slate-950 shadow-xs'
                          : 'text-slate-600 hover:text-slate-950'
                      }`}
                    >
                      {st === 'todas' ? `Todos (${quotes.length})` : QUOTE_STATUS_LABELS[st]}
                    </button>
                  ))}
                </div>
              </div>

              {quotesError && (
                <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  Error al consultar pedidos: {quotesError}
                </div>
              )}

              {filteredQuotes.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
                  <Inbox className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-slate-950">
                    No hay pedidos registrados en esta vista
                  </h3>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Cada vez que un cliente realice un pedido o cotización en tu sitio web, sus
                    datos de contacto, ciudad, dirección y productos aparecerán aquí al instante
                    para que un asesor lo confirme por WhatsApp o llamada.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredQuotes.map((quote) => {
                    const clientPhoneRaw = normalizePhoneRaw(quote.phone);
                    const replyUrl = clientPhoneRaw
                      ? `https://wa.me/${clientPhoneRaw}?text=${encodeURIComponent(
                          `Hola ${quote.fullName}, te escribimos de ${siteConfig.legalName} para confirmar tu pedido ${quote.quoteCode} con entrega en ${quote.city}.`
                        )}`
                      : null;
                    const createdLabel = quote.createdAt?.toDate
                      ? quote.createdAt.toDate().toLocaleString('es-CO', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })
                      : null;

                    return (
                      <article
                        key={quote.id}
                        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              <span className="font-mono font-semibold text-slate-900">
                                {quote.quoteCode}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className={QUOTE_STATUS_STYLES[quote.status]}>
                                {QUOTE_STATUS_LABELS[quote.status]}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{CLIENT_TYPE_LABELS[quote.clientType]}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-slate-800">{quote.city}</span>
                              {createdLabel && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{createdLabel}</span>
                                </>
                              )}
                            </div>
                            <h3 className="text-base font-bold text-slate-950">
                              {quote.fullName}
                              {quote.organization ? ` — ${quote.organization}` : ''}
                            </h3>
                            <p className="text-xs text-slate-600 font-mono">
                              {quote.phone} · {quote.email}
                            </p>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-700 pt-0.5">
                              <span>
                                <strong>Contacto preferido:</strong>{' '}
                                <span className="text-brand font-semibold">
                                  {CONTACT_PREFERENCE_LABELS[quote.contactPreference ?? 'ambos']}
                                </span>
                              </span>
                              {quote.deliveryAddress && (
                                <span>
                                  <strong>Dirección:</strong> {quote.deliveryAddress}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <select
                              value={quote.status}
                              disabled={busyKey === `quote-${quote.id}`}
                              onChange={(e) =>
                                handleQuoteStatusChange(quote, e.target.value as QuoteStatus)
                              }
                              aria-label={`Cambiar estado de ${quote.quoteCode}`}
                              className="min-h-9 px-2.5 py-1 text-xs font-semibold border border-slate-200 rounded-lg bg-white"
                            >
                              <option value="nuevo">Nuevo pedido</option>
                              <option value="contactado">Contactado</option>
                              <option value="cotizado">Confirmado</option>
                              <option value="cerrado">Despachado / Cerrado</option>
                            </select>

                            {clientPhoneRaw && (
                              <a
                                href={`tel:+${clientPhoneRaw}`}
                                className="min-h-9 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Llamar</span>
                              </a>
                            )}

                            {replyUrl && (
                              <a
                                href={replyUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-9 px-3 py-1.5 text-xs font-semibold btn-brand rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <span>WhatsApp</span>
                                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                              </a>
                            )}

                            <button
                              type="button"
                              onClick={() => handleDeleteQuote(quote)}
                              aria-label={`Eliminar pedido ${quote.quoteCode}`}
                              className="min-h-9 min-w-9 inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {quote.items.length > 0 && (
                          <div className="border-t border-slate-100 pt-3 space-y-1.5 text-xs">
                            {quote.items.map((item, idx) => (
                              <div key={`${item.key}-${idx}`} className="flex justify-between gap-4">
                                <span className="text-slate-700">
                                  <strong className="font-mono tabular-nums">{item.quantity}×</strong>{' '}
                                  {item.name}
                                  {item.variantLabel ? ` (${item.variantLabel})` : ''}
                                </span>
                                <span className="font-mono tabular-nums text-slate-900">
                                  {formatCop(item.unitPriceCop * item.quantity)}
                                </span>
                              </div>
                            ))}
                            {quote.shippingLabel && (
                              <div className="flex justify-between text-slate-600 pt-1">
                                <span>Envío</span>
                                <span className="font-medium text-slate-900">
                                  {quote.shippingLabel}
                                </span>
                              </div>
                            )}
                            <div className="flex justify-between pt-2 border-t border-slate-100 text-sm font-bold text-slate-950">
                              <span>
                                Total estimado ({quote.totalUnits} uds · {quote.tierLabel})
                              </span>
                              <span className="font-mono tabular-nums">
                                {quote.grandTotalMinCop === quote.grandTotalMaxCop
                                  ? `${formatCop(quote.grandTotalMinCop)} COP`
                                  : `${formatCop(quote.grandTotalMinCop)} – ${formatCop(
                                      quote.grandTotalMaxCop
                                    )} COP`}
                              </span>
                            </div>
                          </div>
                        )}

                        {quote.notes && (
                          <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100">
                            <strong>Notas:</strong> {quote.notes}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      <AdminProductModal
        open={productModalOpen}
        product={editingProduct}
        nextSortOrder={products.length + 1}
        saving={busyKey === 'modal-save'}
        onClose={() => setProductModalOpen(false)}
        onSave={handleSaveModalProduct}
      />
    </div>
  );
}
