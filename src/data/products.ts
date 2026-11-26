export type ProductCategoryId =
  | 'todos'
  | 'glucosa'
  | 'tiras-puncion'
  | 'insumos'
  | 'signos-vitales'
  | 'respiratoria-pruebas';

export interface ProductVariant {
  id: string;
  label: string;
  sku: string;
  priceCop: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: Exclude<ProductCategoryId, 'todos'>;
  categoryLabel: string;
  shortDescription: string;
  fullDescription: string;
  highlights: string[];
  specs: { label: string; value: string }[];
  includes: string[];
  unitPriceCop: number;
  unitLabel: string;
  invimaRegistration?: string;
  imageUrl: string;
  featured?: boolean;
  active?: boolean;
  sortOrder?: number;
  variants?: ProductVariant[];
}

export const QUIRURLAB_COMPANY = {
  legalName: 'QUIRURLAB S.A.S.',
  brandName: 'Quirurlab',
  nit: '901.654.143-1',
  taxRegime: 'Régimen Simple de Tributación · Responsable de IVA',
  taxBenefit: 'Acogidos al Régimen Simple: no requiere retención en la fuente de renta ni ICA.',
  address: 'Carrera 66B # 6-29, Cali, Valle del Cauca, C.P. 760033',
  city: 'Cali, Valle del Cauca, Colombia',
  phoneDisplay: '+57 302 429 7456',
  phoneRaw: '573024297456',
  primaryAdvisorLabel: 'Asesor comercial principal',
  secondaryPhoneDisplay: '+57 315 211 2207',
  secondaryPhoneRaw: '573152112207',
  secondaryPhoneLabel: 'Línea administrativa y facturación',
  email: 'quirurlab@gmail.com',
  schedule: 'Lunes a viernes 8:00 a. m. – 5:30 p. m. · Sábados 8:30 a. m. – 12:30 p. m.',
} as const;

export const CATEGORY_TABS: { id: ProductCategoryId; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'glucosa', label: 'Glucosa' },
  { id: 'tiras-puncion', label: 'Tiras y Punción' },
  { id: 'insumos', label: 'Insumos Insulina' },
  { id: 'signos-vitales', label: 'Signos Vitales' },
  { id: 'respiratoria-pruebas', label: 'Respiratoria y Pruebas' },
];

export const CATEGORY_LABELS: Record<Exclude<ProductCategoryId, 'todos'>, string> = {
  glucosa: 'Monitoreo de Glucosa',
  'tiras-puncion': 'Tiras y Punción',
  insumos: 'Insumos Insulina',
  'signos-vitales': 'Signos Vitales',
  'respiratoria-pruebas': 'Respiratoria y Pruebas',
};

const IMG_OKMETER_COMBO = '/src/assets/images/cat_glucose_monitoring_1795639146274.jpg';
const IMG_DRIPCARE_NEEDLES = '/src/assets/images/cat_clinical_supplies_1795639147236.jpg';
const IMG_TENSIOCARE = '/src/assets/images/cat_vital_signs_1795639147461.jpg';
const IMG_NEBUCARE = '/src/assets/images/cat_respiratory_care_1795639147493.jpg';
const IMG_GLUCOLEADER = '/src/assets/images/prod_glucoleader_enhance_1795641440281.jpg';
const IMG_OXICARE = '/src/assets/images/prod_oxicare_oximeter_1795641440799.jpg';
const IMG_HCG_TEST = '/src/assets/images/prod_hcg_rapid_test_1795641441497.jpg';
const IMG_TEST_STRIPS = '/src/assets/images/prod_glucose_test_strips_1795641442376.jpg';
const IMG_GOODLIFE_SOCKS = '/src/assets/images/prod_goodlife_diabetic_socks_1795641442597.jpg';
const IMG_TERMOCARE = '/src/assets/images/prod_termocare_thermometer_1795641443429.jpg';
const IMG_PRESSCARE_LANCETS = '/src/assets/images/prod_presscare_lancets_1795641444318.jpg';
const IMG_GLUCOCARE_D = '/src/assets/images/prod_glucocare_d_1795641449694.jpg';
const IMG_STERILANCE = '/src/assets/images/prod_sterilance_lancing_1795641446792.jpg';
const IMG_GLUCOMAX = '/src/assets/images/prod_glucomax_meter_1795641446214.jpg';

export const HERO_IMAGE_URL = '/src/assets/images/hero_quirurlab_diagnostics_1795639144746.jpg';
export const QUIRURLAB_LOGO_URL = '/assets/quirurlab-logo.png';

export const PRODUCTS: Product[] = [
  {
    id: 'okmeter-match-combo',
    sku: 'QL001',
    name: 'Combo Especial Glucómetro OKMeter Match II',
    brand: 'OKMeter',
    category: 'glucosa',
    categoryLabel: 'Monitoreo de Glucosa',
    shortDescription:
      'Kit completo listo para uso clínico o domiciliario: medidor sin codificación, 50 tiras reactivas, 50 lancetas, puncionador y estuche.',
    fullDescription:
      'Sistema de monitoreo de glucosa en sangre total capilar OKMeter Match II con tecnología de enzima glucosa oxidasa, lectura rápida en 5 segundos y memoria interna de 1.000 resultados con promedios de 7, 14, 21 y 28 días. Nuestra referencia más solicitada por IPS, programas de crónicos y droguerías.',
    highlights: ['Resultados en 5 s', '1.000 memorias', 'Sin codificación'],
    specs: [
      { label: 'Referencia Quirurlab', value: 'QL001' },
      { label: 'Tiempo de medición', value: '5 segundos' },
      { label: 'Memoria interna', value: '1.000 resultados con fecha y hora' },
      { label: 'Enzima reactiva', value: 'Glucosa oxidasa (GOD)' },
      { label: 'Codificación', value: 'Automática (sin chip de código)' },
    ],
    includes: [
      '1 Medidor de glucosa OKMeter Match II',
      '1 Caja × 50 tiras reactivas OKMeter Match',
      '50 Lancetas estériles',
      '1 Dispositivo de punción',
      '1 Solución de control y estuche personal rígido',
    ],
    unitPriceCop: 58000,
    unitLabel: 'Combo completo',
    imageUrl: IMG_OKMETER_COMBO,
    featured: true,
    active: true,
    sortOrder: 1,
  },
  {
    id: 'agujas-insulina-dripcare',
    sku: 'QL020',
    name: 'Agujas de Pluma para Insulina Dripcare (Caja × 100)',
    brand: 'Dripcare',
    category: 'insumos',
    categoryLabel: 'Insumos Insulina',
    shortDescription:
      'Agujas siliconadas de triple bisel compatibles con las principales plumas de insulina, en 5 calibres y longitudes disponibles.',
    fullDescription:
      'Insumo de altísima rotación con recubrimiento de silicona grado médico para una aplicación suave y precisa. Cuenta con Registro Sanitario INVIMA vigente 2024DM-0028769.',
    highlights: ['INVIMA 2024DM-0028769', 'Siliconadas triple bisel', '5 medidas en stock'],
    specs: [
      { label: 'Registro Sanitario INVIMA', value: '2024DM-0028769' },
      { label: 'Compatibilidad', value: 'Universal con plumas de insulina estándar' },
      { label: 'Presentación', value: 'Caja × 100 agujas estériles de un solo uso' },
      { label: 'Recubrimiento', value: 'Silicona lubricante para inserción atraumática' },
    ],
    includes: ['1 Caja × 100 agujas estériles Dripcare en la medida seleccionada'],
    unitPriceCop: 36000,
    unitLabel: 'Caja × 100',
    invimaRegistration: '2024DM-0028769',
    imageUrl: IMG_DRIPCARE_NEEDLES,
    featured: true,
    active: true,
    sortOrder: 2,
    variants: [
      { id: '32g-4mm', label: '32G × 4 mm (Extrafina)', sku: 'QL020-324', priceCop: 38000 },
      { id: '31g-4mm', label: '31G × 4 mm', sku: 'QL020-314', priceCop: 36000 },
      { id: '31g-5mm', label: '31G × 5 mm', sku: 'QL020-315', priceCop: 36000 },
      { id: '31g-6mm', label: '31G × 6 mm', sku: 'QL020-316', priceCop: 36000 },
      { id: '31g-8mm', label: '31G × 8 mm', sku: 'QL020-318', priceCop: 36000 },
    ],
  },
  {
    id: 'tensiometro-tensiocare',
    sku: 'QL030',
    name: 'Tensiómetro Digital de Brazo Tensiocare',
    brand: 'Tensiocare',
    category: 'signos-vitales',
    categoryLabel: 'Signos Vitales',
    shortDescription:
      'Tensiómetro automático oscilométrico con pantalla de gran formato, indicador de arritmia y lectura por voz mediante altavoz.',
    fullDescription:
      'Monitoreo confiable de presión sistólica, diastólica y pulso para consultorios, programas de riesgo cardiovascular y adultos mayores gracias a su guía por altavoz integrada.',
    highlights: ['Lectura por altavoz', 'Pantalla gran formato', 'Brazalete adulto incluido'],
    specs: [
      { label: 'Modelos disponibles', value: 'JN-163D · Tensiocare Plus JN-163B' },
      { label: 'Método de medición', value: 'Oscilométrico automático de brazo' },
      { label: 'Accesibilidad', value: 'Anuncio audible de resultados en español' },
    ],
    includes: [
      '1 Monitor digital Tensiocare',
      '1 Brazalete de brazo',
      'Manual de operación',
    ],
    unitPriceCop: 118000,
    unitLabel: 'Equipo',
    imageUrl: IMG_TENSIOCARE,
    featured: true,
    active: true,
    sortOrder: 3,
    variants: [
      { id: 'jn-163d', label: 'Tensiocare JN-163D', sku: 'QL030-D', priceCop: 118000 },
      { id: 'jn-163b', label: 'Tensiocare Plus JN-163B', sku: 'QL030-B', priceCop: 129000 },
      { id: 'brazalete-22-42', label: 'Brazalete Universal Repuesto (22–42 cm)', sku: 'QL030-BR', priceCop: 38000 },
    ],
  },
  {
    id: 'nebulizador-nebucare',
    sku: 'QL040',
    name: 'Nebulizador de Compresor Nebucare BC68001',
    brand: 'Nebucare',
    category: 'respiratoria-pruebas',
    categoryLabel: 'Respiratoria y Pruebas',
    shortDescription:
      'Compresor de uso continuo con nebulización fina eficiente y nivel de ruido controlado de 60 dBA para terapia respiratoria.',
    fullDescription:
      'Diseñado para terapias respiratorias frecuentes en pacientes pediátricos y adultos. Motor de compresor estable con kit de accesorios completos.',
    highlights: ['Uso continuo', 'Nivel ruido 60 dBA', 'Kit adulto y pediátrico'],
    specs: [
      { label: 'Modelo', value: 'Nebucare BC68001' },
      { label: 'Nivel sonoro', value: '≤ 60 dBA' },
      { label: 'Operación', value: 'Compresor eléctrico de uso continuo' },
    ],
    includes: [
      '1 Compresor Nebucare BC68001',
      'Micronebulizador, manguera y mascarillas',
      'Filtros de repuesto y manual',
    ],
    unitPriceCop: 124000,
    unitLabel: 'Equipo',
    imageUrl: IMG_NEBUCARE,
    active: true,
    sortOrder: 4,
  },
  {
    id: 'glucoleader-enhance',
    sku: 'QL002',
    name: 'Sistema de Monitoreo GlucoLeader Enhance',
    brand: 'GlucoLeader',
    category: 'glucosa',
    categoryLabel: 'Monitoreo de Glucosa',
    shortDescription:
      'Medidor multipropósito de grado hospitalario apto para muestras capilares, venosas, arteriales y neonatales.',
    fullDescription:
      'Diseñado para instituciones de salud, urgencias y laboratorios clínicos que requieren versatilidad de muestra sin interferencia por maltosa o galactosa gracias a su tecnología GDH-FAD.',
    highlights: ['Capilar, venosa y neonatal', 'Enzima GDH', 'Uso institucional'],
    specs: [
      { label: 'Tipos de muestra', value: 'Capilar, venosa, arterial y neonatal' },
      { label: 'Tecnología', value: 'Glucosa deshidrogenasa (GDH)' },
      { label: 'Aplicación recomendada', value: 'IPS, clínicas, UCI y laboratorios' },
    ],
    includes: [
      '1 Medidor GlucoLeader Enhance',
      'Estuche de transporte y manual en español',
      'Guía rápida de calibración y control de calidad',
    ],
    unitPriceCop: 69000,
    unitLabel: 'Equipo',
    imageUrl: IMG_GLUCOLEADER,
    featured: true,
    active: true,
    sortOrder: 5,
  },
  {
    id: 'pulsioximetro-oxicare',
    sku: 'QL035',
    name: 'Pulsioxímetro de Dedo Oxicare A5 / A3',
    brand: 'Oxicare',
    category: 'signos-vitales',
    categoryLabel: 'Signos Vitales',
    shortDescription:
      'Medición rápida de saturación de oxígeno (SpO2), frecuencia cardíaca, curva pletismográfica e índice de perfusión (PI).',
    fullDescription:
      'Compacto, liviano y de bajo consumo energético para triage, consulta externa, fisioterapia respiratoria y seguimiento en casa.',
    highlights: ['SpO2 y pulso', 'Curva pletismográfica', 'Pantalla OLED / TFT'],
    specs: [
      { label: 'Oxicare A5', value: 'Pantalla OLED dual + curva pletismográfica' },
      { label: 'Oxicare A3', value: 'Pantalla TFT multicolor + índice de perfusión PI' },
      { label: 'Apagado', value: 'Automático al retirar el dedo' },
    ],
    includes: ['1 Pulsioxímetro Oxicare', 'Cordón de sujeción', 'Manual técnico'],
    unitPriceCop: 62000,
    unitLabel: 'Equipo',
    imageUrl: IMG_OXICARE,
    active: true,
    sortOrder: 6,
    variants: [
      { id: 'oxicare-a5', label: 'Oxicare A5 (Pantalla OLED)', sku: 'QL035-A5', priceCop: 62000 },
      { id: 'oxicare-a3', label: 'Oxicare A3 (TFT Multicolor + PI)', sku: 'QL035-A3', priceCop: 68000 },
    ],
  },
  {
    id: 'pruebas-rapidas-hcg',
    sku: 'QL045',
    name: 'Pruebas Rápidas de Embarazo HCG (Cassette / Midstream / Suero)',
    brand: 'Quirurlab Diagnóstico',
    category: 'respiratoria-pruebas',
    categoryLabel: 'Respiratoria y Pruebas',
    shortDescription:
      'Detección cualitativa rápida de gonadotropina coriónica humana (hCG) en presentaciones para laboratorio clínico y venta en droguería.',
    fullDescription:
      'Alta sensibilidad y especificidad en lectura rápida. Disponible en formato cassette para orina, formato midstream de un solo paso y kit combinado para muestras de suero u orina en laboratorio.',
    highlights: ['Lectura rápida', 'Suero y orina', 'Formato droguería e IPS'],
    specs: [
      { label: 'Analito', value: 'hCG cualitativa' },
      { label: 'Presentaciones', value: 'Cassette orina · Midstream · Kit Suero/Orina' },
      { label: 'Empaque', value: 'Sobre metalizado individual sellado' },
    ],
    includes: ['Caja o unidades según presentación seleccionada', 'Inserto de interpretación'],
    unitPriceCop: 28000,
    unitLabel: 'Caja / Pack',
    imageUrl: IMG_HCG_TEST,
    active: true,
    sortOrder: 7,
    variants: [
      { id: 'hcg-cassette', label: 'HCG Cassette Orina (Caja × 25)', sku: 'QL045-CAS', priceCop: 28000 },
      { id: 'hcg-midstream', label: 'HCG Midstream Un Paso (Pack × 10)', sku: 'QL045-MID', priceCop: 34000 },
      { id: 'hcg-suero-orina', label: 'Kit HCG Suero / Orina Lab (Caja × 25)', sku: 'QL045-SO', priceCop: 36000 },
    ],
  },
  {
    id: 'tiras-reactivas-linea',
    sku: 'QL010',
    name: 'Tiras Reactivas de Glucosa (Caja × 50 uds)',
    brand: 'OKMeter / GlucoLeader / Glucocare',
    category: 'tiras-puncion',
    categoryLabel: 'Tiras y Punción',
    shortDescription:
      'Tiras reactivas originales en frasco hermético de 50 unidades para todas las líneas de glucómetros de nuestro portafolio.',
    fullDescription:
      'Disponibilidad continua de tiras reactivas originales con vencimiento largo para reposición institucional, droguerías y pacientes. Seleccione la referencia exacta compatible con su medidor.',
    highlights: ['Caja × 50 tiras', 'Vencimiento largo', 'Stock permanente'],
    specs: [
      { label: 'Presentación', value: 'Frasco / Caja por 50 tiras reactivas' },
      { label: 'Almacenamiento', value: 'Temperatura ambiente 4 °C a 30 °C' },
      { label: 'Rotación', value: 'Lotes frescos con trazabilidad' },
    ],
    includes: ['1 Caja × 50 tiras reactivas según referencia seleccionada', 'Inserto técnico'],
    unitPriceCop: 31000,
    unitLabel: 'Caja × 50',
    imageUrl: IMG_TEST_STRIPS,
    featured: true,
    active: true,
    sortOrder: 8,
    variants: [
      { id: 'tiras-okmeter', label: 'OKMeter Match II (GOD)', sku: 'QL010-OK', priceCop: 34000 },
      { id: 'tiras-glucoleader', label: 'GlucoLeader Enhance (GDH bilateral)', sku: 'QL010-GL', priceCop: 39000 },
      { id: 'tiras-glucocare-d', label: 'Glucocare D (GDH)', sku: 'QL010-GD', priceCop: 36000 },
      { id: 'tiras-glucomax', label: 'Glucomax (GOD)', sku: 'QL010-GMX', priceCop: 31000 },
      { id: 'tiras-glucocare-match', label: 'Glucocare Match (GOD)', sku: 'QL010-GM', priceCop: 32000 },
    ],
  },
  {
    id: 'medias-goodlife',
    sku: 'QL050',
    name: 'Medias Terapéuticas Goodlife (Pie Diabético y Cobre)',
    brand: 'Goodlife',
    category: 'respiratoria-pruebas',
    categoryLabel: 'Respiratoria y Pruebas',
    shortDescription:
      'Medias sin costuras irritantes diseñadas para la prevención del pie diabético y recuperación dérmica con fibra antimicrobiana de cobre.',
    fullDescription:
      'Complemento ideal en programas de cuidado integral del paciente diabético y mostradores de droguería. Ajuste no compresivo que favorece la circulación periférica.',
    highlights: ['Sin compresión excesiva', 'Prevención pie diabético', 'Opción cobre antimicrobiano'],
    specs: [
      { label: 'Línea Pie Diabético', value: 'Tejido suave sin costuras molestas' },
      { label: 'Línea Cobre', value: 'Fibra con hilos de cobre antimicrobiano' },
      { label: 'Tallas', value: 'Ajuste anatómico unisex (consultar tallas al cotizar)' },
    ],
    includes: ['1 Par de medias terapéuticas Goodlife en empaque original'],
    unitPriceCop: 29000,
    unitLabel: 'Par',
    imageUrl: IMG_GOODLIFE_SOCKS,
    active: true,
    sortOrder: 9,
    variants: [
      { id: 'goodlife-diabeticos', label: 'Goodlife Pie Diabético', sku: 'QL050-PD', priceCop: 29000 },
      { id: 'goodlife-cobre', label: 'Goodlife Cobre Antimicrobiana', sku: 'QL050-CB', priceCop: 34000 },
    ],
  },
  {
    id: 'termometro-termocare',
    sku: 'QL038',
    name: 'Termómetro Digital Termocare (Rígido / Flex)',
    brand: 'Termocare',
    category: 'signos-vitales',
    categoryLabel: 'Signos Vitales',
    shortDescription:
      'Termómetro clínico digital con lectura en 60 segundos, alerta sonora y memoria automática de la última medición.',
    fullDescription:
      'Disponible en punta rígida estándar y punta flexible Termocare Flex para mayor comodidad en pediatría y cuidado familiar.',
    highlights: ['Lectura en 1 minuto', 'Memoria última toma', 'Punta rígida o flexible'],
    specs: [
      { label: 'Sitio de medición', value: 'Axilar, bucal o rectal' },
      { label: 'Tiempo de lectura', value: 'Aproximadamente 60 segundos' },
      { label: 'Memoria', value: 'Almacena última lectura registrada' },
    ],
    includes: ['1 Termómetro digital Termocare', 'Estuche plástico protector'],
    unitPriceCop: 12500,
    unitLabel: 'Unidad',
    imageUrl: IMG_TERMOCARE,
    active: true,
    sortOrder: 10,
    variants: [
      { id: 'termocare-rigido', label: 'Termocare Punta Rígida', sku: 'QL038-R', priceCop: 12500 },
      { id: 'termocare-flex', label: 'Termocare Flex Punta Flexible', sku: 'QL038-F', priceCop: 16500 },
    ],
  },
  {
    id: 'lancetas-presscare',
    sku: 'QL015',
    name: 'Lancetas Estériles Presscare y Safety Presscare',
    brand: 'Presscare',
    category: 'tiras-puncion',
    categoryLabel: 'Tiras y Punción',
    shortDescription:
      'Lancetas estériles 30G universales y lancetas de seguridad de un solo uso con retracción irreversible para bioseguridad clínica.',
    fullDescription:
      'Punta biselada ultrafina de 30G para reducir molestia en la punción capilar. Versión Safety Presscare ideal para cumplimiento de protocolos de bioseguridad en IPS y toma de muestras hospitalarias.',
    highlights: ['Calibre 30G ultrafino', 'Opción retracción segura', 'Esterilizadas gamma'],
    specs: [
      { label: 'Calibre estándar', value: '30G (universal)' },
      { label: 'Versión Safety', value: 'Mecanismo automático con retracción irreversible' },
      { label: 'Presentación', value: 'Caja × 100 unidades estériles' },
    ],
    includes: ['1 Caja × 100 lancetas estériles según presentación'],
    unitPriceCop: 16500,
    unitLabel: 'Caja × 100',
    imageUrl: IMG_PRESSCARE_LANCETS,
    active: true,
    sortOrder: 11,
    variants: [
      { id: 'presscare-30g', label: 'Presscare Estériles 30G (×100)', sku: 'QL015-30G', priceCop: 16500 },
      { id: 'safety-presscare', label: 'Safety Presscare Retracción Segura (×100)', sku: 'QL015-SAF', priceCop: 38000 },
    ],
  },
  {
    id: 'glucocare-d',
    sku: 'QL003',
    name: 'Sistema de Monitoreo Glucocare D',
    brand: 'Glucocare',
    category: 'glucosa',
    categoryLabel: 'Monitoreo de Glucosa',
    shortDescription:
      'Medidor de glucosa de alta precisión con respuesta en 5 segundos, memoria de 1.000 lecturas y compatibilidad GDH.',
    fullDescription:
      'Equipo ergonómico de lectura en 5 segundos compatible con muestras capilares, venosas y arteriales. Ideal para programas de seguimiento metabólico ambulatorio.',
    highlights: ['Lectura en 5 s', '1.000 memorias', 'Muestras capilar/venosa'],
    specs: [
      { label: 'Tiempo de respuesta', value: '5 segundos' },
      { label: 'Capacidad de memoria', value: '1.000 mediciones' },
      { label: 'Enzima de tira compatible', value: 'Glucosa deshidrogenasa' },
    ],
    includes: [
      '1 Medidor Glucocare D',
      'Dispositivo de punción y estuche',
      'Manual de usuario',
    ],
    unitPriceCop: 54000,
    unitLabel: 'Equipo',
    imageUrl: IMG_GLUCOCARE_D,
    active: true,
    sortOrder: 12,
  },
  {
    id: 'sterilance-lde4',
    sku: 'QL018',
    name: 'Dispositivo de Punción Universal Sterilance LDE4',
    brand: 'Sterilance',
    category: 'tiras-puncion',
    categoryLabel: 'Tiras y Punción',
    shortDescription:
      'Puncionador capilar universal con selector de profundidad ajustable, compatible con la mayoría de lancetas estándar del mercado.',
    fullDescription:
      'Diseño ergonómico de disparo suave y expulsor higiénico que facilita la recolección de muestra capilar tanto en consulta como en el hogar.',
    highlights: ['Compatible universal', 'Profundidad graduable', 'Expulsor práctico'],
    specs: [
      { label: 'Compatibilidad', value: 'Lancetas estándar universales' },
      { label: 'Control de profundidad', value: 'Niveles ajustables según grosor de piel' },
      { label: 'Uso', value: 'Individual / reposición de kits' },
    ],
    includes: ['1 Dispositivo de punción Sterilance LDE4'],
    unitPriceCop: 14000,
    unitLabel: 'Unidad',
    imageUrl: IMG_STERILANCE,
    active: true,
    sortOrder: 13,
  },
  {
    id: 'glucomax-match-line',
    sku: 'QL004',
    name: 'Medidores Capilares Glucomax y Glucocare Match',
    brand: 'Glucomax / Glucocare',
    category: 'glucosa',
    categoryLabel: 'Monitoreo de Glucosa',
    shortDescription:
      'Sistemas económicos de monitoreo en sangre capilar con resultados en 8 segundos y pantalla de alto contraste.',
    fullDescription:
      'Alternativa confiable de excelente relación costo-beneficio para pacientes en autocontrol diario y abastecimiento de droguerías locales.',
    highlights: ['Resultados en 8 s', 'Sangre capilar', 'Alto contraste'],
    specs: [
      { label: 'Tiempo de medición', value: '8 segundos' },
      { label: 'Muestra', value: 'Sangre total capilar' },
      { label: 'Memoria (Glucocare Match)', value: 'Hasta 1.000 resultados' },
    ],
    includes: ['1 Medidor seleccionado', 'Estuche personal', 'Manual en español'],
    unitPriceCop: 46000,
    unitLabel: 'Equipo',
    imageUrl: IMG_GLUCOMAX,
    active: true,
    sortOrder: 14,
    variants: [
      { id: 'glucomax', label: 'Glucomax (8 seg)', sku: 'QL004-MX', priceCop: 46000 },
      { id: 'glucocare-match', label: 'Glucocare Match (1.000 mem)', sku: 'QL004-GM', priceCop: 49000 },
    ],
  },
];
