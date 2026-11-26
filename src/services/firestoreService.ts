import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  CATEGORY_LABELS,
  PRODUCTS,
  type Product,
  type ProductVariant,
} from '../data/products';
import {
  DEFAULT_SITE_CONFIG,
  sanitizeSiteConfig,
  slugifyProductId,
  type SiteConfig,
} from '../data/siteConfig';
import {
  db,
  handleFirestoreError,
  OperationType,
  OWNER_ADMIN_EMAIL,
} from '../firebase';
import type {
  ClientType,
  ContactPreference,
  LeadFormValues,
  QuoteItem,
  QuoteSummary,
  ShippingEstimate,
} from '../utils/quoteCalculator';

export type QuoteStatus = 'nuevo' | 'contactado' | 'cotizado' | 'cerrado';

export interface StoredQuote {
  id: string;
  quoteCode: string;
  clientType: ClientType;
  fullName: string;
  organization: string;
  phone: string;
  contactPreference: ContactPreference;
  email: string;
  city: string;
  deliveryAddress: string;
  notes: string;
  items: QuoteItem[];
  totalUnits: number;
  subtotal: number;
  discountAmount: number;
  total: number;
  shippingLabel: string;
  shippingMinCop: number;
  shippingMaxCop: number;
  grandTotalMinCop: number;
  grandTotalMaxCop: number;
  tierLabel: string;
  status: QuoteStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export async function checkIsUserAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) {
    return false;
  }
  if (user.email?.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists() && adminSnap.data()?.role === 'admin';
  } catch {
    return false;
  }
}

function buildProductWriteDoc(product: Product, uid: string, indexFallback = 100) {
  const safeId = slugifyProductId(product.id || product.name);
  const category = product.category in CATEGORY_LABELS ? product.category : 'glucosa';
  const categoryLabel = (product.categoryLabel?.trim() || CATEGORY_LABELS[category]).slice(0, 60);

  const sanitizedVariants: ProductVariant[] = (product.variants ?? [])
    .slice(0, 20)
    .map((v, idx) => ({
      id: slugifyProductId(v.id || v.label || `var-${idx + 1}`).slice(0, 40),
      label: String(v.label || `Opción ${idx + 1}`).trim().slice(0, 80),
      sku: String(v.sku || `${product.sku}-${idx + 1}`).trim().slice(0, 40),
      priceCop: Math.max(0, Math.min(100000000, Math.round(Number(v.priceCop) || 0))),
    }));

  const safeUnitPrice = Math.max(0, Math.min(100000000, Math.round(Number(product.unitPriceCop) || 0)));

  return {
    id: safeId,
    sku: (String(product.sku || 'QL-NEW').trim() || 'QL-NEW').slice(0, 40),
    name: (String(product.name || 'Producto').trim() || 'Producto').slice(0, 160),
    brand: (String(product.brand || 'Quirurlab').trim() || 'Quirurlab').slice(0, 80),
    category,
    categoryLabel,
    shortDescription: (String(product.shortDescription || 'Insumo médico de diagnóstico.').trim()).slice(0, 360),
    fullDescription: (
      String(product.fullDescription || product.shortDescription || 'Insumo médico de diagnóstico.').trim()
    ).slice(0, 1500),
    highlights: (product.highlights ?? [])
      .map((h) => String(h).trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 6),
    specs: (product.specs ?? [])
      .map((s) => ({
        label: String(s.label ?? '').trim().slice(0, 80),
        value: String(s.value ?? '').trim().slice(0, 140),
      }))
      .filter((s) => s.label && s.value)
      .slice(0, 12),
    includes: (product.includes ?? [])
      .map((item) => String(item).trim().slice(0, 140))
      .filter(Boolean)
      .slice(0, 12),
    unitPriceCop: safeUnitPrice,
    unitLabel: (String(product.unitLabel || 'Unidad').trim() || 'Unidad').slice(0, 40),
    invimaRegistration: String(product.invimaRegistration ?? '').trim().slice(0, 60),
    imageUrl: (String(product.imageUrl || PRODUCTS[0].imageUrl).trim()).slice(0, 250000),
    featured: Boolean(product.featured),
    active: product.active !== false,
    sortOrder: Math.max(0, Math.min(10000, Math.round(Number(product.sortOrder ?? indexFallback)))),
    variants: sanitizedVariants,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };
}

export function subscribeProducts(
  onUpdate: (products: Product[], isSyncedFromCloud: boolean) => void
): () => void {
  const path = 'products';
  const q = query(collection(db, path), orderBy('sortOrder', 'asc'));

  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onUpdate(PRODUCTS, false);
        return;
      }
      const cloudProducts: Product[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          sku: String(d.sku ?? ''),
          name: String(d.name ?? ''),
          brand: String(d.brand ?? ''),
          category: d.category ?? 'glucosa',
          categoryLabel: String(d.categoryLabel ?? ''),
          shortDescription: String(d.shortDescription ?? ''),
          fullDescription: String(d.fullDescription ?? ''),
          highlights: Array.isArray(d.highlights) ? d.highlights : [],
          specs: Array.isArray(d.specs) ? d.specs : [],
          includes: Array.isArray(d.includes) ? d.includes : [],
          unitPriceCop: Number(d.unitPriceCop ?? 0),
          unitLabel: String(d.unitLabel ?? 'Unidad'),
          invimaRegistration: d.invimaRegistration ? String(d.invimaRegistration) : undefined,
          imageUrl: String(d.imageUrl ?? PRODUCTS[0].imageUrl),
          featured: Boolean(d.featured),
          active: d.active !== false,
          sortOrder: Number(d.sortOrder ?? 100),
          variants: Array.isArray(d.variants) && d.variants.length > 0 ? d.variants : undefined,
        };
      });
      onUpdate(cloudProducts, true);
    },
    (error) => {
      // Public storefront gracefully falls back to bundled catalog if offline
      console.warn('No se pudo sincronizar catálogo en tiempo real, usando catálogo base:', error.message);
      onUpdate(PRODUCTS, false);
    }
  );
}

export function subscribeSiteConfig(
  onUpdate: (config: SiteConfig, isSyncedFromCloud: boolean) => void
): () => void {
  const path = 'siteConfig/main';
  return onSnapshot(
    doc(db, 'siteConfig', 'main'),
    (docSnap) => {
      if (!docSnap.exists()) {
        onUpdate(DEFAULT_SITE_CONFIG, false);
        return;
      }
      onUpdate(sanitizeSiteConfig(docSnap.data() as Partial<SiteConfig>), true);
    },
    (error) => {
      console.warn('No se pudo sincronizar configuración en tiempo real, usando valores base:', error.message);
      onUpdate(DEFAULT_SITE_CONFIG, false);
    }
  );
}

export async function saveProductToFirestore(product: Product, uid: string): Promise<Product> {
  const payload = buildProductWriteDoc(product, uid);
  const path = `products/${payload.id}`;
  try {
    await setDoc(doc(db, 'products', payload.id), payload);
    return {
      ...product,
      id: payload.id,
      sku: payload.sku,
      name: payload.name,
      brand: payload.brand,
      category: payload.category,
      categoryLabel: payload.categoryLabel,
      shortDescription: payload.shortDescription,
      fullDescription: payload.fullDescription,
      highlights: payload.highlights,
      specs: payload.specs,
      includes: payload.includes,
      unitPriceCop: payload.unitPriceCop,
      unitLabel: payload.unitLabel,
      invimaRegistration: payload.invimaRegistration || undefined,
      imageUrl: payload.imageUrl,
      featured: payload.featured,
      active: payload.active,
      sortOrder: payload.sortOrder,
      variants: payload.variants.length > 0 ? payload.variants : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveMultipleProductsToFirestore(
  products: Product[],
  uid: string
): Promise<void> {
  const path = 'products';
  try {
    const batch = writeBatch(db);
    products.forEach((product, idx) => {
      const payload = buildProductWriteDoc(product, uid, idx + 1);
      batch.set(doc(db, 'products', payload.id), payload);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSiteConfigToFirestore(
  config: SiteConfig,
  uid: string
): Promise<SiteConfig> {
  const clean = sanitizeSiteConfig(config);
  const path = 'siteConfig/main';
  try {
    await setDoc(doc(db, 'siteConfig', 'main'), {
      ...clean,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedInitialStorefrontToFirestore(uid: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    PRODUCTS.forEach((product, idx) => {
      const payload = buildProductWriteDoc(product, uid, idx + 1);
      batch.set(doc(db, 'products', payload.id), payload);
    });
    const cleanConfig = sanitizeSiteConfig(DEFAULT_SITE_CONFIG);
    batch.set(doc(db, 'siteConfig', 'main'), {
      ...cleanConfig,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products+siteConfig');
  }
}

export async function submitQuoteRequestToFirestore(params: {
  quoteCode: string;
  lead: LeadFormValues;
  items: QuoteItem[];
  summary: QuoteSummary;
  shipping: ShippingEstimate;
}): Promise<boolean> {
  const { quoteCode, lead, items, summary, shipping } = params;
  const path = `quotes/${quoteCode}`;
  const cleanItems = items.slice(0, 50).map((item) => ({
    key: String(item.key).slice(0, 120),
    productId: String(item.productId).slice(0, 80),
    sku: String(item.sku).slice(0, 40),
    name: String(item.name).slice(0, 160),
    variantLabel: item.variantLabel ? String(item.variantLabel).slice(0, 80) : '',
    unitPriceCop: Math.max(0, Math.round(item.unitPriceCop)),
    unitLabel: String(item.unitLabel).slice(0, 40),
    quantity: Math.max(1, Math.round(item.quantity)),
  }));

  try {
    await setDoc(doc(db, 'quotes', quoteCode), {
      quoteCode,
      clientType: lead.clientType,
      fullName: lead.fullName.trim().slice(0, 120),
      organization: lead.organization.trim().slice(0, 140),
      phone: lead.phone.trim().slice(0, 30),
      contactPreference: lead.contactPreference,
      email: lead.email.trim().slice(0, 120),
      city: lead.city.trim().slice(0, 80),
      deliveryAddress: lead.deliveryAddress.trim().slice(0, 200),
      notes: lead.notes.trim().slice(0, 1000),
      items: cleanItems,
      totalUnits: Math.max(0, Math.round(summary.totalUnits)),
      subtotal: Math.max(0, Math.round(summary.subtotal)),
      discountAmount: Math.max(0, Math.round(summary.discountAmount)),
      total: Math.max(0, Math.round(summary.total)),
      shippingLabel: `${shipping.label}: ${shipping.costDisplay}`.slice(0, 120),
      shippingMinCop: Math.max(0, Math.round(shipping.minCostCop)),
      shippingMaxCop: Math.max(0, Math.round(shipping.maxCostCop)),
      grandTotalMinCop: Math.max(0, Math.round(shipping.grandTotalMinCop)),
      grandTotalMaxCop: Math.max(0, Math.round(shipping.grandTotalMaxCop)),
      tierLabel: summary.tier.label.slice(0, 100),
      status: 'nuevo',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeAdminQuotes(
  onUpdate: (quotes: StoredQuote[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'quotes';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: StoredQuote[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const baseTotal = Number(d.total ?? 0);
        return {
          id: docSnap.id,
          quoteCode: String(d.quoteCode ?? docSnap.id),
          clientType: d.clientType ?? 'ips',
          fullName: String(d.fullName ?? ''),
          organization: String(d.organization ?? ''),
          phone: String(d.phone ?? ''),
          contactPreference: (d.contactPreference ?? 'ambos') as ContactPreference,
          email: String(d.email ?? ''),
          city: String(d.city ?? ''),
          deliveryAddress: String(d.deliveryAddress ?? ''),
          notes: String(d.notes ?? ''),
          items: Array.isArray(d.items) ? d.items : [],
          totalUnits: Number(d.totalUnits ?? 0),
          subtotal: Number(d.subtotal ?? 0),
          discountAmount: Number(d.discountAmount ?? 0),
          total: baseTotal,
          shippingLabel: String(d.shippingLabel ?? ''),
          shippingMinCop: Number(d.shippingMinCop ?? 0),
          shippingMaxCop: Number(d.shippingMaxCop ?? 0),
          grandTotalMinCop: Number(d.grandTotalMinCop ?? baseTotal),
          grandTotalMaxCop: Number(d.grandTotalMaxCop ?? baseTotal),
          tierLabel: String(d.tierLabel ?? ''),
          status: (d.status ?? 'nuevo') as QuoteStatus,
          createdAt: d.createdAt ?? null,
          updatedAt: d.updatedAt ?? null,
        };
      });
      onUpdate(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function updateQuoteStatusInFirestore(
  quoteId: string,
  status: QuoteStatus,
  notes: string
): Promise<void> {
  const path = `quotes/${quoteId}`;
  try {
    await updateDoc(doc(db, 'quotes', quoteId), {
      status,
      notes: notes.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteQuoteFromFirestore(quoteId: string): Promise<void> {
  const path = `quotes/${quoteId}`;
  try {
    await deleteDoc(doc(db, 'quotes', quoteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
