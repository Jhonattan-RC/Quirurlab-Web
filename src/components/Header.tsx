import { useState } from 'react';
import { Lock, Menu, Settings, X } from 'lucide-react';
import { QUIRURLAB_LOGO_URL } from '../data/products';

interface HeaderProps {
  quoteItemCount: number;
  isAdmin: boolean;
  onOpenQuoteDrawer: () => void;
  onOpenAdmin: () => void;
}

const NAV_LINKS = [
  { href: '#catalogo', label: 'Catálogo' },
  { href: '#soluciones', label: 'Soluciones B2B' },
  { href: '#nosotros', label: 'Nosotros' },
  { href: '#cotizar', label: 'Cotizar' },
];

export function Header({
  quoteItemCount,
  isAdmin,
  onOpenQuoteDrawer,
  onOpenAdmin,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-element authentic brand logo */}
        <a
          href="#inicio"
          aria-label="QUIRURLAB S.A.S. — Ir al inicio"
          className="flex items-center shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 rounded-md"
        >
          {!logoError ? (
            <img
              src={QUIRURLAB_LOGO_URL}
              alt="Quirurlab"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="h-9 sm:h-10 w-auto object-contain"
            />
          ) : (
            <span className="text-xl font-bold tracking-tight text-brand font-[var(--font-display)]">
              Quirurlab
            </span>
          )}
        </a>

        {/* Zone 2: 4 clean single-line text navigation links */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-slate-950 hover:border-[var(--brand-primary)] transition-colors duration-150"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Admin shortcut + Primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAdmin}
            aria-label="Abrir panel administrativo para editar precios y diseño"
            className="hidden sm:inline-flex min-h-10 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-brand hover:bg-slate-100 rounded-lg items-center gap-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAdmin ? (
              <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{isAdmin ? 'Panel Admin' : 'Admin'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenQuoteDrawer}
            aria-label={
              quoteItemCount > 0
                ? `Abrir cotización con ${quoteItemCount} unidades seleccionadas`
                : 'Abrir lista de cotización'
            }
            className="min-h-10 px-4 py-2 text-sm font-semibold btn-brand rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            {quoteItemCount > 0 ? `Cotización (${quoteItemCount})` : 'Cotización'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav"
            aria-label={mobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            className="md:hidden min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Navegación móvil"
          className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 text-sm font-medium text-slate-700 hover:text-brand hover:bg-slate-50 rounded-lg"
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenAdmin();
            }}
            className="w-full text-left px-3 py-2.5 text-sm font-semibold text-brand hover:bg-slate-50 rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>Panel administrativo</span>
          </button>
        </nav>
      )}
    </header>
  );
}
