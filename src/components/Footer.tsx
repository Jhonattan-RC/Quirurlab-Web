import { Lock } from 'lucide-react';
import { QUIRURLAB_LOGO_URL } from '../data/products';
import type { SiteConfig } from '../data/siteConfig';

interface FooterProps {
  siteConfig: SiteConfig;
  onOpenAdmin: () => void;
}

export function Footer({ siteConfig, onOpenAdmin }: FooterProps) {
  const primaryWhatsAppUrl = `https://wa.me/${siteConfig.primaryWhatsappRaw}?text=${encodeURIComponent(
    siteConfig.whatsappGreeting
  )}`;

  return (
    <footer className="bg-white text-slate-600 border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-slate-200">
          <div className="md:col-span-5 space-y-4">
            <img
              src={QUIRURLAB_LOGO_URL}
              alt="Quirurlab"
              referrerPolicy="no-referrer"
              className="h-10 w-auto object-contain"
            />
            <p className="text-sm text-slate-600 leading-relaxed max-w-sm">
              Comercialización de equipos de diagnóstico in vitro, monitoreo de glucosa, signos
              vitales e insumos clínicos para instituciones de salud, droguerías y cuidado en casa.
            </p>
            <p className="text-xs font-mono text-slate-500 tabular-nums">
              {siteConfig.legalName} · NIT {siteConfig.nit}
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-slate-950">Navegación</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <a href="#catalogo" className="hover:text-brand transition-colors">
                  Catálogo de productos
                </a>
              </li>
              <li>
                <a href="#soluciones" className="hover:text-brand transition-colors">
                  Soluciones B2B e IPS
                </a>
              </li>
              <li>
                <a href="#nosotros" className="hover:text-brand transition-colors">
                  Nosotros
                </a>
              </li>
              <li>
                <a href="#cotizar" className="hover:text-brand transition-colors">
                  Solicitar cotización
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-950">Contacto oficial</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>{siteConfig.address}</li>
              <li>
                <span className="text-xs text-slate-500 block">
                  WhatsApp principal · {siteConfig.primaryAdvisorLabel}
                </span>
                <a
                  href={primaryWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-brand transition-colors font-mono font-semibold text-slate-900 tabular-nums"
                >
                  {siteConfig.primaryWhatsappDisplay}
                </a>
              </li>
              {siteConfig.secondaryPhoneDisplay && (
                <li>
                  <span className="text-xs text-slate-500 block">
                    {siteConfig.secondaryPhoneLabel || 'Línea adicional'}
                  </span>
                  <a
                    href={`tel:+${siteConfig.secondaryPhoneRaw}`}
                    className="hover:text-brand transition-colors font-mono tabular-nums"
                  >
                    {siteConfig.secondaryPhoneDisplay}
                  </a>
                </li>
              )}
              <li>
                <a
                  href={`mailto:${siteConfig.email}`}
                  className="hover:text-brand transition-colors"
                >
                  {siteConfig.email}
                </a>
              </li>
              <li className="text-xs text-slate-500 pt-1">{siteConfig.taxRegime}</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} {siteConfig.legalName} Todos los derechos reservados.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <span>Precios de referencia en COP sujetos a confirmación formal.</span>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-brand font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Panel administrativo</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
