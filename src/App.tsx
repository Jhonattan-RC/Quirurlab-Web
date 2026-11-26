import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  PRODUCTS,
  type Product,
  type ProductCategoryId,
  type ProductVariant,
} from './data/products';
import {
  DEFAULT_SITE_CONFIG,
  resolveAccentTokens,
  type SiteConfig,
} from './data/siteConfig';
import { auth } from './firebase';
import {
  checkIsUserAdmin,
  subscribeProducts,
  subscribeSiteConfig,
} from './services/firestoreService';
import { calculateQuoteSummary, type QuoteItem } from './utils/quoteCalculator';
import { AdminPanel } from './components/AdminPanel';
import { CatalogSection } from './components/CatalogSection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { LeadCaptureSection } from './components/LeadCaptureSection';
import { ProductDetailModal } from './components/ProductDetailModal';
import { QuoteDrawer } from './components/QuoteDrawer';
import { SolutionsSection } from './components/SolutionsSection';

const STORAGE_KEY = 'quirurlab_quote_items_v1';

function loadSavedQuoteItems(): QuoteItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function isAdminHashActive(): boolean {
  return window.location.hash.toLowerCase() === '#admin';
}

export default function App() {
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [isProductsSynced, setIsProductsSynced] = useState(false);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);

  const [adminView, setAdminView] = useState<boolean>(isAdminHashActive);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<ProductCategoryId>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [pricingPreview, setPricingPreview] = useState<'unit' | 'wholesale'>('unit');
  const [quoteItems, setQuoteItems] = useState<QuoteItem[]>(loadSavedQuoteItems);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Sync live catalog and storefront config from Firestore
  useEffect(() => {
    const unsubProducts = subscribeProducts((nextProducts, synced) => {
      setProducts(nextProducts);
      setIsProductsSynced(synced);
    });
    const unsubConfig = subscribeSiteConfig((nextConfig) => {
      setSiteConfig(nextConfig);
    });
    return () => {
      unsubProducts();
      unsubConfig();
    };
  }, []);

  // Track Firebase Auth + Admin role
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        const adminStatus = await checkIsUserAdmin(user);
        setIsAdmin(adminStatus);
      } else {
        setIsAdmin(false);
      }
      setAuthLoading(false);
    });
    return unsubAuth;
  }, []);

  // Hash navigation for #admin
  useEffect(() => {
    const onHashChange = () => {
      setAdminView(isAdminHashActive());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Apply dynamic brand accent tokens to CSS custom properties
  useEffect(() => {
    const tokens = resolveAccentTokens(siteConfig.brandAccent);
    const root = document.documentElement;
    root.style.setProperty('--brand-primary', tokens.hex);
    root.style.setProperty('--brand-primary-hover', tokens.hover);
    root.style.setProperty('--brand-primary-text', tokens.text);
    root.style.setProperty('--brand-primary-soft', tokens.soft);
    root.style.setProperty('--brand-primary-border', tokens.border);
  }, [siteConfig.brandAccent]);

  // Keep saved quote prices fresh when admin edits catalog prices
  useEffect(() => {
    setQuoteItems((prev) => {
      if (prev.length === 0) return prev;
      let changed = false;
      const refreshed = prev.map((item) => {
        const prod = products.find((p) => p.id === item.productId);
        if (!prod) return item;
        const variantId = item.key.includes('::') ? item.key.split('::')[1] : undefined;
        const matchedVariant = variantId
          ? prod.variants?.find((v) => v.id === variantId)
          : undefined;
        const latestPrice = matchedVariant ? matchedVariant.priceCop : prod.unitPriceCop;
        if (latestPrice !== item.unitPriceCop || prod.name !== item.name) {
          changed = true;
          return { ...item, unitPriceCop: latestPrice, name: prod.name };
        }
        return item;
      });
      return changed ? refreshed : prev;
    });
  }, [products]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(quoteItems));
    } catch {
      // Ignore storage quota errors in restricted frames
    }
  }, [quoteItems]);

  useEffect(() => {
    if (!feedbackMessage) return;
    const timer = window.setTimeout(() => setFeedbackMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [feedbackMessage]);

  const discountConfig = useMemo(
    () => ({
      wholesaleMinUnits: siteConfig.wholesaleMinUnits,
      wholesaleDiscountPercent: siteConfig.wholesaleDiscountPercent,
      institutionalMinUnits: siteConfig.institutionalMinUnits,
      institutionalDiscountPercent: siteConfig.institutionalDiscountPercent,
    }),
    [siteConfig]
  );

  const quoteSummary = useMemo(
    () => calculateQuoteSummary(quoteItems, discountConfig),
    [quoteItems, discountConfig]
  );

  const visibleProducts = useMemo(
    () => products.filter((p) => p.active !== false),
    [products]
  );

  const featuredCombo = useMemo(() => {
    return (
      visibleProducts.find((p) => p.id === siteConfig.featuredProductId) ??
      visibleProducts[0] ??
      PRODUCTS[0]
    );
  }, [visibleProducts, siteConfig.featuredProductId]);

  const handleOpenAdmin = () => {
    window.location.hash = 'admin';
    setAdminView(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleExitAdmin = () => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setAdminView(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleAddProduct = (product: Product, variant?: ProductVariant, quantity = 1) => {
    const chosenVariant = variant ?? product.variants?.[0];
    const key = chosenVariant ? `${product.id}::${chosenVariant.id}` : product.id;
    const sku = chosenVariant ? chosenVariant.sku : product.sku;
    const unitPriceCop = chosenVariant ? chosenVariant.priceCop : product.unitPriceCop;
    const variantLabel = chosenVariant?.label;

    setQuoteItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          sku,
          name: product.name,
          variantLabel,
          unitPriceCop,
          unitLabel: product.unitLabel,
          quantity,
        },
      ];
    });

    setFeedbackMessage(
      `Agregado: ${quantity}× ${product.name}${variantLabel ? ` (${variantLabel})` : ''}`
    );
  };

  const handleUpdateQuantity = (key: string, nextQuantity: number) => {
    if (nextQuantity <= 0) {
      setQuoteItems((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setQuoteItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, quantity: nextQuantity } : item))
    );
  };

  const handleRemoveItem = (key: string) => {
    setQuoteItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handleProceedToForm = () => {
    setDrawerOpen(false);
    const el = document.getElementById('cotizar');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (adminView) {
    return (
      <AdminPanel
        user={authUser}
        authLoading={authLoading}
        isAdmin={isAdmin}
        products={products}
        isProductsSynced={isProductsSynced}
        siteConfig={siteConfig}
        onExitAdmin={handleExitAdmin}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        quoteItemCount={quoteSummary.totalUnits}
        isAdmin={isAdmin}
        onOpenQuoteDrawer={() => setDrawerOpen(true)}
        onOpenAdmin={handleOpenAdmin}
      />

      <main className="flex-1">
        <HeroSection
          siteConfig={siteConfig}
          featuredCombo={featuredCombo}
          onAddFeaturedCombo={() => handleAddProduct(featuredCombo, undefined, 1)}
          onOpenFeaturedSpecs={() => setActiveProduct(featuredCombo)}
        />

        <CatalogSection
          products={visibleProducts}
          siteConfig={siteConfig}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          pricingPreview={pricingPreview}
          onPricingPreviewChange={setPricingPreview}
          quoteItems={quoteItems}
          onAddProduct={handleAddProduct}
          onUpdateQuantity={handleUpdateQuantity}
          onOpenProductDetail={setActiveProduct}
        />

        <SolutionsSection siteConfig={siteConfig} />

        <LeadCaptureSection
          siteConfig={siteConfig}
          quoteItems={quoteItems}
          quoteSummary={quoteSummary}
          onOpenQuoteDrawer={() => setDrawerOpen(true)}
          onClearQuote={() => setQuoteItems([])}
        />
      </main>

      <Footer siteConfig={siteConfig} onOpenAdmin={handleOpenAdmin} />

      <ProductDetailModal
        product={activeProduct}
        siteConfig={siteConfig}
        onClose={() => setActiveProduct(null)}
        onAddToQuote={handleAddProduct}
      />

      <QuoteDrawer
        open={drawerOpen}
        siteConfig={siteConfig}
        items={quoteItems}
        summary={quoteSummary}
        onClose={() => setDrawerOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onProceedToForm={handleProceedToForm}
      />

      {/* Non-intrusive live feedback toast when adding items */}
      {feedbackMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 max-w-sm bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 flex items-center justify-between gap-4 text-xs sm:text-sm"
        >
          <span className="truncate">{feedbackMessage}</span>
          <button
            type="button"
            onClick={() => {
              setFeedbackMessage(null);
              setDrawerOpen(true);
            }}
            className="text-blue-300 hover:text-blue-200 font-semibold whitespace-nowrap shrink-0 underline underline-offset-2 cursor-pointer"
          >
            Ver lista
          </button>
        </div>
      )}
    </div>
  );
}
