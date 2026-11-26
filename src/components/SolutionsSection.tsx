import { ArrowUpRight } from 'lucide-react';
import type { SiteConfig } from '../data/siteConfig';

interface SolutionsSectionProps {
  siteConfig: SiteConfig;
}

const TESTIMONIALS = [
  {
    quote:
      'Antes dependíamos de tres proveedores distintos para glucómetros, tiras reactivas y agujas de insulina, con demoras de hasta una semana. Al centralizar reposición con QUIRURLAB recibimos pedidos en menos de 24 horas en Cali y con facturación Régimen Simple sin trámites extra.',
    author: 'Dra. Carolina Mendoza R.',
    role: 'Coordinadora de Compras y Suministros · IPS Atención Integral del Valle',
    outcome: 'Reducción de 65% en tiempos de reposición mensual',
  },
  {
    quote:
      'El Combo Especial OKMeter Match (Ref. QL001) se convirtió en nuestra referencia de mayor rotación en mostrador. La claridad de precios por volumen nos permite mantener margen saludable y stock permanente de tiras para los pacientes que regresan cada mes.',
    author: 'Andrés Felipe Castaño',
    role: 'Director Comercial · Red de Droguerías Salud Sur, Cali',
    outcome: '+42% en recompra mensual de tiras reactivas en 4 meses',
  },
];

export function SolutionsSection({ siteConfig }: SolutionsSectionProps) {
  const capabilities = [
    {
      index: '01.',
      title: 'Abastecimiento continuo para IPS, laboratorios y droguerías',
      description:
        'Mantenemos rotación constante en insumos críticos de monitoreo glucémico (tiras OKMeter Match II, GlucoLeader Enhance, lancetas Presscare y agujas Dripcare) con lotes frescos y trazabilidad completa para evitar quiebres en tus programas de pacientes crónicos.',
      metric: 'Despachos en 24–48 h desde Cali',
      span: 'lg:col-span-7',
      tone: 'bg-slate-900 text-white border-slate-800',
      mutedClass: 'text-slate-300',
      metricClass: 'text-blue-300',
    },
    {
      index: '02.',
      title: 'Beneficio tributario Régimen Simple (DIAN)',
      description: `${siteConfig.legalName} está acogida al Régimen Simple de Tributación (NIT ${siteConfig.nit}): ${siteConfig.taxBenefit}`,
      metric: 'Cero retención renta e ICA',
      span: 'lg:col-span-5',
      tone: 'bg-white text-slate-950 border-slate-200',
      mutedClass: 'text-slate-600',
      metricClass: 'text-brand',
    },
    {
      index: '03.',
      title: `Escalas claras por volumen desde ${siteConfig.wholesaleMinUnits} unidades`,
      description: `No necesitas licitaciones complejas para obtener precios competitivos. Desde ${siteConfig.wholesaleMinUnits} unidades accedes a tarifa mayorista del ${siteConfig.wholesaleDiscountPercent}% y pedidos institucionales de ${siteConfig.institutionalMinUnits}+ unidades al ${siteConfig.institutionalDiscountPercent}%.`,
      metric: 'Tarifa mayorista automática en cotizador',
      span: 'lg:col-span-5',
      tone: 'bg-white text-slate-950 border-slate-200',
      mutedClass: 'text-slate-600',
      metricClass: 'text-brand',
    },
    {
      index: '04.',
      title: 'Asesoría técnica en selección de tecnología diagnóstica',
      description:
        'Te ayudamos a elegir la enzima y presentación correcta según el entorno clínico: sistemas con glucosa deshidrogenasa (GlucoLeader Enhance) para muestras venosas y neonatales en hospitalización, o combos capilares (OKMeter Match II) para programas ambulatorios y mostrador.',
      metric: 'Soporte comercial directo en Cali y Valle',
      span: 'lg:col-span-7',
      tone: 'bg-slate-100 text-slate-950 border-slate-200',
      mutedClass: 'text-slate-600',
      metricClass: 'text-brand',
    },
  ];

  return (
    <section id="soluciones" className="bg-white border-b border-slate-200 py-16 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Intro */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-brand mb-2">
              Ventajas comerciales y operativas
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-950">
              Diseñado para compras ágiles en instituciones de salud y droguerías
            </h2>
          </div>

          <a
            href="#cotizar"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand whitespace-nowrap shrink-0 underline underline-offset-4"
          >
            <span>Solicitar lista de precios institucional</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>

        {/* Asymmetric 12-Col Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-16">
          {capabilities.map((cap) => (
            <div
              key={cap.index}
              className={`${cap.span} ${cap.tone} border rounded-2xl p-7 sm:p-8 flex flex-col justify-between`}
            >
              <div>
                <p className={`text-sm font-mono font-semibold mb-3 ${cap.metricClass}`}>
                  {cap.index}
                </p>
                <h3 className="text-xl sm:text-2xl font-bold tracking-tight mb-3">{cap.title}</h3>
                <p className={`text-sm sm:text-base leading-relaxed ${cap.mutedClass}`}>
                  {cap.description}
                </p>
              </div>
              <p
                className={`mt-6 pt-5 border-t border-current/10 text-xs sm:text-sm font-semibold ${cap.metricClass}`}
              >
                {cap.metric}
              </p>
            </div>
          ))}
        </div>

        {/* Nosotros & Adjacent Proof Block */}
        <div id="nosotros" className="pt-12 border-t border-slate-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-4 space-y-4">
              <p className="text-sm font-semibold text-brand">Sobre {siteConfig.legalName}</p>
              <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                Respaldo local en Cali con visión de servicio clínico
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Operamos desde {siteConfig.address}, conectando tecnología de monitoreo confiable
                con clínicas, laboratorios, droguerías y familias en todo el país. Priorizamos
                respuesta rápida, documentación clara y disponibilidad real de consumibles.
              </p>
              <dl className="pt-4 border-t border-slate-200 space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Razón social</dt>
                  <dd className="font-semibold text-slate-900">{siteConfig.legalName}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">NIT</dt>
                  <dd className="font-mono font-medium text-slate-900 tabular-nums">
                    {siteConfig.nit}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Régimen tributario</dt>
                  <dd className="font-medium text-slate-900 text-right">Régimen Simple (IVA)</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6">
              {TESTIMONIALS.map((item) => (
                <figure
                  key={item.author}
                  className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-brand mb-3">{item.outcome}</p>
                    <blockquote className="text-sm sm:text-base text-slate-700 leading-relaxed">
                      “{item.quote}”
                    </blockquote>
                  </div>
                  <figcaption className="mt-6 pt-4 border-t border-slate-200">
                    <p className="text-sm font-semibold text-slate-950">{item.author}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{item.role}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
