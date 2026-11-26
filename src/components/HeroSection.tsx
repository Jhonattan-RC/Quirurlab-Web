import { ArrowRight, Plus } from 'lucide-react';
import type { Product } from '../data/products';
import type { SiteConfig } from '../data/siteConfig';
import { formatCop } from '../utils/quoteCalculator';
import { ProductImage } from './ProductImage';

interface HeroSectionProps {
  siteConfig: SiteConfig;
  featuredCombo: Product;
  onAddFeaturedCombo: () => void;
  onOpenFeaturedSpecs: () => void;
}

export function HeroSection({
  siteConfig,
  featuredCombo,
  onAddFeaturedCombo,
  onOpenFeaturedSpecs,
}: HeroSectionProps) {
  const whatsappDirect = `https://wa.me/${siteConfig.primaryWhatsappRaw}?text=${encodeURIComponent(
    siteConfig.whatsappGreeting
  )}`;

  const trustHighlights = [
    {
      metric: `Gratis desde ${formatCop(siteConfig.caliFreeShippingMinCop)}`,
      label: 'Domicilios en Cali y envíos',
      detail: `Cali: gratis desde ${formatCop(siteConfig.caliFreeShippingMinCop)} (menor: ${formatCop(siteConfig.caliShippingCostCop)}). Otras ciudades: ${formatCop(siteConfig.otherCityShippingMinCop)} a ${formatCop(siteConfig.otherCityShippingMaxCop)} según distancia.`,
    },
    {
      metric: 'Régimen Simple',
      label: 'Factura electrónica DIAN',
      detail: `Sin retención de renta ni ICA (NIT ${siteConfig.nit}).`,
    },
    {
      metric: `Hasta -${siteConfig.institutionalDiscountPercent}%`,
      label: 'Escalas por volumen',
      detail: `Tarifa mayorista desde ${siteConfig.wholesaleMinUnits} uds (-${siteConfig.wholesaleDiscountPercent}%) e institucional desde ${siteConfig.institutionalMinUnits}.`,
    },
    {
      metric: 'Confirmación directa',
      label: 'Asesor por WhatsApp o llamada',
      detail: 'Recibimos tu pedido en línea y un asesor confirma disponibilidad y envío contigo.',
    },
  ];

  return (
    <section id="inicio" className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 lg:pt-12 lg:pb-16">
        {siteConfig.announcementText && (
          <div className="mb-8 px-4 py-2.5 rounded-lg bg-brand-soft border border-brand text-xs sm:text-sm text-brand font-medium">
            {siteConfig.announcementText}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left column: Value proposition & primary conversion action */}
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-sm font-medium text-slate-500 mb-4 leading-relaxed">
                {siteConfig.heroKicker}
              </p>

              <h1 className="text-[clamp(2.15rem,3.8vw,3.45rem)] font-bold tracking-tight text-slate-950 leading-[1.08] mb-5">
                {siteConfig.heroHeadline}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
                {siteConfig.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="#catalogo"
                  className="inline-flex items-center justify-center gap-2 min-h-12 px-6 py-3 text-sm font-semibold btn-brand rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <span>{siteConfig.heroPrimaryCta}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>

                <a
                  href={whatsappDirect}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center min-h-12 px-4 py-3 text-sm font-semibold text-slate-700 hover:text-brand border border-slate-200 hover:border-brand bg-slate-50/70 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  WhatsApp asesor · {siteConfig.primaryWhatsappDisplay}
                </a>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-slate-200 text-xs sm:text-sm text-slate-500 leading-relaxed">
              <span className="font-medium text-slate-700 mr-2">Líneas en stock permanente:</span>
              <span>OKMeter Match II · GlucoLeader Enhance · Dripcare · Tensiocare · Oxicare</span>
            </div>
          </div>

          {/* Right column: Full-height studio medical photography with featured star combo */}
          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[340px] sm:min-h-[420px]">
            <ProductImage
              src={siteConfig.heroImageUrl}
              alt="Equipos de diagnóstico clínico QUIRURLAB: glucómetro digital, tiras reactivas, pulsoxímetro y tensiómetro automático"
              fallbackTitle="Portafolio de diagnóstico clínico QUIRURLAB"
              className="w-full h-full lg:h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 text-white">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="max-w-md">
                  <p className="text-xs font-medium text-blue-200 mb-1 flex items-center gap-2">
                    <span>Referencia destacada</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{featuredCombo.sku}</span>
                  </p>
                  <h2 className="text-lg sm:text-xl font-bold text-white leading-snug">
                    {featuredCombo.name}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-200 mt-1 line-clamp-2">
                    {featuredCombo.shortDescription}
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <div className="text-left sm:text-right">
                    <span className="block text-xs text-slate-300">{featuredCombo.unitLabel}</span>
                    <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-white">
                      {formatCop(featuredCombo.unitPriceCop)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenFeaturedSpecs}
                      className="min-h-10 px-3 py-2 text-xs font-semibold text-white bg-white/15 hover:bg-white/25 backdrop-blur-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Ver ficha
                    </button>
                    <button
                      type="button"
                      onClick={onAddFeaturedCombo}
                      className="inline-flex items-center gap-1.5 min-h-10 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-white hover:bg-blue-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Agregar</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column institutional proof strip */}
        <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {trustHighlights.map((item) => (
            <div key={item.label} className="space-y-1">
              <p className="text-lg font-bold tracking-tight text-slate-950 tabular-nums">
                {item.metric}
              </p>
              <p className="text-sm font-semibold text-slate-800">{item.label}</p>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
