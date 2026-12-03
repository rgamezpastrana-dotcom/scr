import { StudyPurposeOption, ScaleOption } from '../types';

export const STUDY_PURPOSES: StudyPurposeOption[] = [
  {
    id: 'cadastre_engineering',
    title: 'Topografía, Obra Civil y Catastro Urbano',
    subtitle: 'Preservación de formas y ángulos rectos ortogonales',
    idealProperty: 'Conforme',
    description:
      'Requiere un SRC conforme donde la escala en cualquier punto sea independiente de la dirección. Esencial para trazado de obras, límites de parcelas, edificación y cálculo de pendientes.',
    recommendedFamily: 'UTM / Gauss-Krüger / Proyecciones Oficiales Conformes',
    iconName: 'Compass',
  },
  {
    id: 'area_calculation',
    title: 'Cálculo de Superficies y Estudios Ambientales',
    subtitle: 'Preservación matemática estricta de áreas de polígonos',
    idealProperty: 'Equivalente',
    description:
      'Indispensable para inventarios forestales, deforestación, catastro rústico, zonificación agroecológica y cálculo de biomasa donde no se toleran errores de escala acumulados.',
    recommendedFamily: 'Albers Equal-Area / LAEA (Lambert Azimuthal) / UTM Local',
    iconName: 'Ruler',
  },
  {
    id: 'regional_planning',
    title: 'Ordenamiento Territorial y Cuencas Hidrográficas',
    subtitle: 'Cartografía departamental, regional o de cuenca',
    idealProperty: 'Conforme',
    description:
      'Ideal para proyectos que abarcan varios municipios o una cuenca hidrológica continua. Prioriza los sistemas oficiales de proyección unificada para evitar saltos entre hojas.',
    recommendedFamily: 'Sistema Oficial Único Nacional / UTM local',
    iconName: 'Layers',
  },
  {
    id: 'linear_infrastructure',
    title: 'Infraestructuras Lineales y Redes de Servicios',
    subtitle: 'Vías, gasoductos, líneas de transmisión y acueductos',
    idealProperty: 'Conforme',
    description:
      'Proyectos de gran longitud donde la distorsión debe mantenerse homogénea a lo largo del corredor. En proyectos de más de un huso, se requiere proyección nacional unificada.',
    recommendedFamily: 'Transversa de Mercator Nacional / Conforme Cónica',
    iconName: 'GitCommit',
  },
  {
    id: 'radial_buffer',
    title: 'Distancias Radiales y Zonas de Influencia',
    subtitle: 'Análisis concéntricos desde un epicentro o antena',
    idealProperty: 'Equidistante',
    description:
      'Análisis de cobertura de telecomunicaciones, distancias de evacuación ante riesgos volcánicos/químicos o áreas de servicio isócronas.',
    recommendedFamily: 'Azimutal Equidistante / UTM local',
    iconName: 'Target',
  },
  {
    id: 'web_mapping',
    title: 'Publicación Web y Geovisores en Línea',
    subtitle: 'Integración con Leaflet, OpenLayers, Mapbox o QGIS2Web',
    idealProperty: 'Afiláctica / Compromiso',
    description:
      'Proyección estricta para la pirámide de teselas ráster web (XYZ Tiles / TMS) como OpenStreetMap o Google Satellite. No recomendada para mediciones de área.',
    recommendedFamily: 'WGS 84 / Pseudo-Mercator (EPSG:3857)',
    iconName: 'Globe',
  },
  {
    id: 'gps_mobile_field',
    title: 'Levantamiento GNSS de Campo y Captura Móvil',
    subtitle: 'Formularios para QField, Mergin Maps y GPS de mano',
    idealProperty: 'Conforme',
    description:
      'Almacenamiento nativo de coordenadas capturadas por antenas GPS en formato elipsoidal universal, listo para su posterior procesamiento en gabinete.',
    recommendedFamily: 'WGS 84 Geográfico (EPSG:4326) / UTM local',
    iconName: 'Navigation',
  },
];

export const SCALE_OPTIONS: ScaleOption[] = [
  {
    id: 'local',
    title: 'Local / Municipal',
    rangeKm: '< 60 km',
    description: 'El área de estudio queda completamente contenida dentro de un único huso UTM sin distorsión en los bordes.',
    utmConstraint: 'Óptimo para UTM con factor de escala k ≈ 0.9996 a 1.0004.',
  },
  {
    id: 'regional',
    title: 'Regional / Departamental / Cuenca',
    rangeKm: '60 - 400 km',
    description: 'Puede intersectar la línea fronteriza entre dos husos UTM contiguos.',
    utmConstraint: 'Evaluar si se usa el huso predominante o proyección unificada.',
  },
  {
    id: 'national',
    title: 'Nacional / Todo el País',
    rangeKm: '> 400 km',
    description: 'Abarca múltiples zonas cartográficas.',
    utmConstraint: 'Requiere proyecciones oficiales nacionales continuas (ej. EPSG:9377 en Colombia, EPSG:25830 extendido en España, EPSG:6372 en México).',
  },
  {
    id: 'continental_global',
    title: 'Continental o Global',
    rangeKm: 'Multinacional',
    description: 'Cartografía a escala de continente o mundial.',
    utmConstraint: 'Proyecciones cónicas, azimutales equivalentes (LAEA) o almacenamiento WGS 84.',
  },
];

export interface PresetLocation {
  name: string;
  country: string;
  lat: number;
  lng: number;
  highlight: string;
}

export const PRESET_LOCATIONS: PresetLocation[] = [
  {
    name: 'Orizaba (Veracruz, México)',
    country: 'México',
    lat: 18.849722,
    lng: -97.103611,
    highlight: 'Huso UTM 14N - Mexico ITRF2008 (EPSG:6369)',
  },
  {
    name: 'Madrid (España Peninsular)',
    country: 'España',
    lat: 40.4168,
    lng: -3.7038,
    highlight: 'Huso UTM 30N - ETRS89 (EPSG:25830)',
  },
  {
    name: 'Santiago de Compostela / Galicia',
    country: 'España',
    lat: 42.8782,
    lng: -8.5448,
    highlight: 'Huso UTM 29N - ETRS89 (EPSG:25829)',
  },
  {
    name: 'Barcelona / Cataluña',
    country: 'España',
    lat: 41.3851,
    lng: 2.1734,
    highlight: 'Huso UTM 31N - ETRS89 (EPSG:25831)',
  },
  {
    name: 'Las Palmas de Gran Canaria',
    country: 'España (Canarias)',
    lat: 28.1248,
    lng: -15.43,
    highlight: 'REGCAN95 / UTM 28N (EPSG:4083)',
  },
  {
    name: 'Bogotá (Colombia)',
    country: 'Colombia',
    lat: 4.711,
    lng: -74.0721,
    highlight: 'MAGNA-SIRGAS Origen-Nacional (EPSG:9377)',
  },
  {
    name: 'Ciudad de México',
    country: 'México',
    lat: 19.4326,
    lng: -99.1332,
    highlight: 'ITRF2008 / LCC (EPSG:6372) o UTM 14N',
  },
  {
    name: 'Santiago de Chile',
    country: 'Chile',
    lat: -33.4489,
    lng: -70.6693,
    highlight: 'SIRGAS-Chile / UTM 19S (EPSG:5362)',
  },
  {
    name: 'Buenos Aires',
    country: 'Argentina',
    lat: -34.6037,
    lng: -58.3816,
    highlight: 'POSGAR 2007 / Argentina Faja 4 (EPSG:5346)',
  },
  {
    name: 'Lima',
    country: 'Perú',
    lat: -12.0464,
    lng: -77.0428,
    highlight: 'WGS 84 / UTM 18S (EPSG:32718)',
  },
  {
    name: 'Quito',
    country: 'Ecuador',
    lat: -0.1807,
    lng: -78.4678,
    highlight: 'WGS 84 / UTM 17S (EPSG:32717)',
  },
  {
    name: 'São Paulo',
    country: 'Brasil',
    lat: -23.5505,
    lng: -46.6333,
    highlight: 'SIRGAS 2000 / UTM 23S (EPSG:31983)',
  },
  {
    name: 'París',
    country: 'Francia / Europa',
    lat: 48.8566,
    lng: 2.3522,
    highlight: 'ETRS89 / UTM 31N o LAEA (EPSG:3035)',
  },
];
