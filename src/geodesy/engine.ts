/**
 * Motor Geodésico y Cartográfico para QGIS
 * Implementación estricta basada en normativas oficiales de IOGP (EPSG Dataset),
 * ISO 19111 y la documentación oficial de QGIS.
 * REGLA: No inventar términos inexistentes. Todos los códigos EPSG, datums,
 * elipsoides y proyecciones son reales y vigentes.
 */

import {
  Coordinates,
  LocationAnalysis,
  PurposeId,
  ScaleId,
  CRSRecommendation,
  AlternativeCRS,
  UnsuitableCRS,
  PropertyType,
} from '../types';

/**
 * Convierte grados decimales a formato Sexagesimal DMS (Grados, Minutos, Segundos)
 */
export function decimalToDMS(deg: number, isLat: boolean): string {
  const absolute = Math.abs(deg);
  const degrees = Math.floor(absolute);
  const minutesNotTruncated = (absolute - degrees) * 60;
  const minutes = Math.floor(minutesNotTruncated);
  const seconds = ((minutesNotTruncated - minutes) * 60).toFixed(2);
  const direction = isLat ? (deg >= 0 ? 'N' : 'S') : deg >= 0 ? 'E' : 'W';
  return `${degrees}° ${minutes}' ${seconds}" ${direction}`;
}

/**
 * Convierte coordenadas geodésicas (Latitud, Longitud en WGS84) a coordenadas proyectadas UTM (X Este, Y Norte)
 * Algoritmo canónico riguroso de Redfearn / Transversa de Mercator sobre elipsoide WGS84 / GRS80
 */
export function latLngToUTM(
  lat: number,
  lng: number,
  forceZone?: number
): {
  zone: number;
  hemisphere: 'N' | 'S';
  easting: number;
  northing: number;
  formattedX: string;
  formattedY: string;
  gridString: string;
} {
  const a = 6378137.0; // Semi-eje mayor WGS84 en metros
  const f = 1 / 298.257223563; // Achatamiento WGS84
  const b = a * (1 - f);
  const e2 = (a * a - b * b) / (a * a);
  const ep2 = (a * a - b * b) / (b * b);

  let normLng = (lng + 180) % 360;
  if (normLng < 0) normLng += 360;
  normLng -= 180;

  const zone = forceZone || Math.floor((normLng + 180) / 6) + 1;
  const hemisphere: 'N' | 'S' = lat >= 0 ? 'N' : 'S';
  const centralMeridian = zone * 6 - 183;

  const radLat = (lat * Math.PI) / 180;
  const radLng = (normLng * Math.PI) / 180;
  const radCm = (centralMeridian * Math.PI) / 180;
  const dLng = radLng - radCm;
  const k0 = 0.9996;

  const sinLat = Math.sin(radLat);
  const cosLat = Math.cos(radLat);
  const tanLat = Math.tan(radLat);

  const N = a / Math.sqrt(1 - e2 * sinLat * sinLat);
  const T = tanLat * tanLat;
  const C = ep2 * cosLat * cosLat;
  const A = cosLat * dLng;

  const M =
    a *
    ((1 - e2 / 4 - (3 * e2 * e2) / 64 - (5 * e2 * e2 * e2) / 256) * radLat -
      ((3 * e2) / 8 + (3 * e2 * e2) / 32 + (45 * e2 * e2 * e2) / 1024) *
        Math.sin(2 * radLat) +
      ((15 * e2 * e2) / 256 + (45 * e2 * e2 * e2) / 1024) * Math.sin(4 * radLat) -
      ((35 * e2 * e2 * e2) / 3072) * Math.sin(6 * radLat));

  let easting =
    k0 *
      N *
      (A +
        ((1 - T + C) * Math.pow(A, 3)) / 6 +
        ((5 - 18 * T + T * T + 72 * C - 58 * ep2) * Math.pow(A, 5)) / 120) +
    500000.0;

  let northing =
    k0 *
    (M +
      N *
        tanLat *
        ((A * A) / 2 +
          ((5 - T + 9 * C + 4 * C * C) * Math.pow(A, 4)) / 24 +
          ((61 - 58 * T + T * T + 600 * C - 330 * ep2) * Math.pow(A, 6)) / 720));

  if (lat < 0) {
    northing += 10000000.0;
  }

  const formattedX = `${easting.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m E`;
  const formattedY = `${northing.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m N`;
  const gridString = `Zona ${zone}${hemisphere} • X: ${Math.round(easting).toLocaleString('es-ES')} m E, Y: ${Math.round(northing).toLocaleString('es-ES')} m N`;

  return {
    zone,
    hemisphere,
    easting: Number(easting.toFixed(2)),
    northing: Number(northing.toFixed(2)),
    formattedX,
    formattedY,
    gridString,
  };
}

/**
 * Convierte coordenadas proyectadas UTM (X Este, Y Norte, Huso, Hemisferio) a coordenadas geográficas (Latitud, Longitud)
 */
export function utmToLatLng(
  easting: number,
  northing: number,
  zone: number,
  hemisphere: 'N' | 'S'
): { lat: number; lng: number } {
  const a = 6378137.0;
  const f = 1 / 298.257223563;
  const b = a * (1 - f);
  const e2 = (a * a - b * b) / (a * a);
  const ep2 = (a * a - b * b) / (b * b);
  const k0 = 0.9996;

  const x = easting - 500000.0;
  let y = northing;
  if (hemisphere === 'S') {
    y -= 10000000.0;
  }

  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const M = y / k0;
  const mu = M / (a * (1 - e2 / 4 - (3 * e2 * e2) / 64 - (5 * e2 * e2 * e2) / 256));

  const phi1 =
    mu +
    ((3 * e1) / 2 - (27 * Math.pow(e1, 3)) / 32) * Math.sin(2 * mu) +
    ((21 * e1 * e1) / 16 - (55 * Math.pow(e1, 4)) / 32) * Math.sin(4 * mu) +
    ((151 * Math.pow(e1, 3)) / 96) * Math.sin(6 * mu) +
    ((1097 * Math.pow(e1, 4)) / 512) * Math.sin(8 * mu);

  const sinPhi1 = Math.sin(phi1);
  const cosPhi1 = Math.cos(phi1);
  const tanPhi1 = Math.tan(phi1);

  const N1 = a / Math.sqrt(1 - e2 * sinPhi1 * sinPhi1);
  const T1 = tanPhi1 * tanPhi1;
  const C1 = ep2 * cosPhi1 * cosPhi1;
  const R1 = (a * (1 - e2)) / Math.pow(1 - e2 * sinPhi1 * sinPhi1, 1.5);
  const D = x / (N1 * k0);

  const latRad =
    phi1 -
    ((N1 * tanPhi1) / R1) *
      ((D * D) / 2 -
        ((5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * Math.pow(D, 4)) / 24 +
        ((61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * Math.pow(D, 6)) / 720);

  const centralMeridian = zone * 6 - 183;
  const lngRad =
    (centralMeridian * Math.PI) / 180 +
    (D -
      ((1 + 2 * T1 + C1) * Math.pow(D, 3)) / 6 +
      ((5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * Math.pow(D, 5)) / 120) /
      cosPhi1;

  return {
    lat: Number(((latRad * 180) / Math.PI).toFixed(6)),
    lng: Number(((lngRad * 180) / Math.PI).toFixed(6)),
  };
}

/**
 * Analiza las coordenadas geográficas de entrada para calcular parámetros geodésicos
 */
export function analyzeLocation(coords: Coordinates): LocationAnalysis {
  const { lat, lng } = coords;

  // Normalizar longitud entre -180 y 180
  let normLng = (lng + 180) % 360;
  if (normLng < 0) normLng += 360;
  normLng -= 180;

  // Cálculo canónico del Huso UTM (Zonas 1 a 60 de 6° de amplitud longitudinal)
  const utmZone = Math.floor((normLng + 180) / 6) + 1;
  const hemisphere = lat >= 0 ? 'N' : 'S';

  // Meridiano central del huso UTM
  const utmCentralMeridian = utmZone * 6 - 183;
  const deltaMeridian = Math.abs(normLng - utmCentralMeridian);

  // Estimación matemática del factor de escala lineal k en la proyección Transversa de Mercator:
  // k ≈ k0 * (1 + (delta_lambda * cos(phi))^2 / 2)
  const radLat = (lat * Math.PI) / 180;
  const radDeltaLng = (deltaMeridian * Math.PI) / 180;
  const k0 = 0.9996; // Factor de escala en el meridiano central de UTM
  const scaleFactor = k0 * (1 + Math.pow(radDeltaLng * Math.cos(radLat), 2) / 2);

  const isPolar = lat > 84 || lat < -80;

  // Cálculo canónico riguroso de coordenadas proyectadas UTM (Este X, Norte Y en metros)
  const utmCalc = latLngToUTM(lat, normLng, utmZone);

  // Detección geográfica aproximada para vincular sistemas nacionales oficiales
  let countryCode: string | undefined;
  let countryName: string | undefined;
  let jurisdictionName: string | undefined;

  // España (Península e Islas)
  if (lat >= 27.0 && lat <= 44.0 && normLng >= -19.0 && normLng <= 5.0) {
    countryCode = 'ES';
    countryName = 'España';
    if (lat < 30.0 && normLng < -13.0) {
      jurisdictionName = 'Comunidad Autónoma de Canarias (REGCAN95)';
    } else {
      jurisdictionName = 'Península Ibérica y Baleares (ETRS89)';
    }
  }
  // Colombia
  else if (lat >= -4.5 && lat <= 13.5 && normLng >= -79.5 && normLng <= -66.5) {
    countryCode = 'CO';
    countryName = 'Colombia';
    jurisdictionName = 'República de Colombia (MAGNA-SIRGAS Origen Nacional)';
  }
  // México
  else if (lat >= 14.5 && lat <= 33.0 && normLng >= -118.5 && normLng <= -86.0) {
    countryCode = 'MX';
    countryName = 'México';
    jurisdictionName = 'Estados Unidos Mexicanos (ITRF2008 / INEGI)';
  }
  // Chile
  else if (lat >= -56.0 && lat <= -17.5 && normLng >= -76.0 && normLng <= -66.0) {
    countryCode = 'CL';
    countryName = 'Chile';
    jurisdictionName = 'República de Chile (SIRGAS-Chile)';
  }
  // Argentina
  else if (lat >= -55.5 && lat <= -21.5 && normLng >= -74.0 && normLng <= -53.0) {
    countryCode = 'AR';
    countryName = 'Argentina';
    jurisdictionName = 'República Argentina (POSGAR 2007 / Fajas Gauss-Krüger)';
  }
  // Perú
  else if (lat >= -18.5 && lat <= 0.0 && normLng >= -81.5 && normLng <= -68.5) {
    countryCode = 'PE';
    countryName = 'Perú';
    jurisdictionName = 'República del Perú (WGS 84 / REGPMOC)';
  }
  // Ecuador
  else if (lat >= -5.0 && lat <= 2.0 && normLng >= -92.0 && normLng <= -75.0) {
    countryCode = 'EC';
    countryName = 'Ecuador';
    jurisdictionName = 'República del Ecuador (WGS 84 / SIRGAS-Ecuador)';
  }
  // Brasil
  else if (lat >= -34.0 && lat <= 5.5 && normLng >= -74.0 && normLng <= -34.5) {
    countryCode = 'BR';
    countryName = 'Brasil';
    jurisdictionName = 'República Federativa do Brasil (SIRGAS 2000)';
  }
  // Estados Unidos continental
  else if (lat >= 24.5 && lat <= 49.5 && normLng >= -125.0 && normLng <= -66.5) {
    countryCode = 'US';
    countryName = 'Estados Unidos';
    jurisdictionName = 'United States (NAD83 / State Plane & Albers)';
  }
  // Europa Continental (INSPIRE)
  else if (lat >= 34.0 && lat <= 71.0 && normLng >= -10.0 && normLng <= 40.0) {
    countryCode = 'EU';
    countryName = 'Europa Continental';
    jurisdictionName = 'Unión Europea (Marco Geodésico ETRS89 / Directiva INSPIRE)';
  }

  return {
    lat,
    lng: normLng,
    latDMS: decimalToDMS(lat, true),
    lngDMS: decimalToDMS(normLng, false),
    utmZone,
    hemisphere,
    utmCentralMeridian,
    deltaMeridian,
    estimatedScaleFactor: Number(scaleFactor.toFixed(5)),
    utmEasting: utmCalc.easting,
    utmNorthing: utmCalc.northing,
    utmFormattedX: utmCalc.formattedX,
    utmFormattedY: utmCalc.formattedY,
    utmGridString: utmCalc.gridString,
    countryCode,
    countryName,
    jurisdictionName,
    isPolar,
  };
}

/**
 * Genera la recomendación técnica rigurosa de SRC para QGIS
 */
export function determineOptimalCRS(
  loc: LocationAnalysis,
  purpose: PurposeId,
  scale: ScaleId
): CRSRecommendation {
  const { lat, utmZone, hemisphere, utmCentralMeridian, countryCode } = loc;

  // Casos especiales Polares
  if (loc.isPolar) {
    if (lat > 84) {
      return buildUPSNorth(loc, purpose);
    } else {
      return buildUPSSouth(loc, purpose);
    }
  }

  // Caso: Propósito de Visores Web
  if (purpose === 'web_mapping') {
    return buildWebMappingRecommendation(loc, scale);
  }

  // Caso: Levantamiento GPS y Colecta Móvil Pura
  if (purpose === 'gps_mobile_field' && scale !== 'local') {
    return buildGPSFieldRecommendation(loc);
  }

  // Casos por Jurisdicción Nacional Oficial
  if (countryCode === 'ES') {
    return buildSpainRecommendation(loc, purpose, scale);
  }

  if (countryCode === 'CO') {
    return buildColombiaRecommendation(loc, purpose, scale);
  }

  if (countryCode === 'MX') {
    return buildMexicoRecommendation(loc, purpose, scale);
  }

  if (countryCode === 'CL') {
    return buildChileRecommendation(loc, purpose, scale);
  }

  if (countryCode === 'AR') {
    return buildArgentinaRecommendation(loc, purpose, scale);
  }

  if (countryCode === 'PE') {
    return buildPeruRecommendation(loc, purpose, scale);
  }

  if (countryCode === 'BR') {
    return buildBrazilRecommendation(loc, purpose, scale);
  }

  if (countryCode === 'US') {
    return buildUSRecommendation(loc, purpose, scale);
  }

  if (countryCode === 'EU' && (purpose === 'area_calculation' || scale === 'national' || scale === 'continental_global')) {
    return buildEuropeLAEARecommendation(loc, purpose);
  }

  // Caso Genérico Mundial: UTM Universal Transverse Mercator WGS 84
  return buildGlobalUTMRecommendation(loc, purpose, scale);
}

/**
 * Función de conveniencia que acepta directamente coordenadas
 */
export function determineBestCRS(
  coords: Coordinates,
  purpose: PurposeId,
  scale: ScaleId
): CRSRecommendation {
  const loc = analyzeLocation(coords);
  return determineOptimalCRS(loc, purpose, scale);
}

// -------------------------------------------------------------------------
// GENERADORES TÉCNICOS POR JURISDICCIÓN Y PROPÓSITO
// -------------------------------------------------------------------------

function buildSpainRecommendation(loc: LocationAnalysis, purpose: PurposeId, scale: ScaleId): CRSRecommendation {
  const isCanarias = loc.lat < 30.0 && loc.lng < -13.0;

  if (isCanarias) {
    // Canarias: REGCAN95 / UTM zone 28N (EPSG:4083)
    return {
      epsg: 4083,
      name: 'REGCAN95 / UTM zone 28N',
      authority: 'EPSG',
      type: 'Proyectado',
      projectionName: 'Transversa de Mercator (UTM)',
      property: 'Conforme',
      datum: 'Red Geodésica de Canarias 1995 (REGCAN95)',
      ellipsoid: 'GRS 1980 (Semi-eje mayor a=6378137.0 m, 1/f=298.257222101)',
      units: 'Metro (m)',
      areaOfUse: 'España - Islas Canarias (Lanzarote, Fuerteventura, Gran Canaria, Tenerife, La Palma, La Gomera, El Hierro).',
      centralMeridian: -15,
      falseEasting: 500000,
      falseNorthing: 0,
      scaleFactor: 0.9996,
      justification: 'Sistema geodésico oficial obligatorio para la Comunidad Autónoma de Canarias en virtud del Real Decreto 1071/2007. El datum REGCAN95 está densificado sobre el marco ITRF93/SIRGAS compatible con WGS 84.',
      isOfficialNational: true,
      officialNormative: 'Real Decreto 1071/2007 (España), art. 3.',
      projString: '+proj=utm +zone=28 +ellps=GRS80 +units=m +no_defs',
      wkt2: 'PROJCRS["REGCAN95 / UTM zone 28N", BASEGEOGCRS["REGCAN95", DATUM["Red Geodesica de Canarias 1995", ELLIPSOID["GRS 1980",6378137,298.257222101]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["UTM zone 28N", METHOD["Transverse Mercator"], PARAMETER["Latitude of natural origin",0], PARAMETER["Longitude of natural origin",-15], PARAMETER["Scale factor at natural origin",0.9996], PARAMETER["False easting",500000], PARAMETER["False northing",0], UNIT["metre",1]], CS[Cartesian,2], AXIS["(E)",east], AXIS["(N)",north], USAGE[SCOPE["GIS, Topografía, Catastro"], AREA["Canarias"], BBOX[27.0,-18.5,29.5,-13.0]], ID["EPSG",4083]]',
      qgisSteps: getStandardQgisSteps(4083),
      criticalWarnings: [
        '¡ATENCIÓN! La antigua cartografía en datum Pico de las Nieves o ED50 (EPSG:23028) está legalmente obsoleta desde el 1 de enero de 2015. Si incorpora capas en ED50, es OBLIGATORIO aplicar en QGIS la rejilla NTv2 oficial del IGN ("spab2.gsb") para evitar discrepancias de más de 100 metros.',
      ],
      alternatives: [
        {
          epsg: 4081,
          name: 'REGCAN95 (Geográfico 2D)',
          type: 'Geográfico 2D',
          property: 'Conforme',
          idealFor: 'Intercambio de datos brutos y almacenamiento GNSS',
          reason: 'Coordenadas en grados decimales (lat, lon) sobre elipsoide GRS 1980.',
        },
        {
          epsg: 32628,
          name: 'WGS 84 / UTM zone 28N',
          type: 'Proyectado',
          property: 'Conforme',
          idealFor: 'Proyectos internacionales no sujetos a licitación pública española',
          reason: 'Prácticamente coincidente con REGCAN95 a escala submétrica.',
        },
      ],
      unsuitable: getCommonUnsuitableCrss(loc),
    };
  }

  // España Peninsular y Baleares
  // Selección de huso UTM: 29N, 30N o 31N
  let epsg = 25830;
  let zoneName = '30N';
  let centralLon = -3;

  if (loc.utmZone === 29) {
    epsg = 25829;
    zoneName = '29N';
    centralLon = -9;
  } else if (loc.utmZone === 31) {
    epsg = 25831;
    zoneName = '31N';
    centralLon = 3;
  }

  // Si el proyecto abarca toda España Peninsular (Escala Nacional)
  if (scale === 'national') {
    return {
      epsg: 25830,
      name: 'ETRS89 / UTM zone 30N (Extendido oficial)',
      authority: 'EPSG',
      type: 'Proyectado',
      projectionName: 'Transversa de Mercator (Huso 30 extendido)',
      property: 'Conforme',
      datum: 'European Terrestrial Reference System 1989 (ETRS89)',
      ellipsoid: 'GRS 1980 (Semi-eje mayor a=6378137.0 m, 1/f=298.257222101)',
      units: 'Metro (m)',
      areaOfUse: 'España peninsular completa y mar territorial adyacente.',
      centralMeridian: -3,
      falseEasting: 500000,
      falseNorthing: 0,
      scaleFactor: 0.9996,
      justification: 'Para series cartográficas oficiales que abarquen toda España Peninsular, el Real Decreto 1071/2007 establece la adopción del huso UTM 30 como sistema unificado de representación continua, evitando partir el territorio en tres husos.',
      isOfficialNational: true,
      officialNormative: 'Real Decreto 1071/2007 (España), art. 4 apartado 3.',
      projString: '+proj=utm +zone=30 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs',
      wkt2: 'PROJCRS["ETRS89 / UTM zone 30N", BASEGEOGCRS["ETRS89", DATUM["European Terrestrial Reference System 1989", ELLIPSOID["GRS 1980",6378137,298.257222101]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["UTM zone 30N", METHOD["Transverse Mercator"], PARAMETER["Latitude of natural origin",0], PARAMETER["Longitude of natural origin",-3], PARAMETER["Scale factor at natural origin",0.9996], PARAMETER["False easting",500000], PARAMETER["False northing",0], UNIT["metre",1]], CS[Cartesian,2], AXIS["(E)",east], AXIS["(N)",north], ID["EPSG",25830]]',
      qgisSteps: getStandardQgisSteps(25830),
      criticalWarnings: [
        'En los extremos oriental (Galicia) y occidental (Cataluña/Baleares), la extensión del huso 30 introduce factores de escala que pueden superar 1.0015. Para proyectos de obra civil de precisión local en esas zonas se debe usar el huso local (29N o 31N).',
      ],
      alternatives: [
        {
          epsg: 4258,
          name: 'ETRS89 (Geográfico)',
          type: 'Geográfico 2D',
          property: 'Conforme',
          idealFor: 'Bases de datos espaciales (PostGIS / GeoPackage) sin proyección fija',
          reason: 'Estándar de interoperabilidad europea INSPIRE.',
        },
        {
          epsg: 3035,
          name: 'ETRS89 / LAEA Europe',
          type: 'Proyectado',
          property: 'Equivalente',
          idealFor: 'Estudios de área, biomasa o estadísticas ambientales de ámbito estatal o europeo',
          reason: 'Proyección Azimutal Equivalente de Lambert que conserva 100% las áreas sin distorsión de superficie.',
        },
      ],
      unsuitable: getCommonUnsuitableCrss(loc),
    };
  }

  // Proyecto Local / Regional en España Peninsular
  return {
    epsg,
    name: `ETRS89 / UTM zone ${zoneName}`,
    authority: 'EPSG',
    type: 'Proyectado',
    projectionName: 'Transversa de Mercator (UTM)',
    property: 'Conforme',
    datum: 'European Terrestrial Reference System 1989 (ETRS89)',
    ellipsoid: 'GRS 1980 (Semi-eje mayor a=6378137.0 m, 1/f=298.257222101)',
    units: 'Metro (m)',
    areaOfUse: `España peninsular en el meridiano central ${centralLon}° (Huso ${zoneName}).`,
    centralMeridian: centralLon,
    falseEasting: 500000,
    falseNorthing: 0,
    scaleFactor: 0.9996,
    justification: `Sistema oficial de referencia geodésico obligatorio en España para cartografía oficial en coordenadas planas UTM según Real Decreto 1071/2007. Ofrece máxima precisión métrica local con distorsión lineal controlada (k entre 0.9996 y 1.0004).`,
    isOfficialNational: true,
    officialNormative: 'Real Decreto 1071/2007, de 27 de julio (BOE núm. 207).',
    projString: `+proj=utm +zone=${zoneName.replace('N', '')} +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs`,
    wkt2: `PROJCRS["ETRS89 / UTM zone ${zoneName}", BASEGEOGCRS["ETRS89", DATUM["European Terrestrial Reference System 1989", ELLIPSOID["GRS 1980",6378137,298.257222101]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["UTM zone ${zoneName}", METHOD["Transverse Mercator"], PARAMETER["Latitude of natural origin",0], PARAMETER["Longitude of natural origin",${centralLon}], PARAMETER["Scale factor at natural origin",0.9996], PARAMETER["False easting",500000], PARAMETER["False northing",0], UNIT["metre",1]], CS[Cartesian,2], AXIS["(E)",east], AXIS["(N)",north], ID["EPSG",${epsg}]]`,
    qgisSteps: getStandardQgisSteps(epsg),
    criticalWarnings: [
      'El datum histórico ED50 (EPSG:23029, 23030, 23031) quedó derogado en España el 1 de enero de 2015. Si trabaja con shapefiles o CAD antiguos en ED50, NUNCA cambie el SRC solo "al vuelo": debe reproyectar usando la rejilla oficial NTv2 del IGN (spab2.gsb). De lo contrario cometerá un error sistemático de entre 100 y 200 metros.',
    ],
    alternatives: [
      {
        epsg: 4258,
        name: 'ETRS89 (Geográfico)',
        type: 'Geográfico 2D',
        property: 'Conforme',
        idealFor: 'Intercambio de datos e INSPIRE',
        reason: 'Coordenadas en grados sexagesimales/decimales sin distorsión proyectiva cartográfica.',
      },
      {
        epsg: 3035,
        name: 'ETRS89 / LAEA Europe',
        type: 'Proyectado',
        property: 'Equivalente',
        idealFor: 'Inventarios agrarios y forestales a escala comarcal o superior',
        reason: 'Conserva matemáticamente las áreas de polígonos.',
      },
    ],
    unsuitable: getCommonUnsuitableCrss(loc),
  };
}

function buildColombiaRecommendation(loc: LocationAnalysis, _purpose: PurposeId, _scale: ScaleId): CRSRecommendation {
  // Colombia: Sistema Oficial Único Nacional MAGNA-SIRGAS Origen-Nacional (EPSG:9377)
  return {
    epsg: 9377,
    name: 'MAGNA-SIRGAS / Origen-Nacional',
    authority: 'EPSG',
    type: 'Proyectado',
    projectionName: 'Transversa de Mercator (Origen Único Nacional)',
    property: 'Conforme',
    datum: 'Marco Geocéntrico Nacional de Referencia (MAGNA-SIRGAS)',
    ellipsoid: 'GRS 1980 (Semi-eje mayor a=6378137.0 m, 1/f=298.257222101)',
    units: 'Metro (m)',
    areaOfUse: 'Colombia - Continental y aguas territoriales (todo el territorio nacional).',
    centralMeridian: -73.0,
    falseEasting: 5000000,
    falseNorthing: 2000000,
    scaleFactor: 0.9992,
    justification: 'Sistema oficial único de coordenadas proyectadas para la República de Colombia, adoptado con carácter obligatorio por el Instituto Geográfico Agustín Codazzi (IGAC) mediante Resoluciones 471 de 2020 y 529 de 2020. Sustituye y unifica los 5 antiguos orígenes cartográficos (Bogotá-MAGNA, Este-Central, etc.), evitando fraccionamientos en proyectos lineales e interdepartamentales.',
    isOfficialNational: true,
    officialNormative: 'Resolución IGAC 471 de 2020 y Resolución 529 de 2020.',
    projString: '+proj=tmerc +lat_0=4 +lon_0=-73 +k=0.9992 +x_0=5000000 +y_0=2000000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs',
    wkt2: 'PROJCRS["MAGNA-SIRGAS / Origen-Nacional", BASEGEOGCRS["MAGNA-SIRGAS", DATUM["Marco Geocentrico Nacional de Referencia", ELLIPSOID["GRS 1980",6378137,298.257222101]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["Colombia Transverse Mercator", METHOD["Transverse Mercator"], PARAMETER["Latitude of natural origin",4], PARAMETER["Longitude of natural origin",-73], PARAMETER["Scale factor at natural origin",0.9992], PARAMETER["False easting",5000000], PARAMETER["False northing",2000000], UNIT["metre",1]], CS[Cartesian,2], AXIS["(E)",east], AXIS["(N)",north], USAGE[SCOPE["Topografia, catastro, planificacion SIG en Colombia"], AREA["Colombia"], BBOX[-4.5,-79.5,13.5,-66.5]], ID["EPSG",9377]]',
    qgisSteps: getStandardQgisSteps(9377),
    criticalWarnings: [
      '¡CRÍTICO!: Los antiguos 5 orígenes colombianos (Bogotá EPSG:3116, Bogotá Central EPSG:21897, Este EPSG:3117, Este-Este EPSG:3118 y Oeste EPSG:3115) están legalmente derogados para nuevos proyectos catastrales y de ingeniería en Colombia. Todo entregable oficial ante el IGAC, ANLA o Corporaciones Autónomas Regionales (CAR) debe entregarse en EPSG:9377.',
      'Nota sobre coordenadas numéricas: El Falso Este de 5,000,000 m y Falso Norte de 2,000,000 m fueron diseñados para que las coordenadas numéricas tengan 7 cifras en Este y 7 cifras en Norte, reconociéndose de inmediato y evitando colisiones con los antiguos orígenes.',
    ],
    alternatives: [
      {
        epsg: 4686,
        name: 'MAGNA-SIRGAS (Geográfico 2D)',
        type: 'Geográfico 2D',
        property: 'Conforme',
        idealFor: 'Intercambio de datos brutos GPS / GNSS y almacenamiento institucional',
        reason: 'Coordenadas en latitud/longitud elipsoidales GRS 1980 compatibles con SIRGAS2000 y WGS 84.',
      },
      {
        epsg: 3116,
        name: 'MAGNA-SIRGAS / Colombia Bogota zone (Derogado)',
        type: 'Proyectado',
        property: 'Conforme',
        idealFor: 'Compatibilidad con cartografía histórica previa a 2020',
        reason: 'Origen central tradicional en el Observatorio Astronómico de Bogotá.',
      },
    ],
    unsuitable: getCommonUnsuitableCrss(loc),
  };
}

function buildMexicoRecommendation(loc: LocationAnalysis, purpose: PurposeId, scale: ScaleId): CRSRecommendation {
  // México: Si es nacional o regional amplio -> México ITRF2008 / LCC (EPSG:6372)
  if (scale === 'national' || scale === 'regional' || purpose === 'area_calculation') {
    return {
      epsg: 6372,
      name: 'Mexico ITRF2008 / LCC',
      authority: 'EPSG',
      type: 'Proyectado',
      projectionName: 'Conforme Cónica de Lambert (LCC)',
      property: 'Conforme',
      datum: 'International Terrestrial Reference Frame 2008 (ITRF2008)',
      ellipsoid: 'GRS 1980 (Semi-eje mayor a=6378137.0 m, 1/f=298.257222101)',
      units: 'Metro (m)',
      areaOfUse: 'México - Todo el territorio nacional continental y plataformas marítimas.',
      centralMeridian: -102.0,
      falseEasting: 2500000,
      falseNorthing: 0,
      scaleFactor: 1.0,
      justification: 'Sistema cartográfico oficial adoptado por el Instituto Nacional de Estadística y Geografía (INEGI) para mapas de cobertura estatal y nacional en México. La proyección Cónica Conforme de Lambert con dos paralelos estándar (17°30\'N y 29°30\'N) minimiza las deformaciones en la vasta extensión este-oeste de la República Mexicana.',
      isOfficialNational: true,
      officialNormative: 'Norma Técnica para el Sistema Geodésico Nacional del INEGI (DOF 23-12-2010).',
      projString: '+proj=lcc +lat_1=17.5 +lat_2=29.5 +lat_0=12 +lon_0=-102 +x_0=2500000 +y_0=0 +ellps=GRS80 +units=m +no_defs',
      wkt2: 'PROJCRS["Mexico ITRF2008 / LCC", BASEGEOGCRS["Mexico ITRF2008", DATUM["International Terrestrial Reference Frame 2008", ELLIPSOID["GRS 1980",6378137,298.257222101]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["Mexico Conformal Conic", METHOD["Lambert Conic Conformal (2SP)"], PARAMETER["Latitude of false origin",12], PARAMETER["Longitude of false origin",-102], PARAMETER["Latitude of 1st standard parallel",17.5], PARAMETER["Latitude of 2nd standard parallel",29.5], PARAMETER["Easting at false origin",2500000], PARAMETER["Northing at false origin",0], UNIT["metre",1]], CS[Cartesian,2], AXIS["(E)",east], AXIS["(N)",north], ID["EPSG",6372]]',
      qgisSteps: getStandardQgisSteps(6372),
      criticalWarnings: [
        'En cartografía catastral de escala muy grande (1:1,000 a 1:5,000 en municipios específicos), verifique si el catastro municipal requiere la zona UTM ITRF2008 correspondiente (zonas 11N a 16N) para evitar factores de escala cónicos.',
        'El datum histórico NAD27 (EPSG:4267) presenta desfases de entre 30 y 200 metros con respecto a ITRF2008/WGS84. Si usa capas antiguas en NAD27, aplique la rejilla de transformación del INEGI.',
      ],
      alternatives: [
        {
          epsg: 6362 + loc.utmZone, // e.g. 6369 for UTM 14N
          name: `Mexico ITRF2008 / UTM zone ${loc.utmZone}N`,
          type: 'Proyectado',
          property: 'Conforme',
          idealFor: 'Proyectos de ingeniería municipal y levantamientos topográficos locales',
          reason: `Proyección local dentro del huso ${loc.utmZone}N de México con factor de escala 0.9996.`,
        },
        {
          epsg: 4326,
          name: 'WGS 84 (Geográfico 2D)',
          type: 'Geográfico 2D',
          property: 'Conforme',
          idealFor: 'Intercambio general y GPS de campo',
          reason: 'Coordenadas universales en latitud/longitud.',
        },
      ],
      unsuitable: getCommonUnsuitableCrss(loc),
    };
  }

  // Proyecto local en México por zona UTM (11N a 16N)
  const itrfUtmEpsg = 6355 + loc.utmZone; // 6369 para zona 14N
  return {
    epsg: itrfUtmEpsg,
    name: `Mexico ITRF2008 / UTM zone ${loc.utmZone}N`,
    authority: 'EPSG',
    type: 'Proyectado',
    projectionName: 'Transversa de Mercator (UTM)',
    property: 'Conforme',
    datum: 'ITRF2008 (INEGI)',
    ellipsoid: 'GRS 1980',
    units: 'Metro (m)',
    areaOfUse: `México - Huso ${loc.utmZone}N (${loc.utmCentralMeridian}°W).`,
    centralMeridian: loc.utmCentralMeridian,
    falseEasting: 500000,
    falseNorthing: 0,
    scaleFactor: 0.9996,
    justification: `Sistema oficial de coordenadas planas locales para la faja UTM ${loc.utmZone}N en México. Recomendado para proyectos de ingeniería, agua potable, alcantarillado y catastro urbano local.`,
    isOfficialNational: true,
    officialNormative: 'Norma Técnica para el Sistema Geodésico Nacional del INEGI.',
    projString: `+proj=utm +zone=${loc.utmZone} +ellps=GRS80 +units=m +no_defs`,
    wkt2: `PROJCRS["Mexico ITRF2008 / UTM zone ${loc.utmZone}N", BASEGEOGCRS["Mexico ITRF2008", DATUM["International Terrestrial Reference Frame 2008", ELLIPSOID["GRS 1980",6378137,298.257222101]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["UTM zone ${loc.utmZone}N", METHOD["Transverse Mercator"], PARAMETER["Latitude of natural origin",0], PARAMETER["Longitude of natural origin",${loc.utmCentralMeridian}], PARAMETER["Scale factor at natural origin",0.9996], PARAMETER["False easting",500000], PARAMETER["False northing",0], UNIT["metre",1]], CS[Cartesian,2], AXIS["(E)",east], AXIS["(N)",north], ID["EPSG",${itrfUtmEpsg}]]`,
    qgisSteps: getStandardQgisSteps(itrfUtmEpsg),
    criticalWarnings: [
      'Si el proyecto se extiende horizontalmente más allá de los límites del huso 6° (cruzando el meridiano divisorio), se recomienda cambiar a la proyección unificada México ITRF2008 / LCC (EPSG:6372).',
    ],
    alternatives: [
      {
        epsg: 6372,
        name: 'Mexico ITRF2008 / LCC',
        type: 'Proyectado',
        property: 'Conforme',
        idealFor: 'Proyectos que superen el ámbito de un solo municipio o crucen husos UTM',
        reason: 'Proyección cónica nacional continua.',
      },
    ],
    unsuitable: getCommonUnsuitableCrss(loc),
  };
}

function buildChileRecommendation(loc: LocationAnalysis, _purpose: PurposeId, _scale: ScaleId): CRSRecommendation {
  const zone = loc.utmZone; // Generalmente 18 o 19 en Chile continental
  const epsg = zone === 18 ? 5361 : zone === 19 ? 5362 : 32700 + zone;
  const name = zone === 18 || zone === 19 ? `SIRGAS-Chile / UTM zone ${zone}S` : `WGS 84 / UTM zone ${zone}S`;

  return {
    epsg,
    name,
    authority: 'EPSG',
    type: 'Proyectado',
    projectionName: 'Transversa de Mercator (UTM)',
    property: 'Conforme',
    datum: 'SIRGAS-Chile (RGN - Red Geodésica Nacional)',
    ellipsoid: 'GRS 1980 (compatible con WGS 84)',
    units: 'Metro (m)',
    areaOfUse: `Chile continental - Huso ${zone} Sur.`,
    centralMeridian: loc.utmCentralMeridian,
    falseEasting: 500000,
    falseNorthing: 10000000,
    scaleFactor: 0.9996,
    justification: `Sistema geodésico oficial de la República de Chile según el Instituto Geográfico Militar (IGM) y el Ministerio de Bienes Nacionales. La proyección UTM Huso ${zone}S garantiza conformidad angular y mínima deformación métrica en el eje longitudinal de Chile.`,
    isOfficialNational: true,
    officialNormative: 'Decreto Supremo Nº 86 de 2004, Ministerio de Bienes Nacionales de Chile.',
    projString: `+proj=utm +zone=${zone} +south +ellps=GRS80 +units=m +no_defs`,
    wkt2: `PROJCRS["${name}", BASEGEOGCRS["SIRGAS-Chile", DATUM["SIRGAS-Chile", ELLIPSOID["GRS 1980",6378137,298.257222101]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["UTM zone ${zone}S", METHOD["Transverse Mercator"], PARAMETER["Latitude of natural origin",0], PARAMETER["Longitude of natural origin",${loc.utmCentralMeridian}], PARAMETER["Scale factor at natural origin",0.9996], PARAMETER["False easting",500000], PARAMETER["False northing",10000000], UNIT["metre",1]], CS[Cartesian,2], AXIS["(E)",east], AXIS["(N)",north], ID["EPSG",${epsg}]]`,
    qgisSteps: getStandardQgisSteps(epsg),
    criticalWarnings: [
      '¡Atención en minería y catastro rural histórico!: Los datums antiguos PSAD56 (EPSG:24878 / 24879) y SAD69 provocan un desfase de posición de hasta 300 a 400 metros respecto a SIRGAS-Chile. NUNCA mezcle capas en PSAD56 sin reproyección estricta.',
    ],
    alternatives: [
      {
        epsg: 5360,
        name: 'SIRGAS-Chile (Geográfico 2D)',
        type: 'Geográfico 2D',
        property: 'Conforme',
        idealFor: 'Intercambio de datos y estaciones GNSS permanentes',
        reason: 'Coordenadas elipsoidales oficiales.',
      },
      {
        epsg: 32700 + zone,
        name: `WGS 84 / UTM zone ${zone}S`,
        type: 'Proyectado',
        property: 'Conforme',
        idealFor: 'Compatibilidad con sensores remotos internacionales (Sentinel, Landsat)',
        reason: 'Idéntico a escala práctica métrica.',
      },
    ],
    unsuitable: getCommonUnsuitableCrss(loc),
  };
}

function buildArgentinaRecommendation(loc: LocationAnalysis, _purpose: PurposeId, scale: ScaleId): CRSRecommendation {
  // Argentina divide su territorio en 7 fajas Gauss-Krüger de 3° de ancho, basadas en el datum POSGAR 2007
  // Meridianos centrales: 1 (69°W), 2 (66°W), 3 (63°W), 4 (60°W), 5 (57°W), 6 (54°W), 7 (51°W)
  const lng = loc.lng;
  let faja = 4;
  let centralLon = -60;
  let epsg = 5346;

  if (lng < -67.5) { faja = 1; centralLon = -69; epsg = 5343; }
  else if (lng < -64.5) { faja = 2; centralLon = -66; epsg = 5344; }
  else if (lng < -61.5) { faja = 3; centralLon = -63; epsg = 5345; }
  else if (lng < -58.5) { faja = 4; centralLon = -60; epsg = 5346; }
  else if (lng < -55.5) { faja = 5; centralLon = -57; epsg = 5347; }
  else if (lng < -52.5) { faja = 6; centralLon = -54; epsg = 5348; }
  else { faja = 7; centralLon = -51; epsg = 5349; }

  // Falso Este en Gauss-Krüger Argentina = (Faja * 1,000,000) + 500,000
  const falseEasting = faja * 1000000 + 500000;

  return {
    epsg,
    name: `POSGAR 2007 / Argentina ${faja}`,
    authority: 'EPSG',
    type: 'Proyectado',
    projectionName: 'Gauss-Krüger (Transversa de Mercator con fajas de 3°)',
    property: 'Conforme',
    datum: 'Posiciones Geodésicas Argentinas 2007 (POSGAR 2007)',
    ellipsoid: 'GRS 1980 (a=6378137.0 m, 1/f=298.257222101)',
    units: 'Metro (m)',
    areaOfUse: `Argentina - Faja ${faja} (Meridiano central ${centralLon}°W).`,
    centralMeridian: centralLon,
    falseEasting,
    falseNorthing: 10000078.28,
    scaleFactor: 1.0, // Factor en el meridiano central en Gauss-Krüger clásico es 1.0
    justification: `Marco geodésico y sistema de proyección oficial adoptado por el Instituto Geográfico Nacional (IGN) de la República Argentina según Disposición IGN 10/2009. El sistema Gauss-Krüger con fajas estrechas de 3° garantiza que el factor de escala no difiera más de 0.0001 (10 cm por km) en todo el territorio.`,
    isOfficialNational: true,
    officialNormative: 'Disposición IGN N° 10/2009 y Ley de Catastro Nacional 26.209.',
    projString: `+proj=tmerc +lat_0=-90 +lon_0=${centralLon} +k=1 +x_0=${falseEasting} +y_0=0 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs`,
    wkt2: `PROJCRS["POSGAR 2007 / Argentina ${faja}", BASEGEOGCRS["POSGAR 2007", DATUM["Posiciones Geodesicas Argentinas 2007", ELLIPSOID["GRS 1980",6378137,298.257222101]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["Argentina zone ${faja}", METHOD["Transverse Mercator"], PARAMETER["Latitude of natural origin",-90], PARAMETER["Longitude of natural origin",${centralLon}], PARAMETER["Scale factor at natural origin",1], PARAMETER["False easting",${falseEasting}], PARAMETER["False northing",0], UNIT["metre",1]], CS[Cartesian,2], AXIS["(Y)",east], AXIS["(X)",north], ID["EPSG",${epsg}]]`,
    qgisSteps: getStandardQgisSteps(epsg),
    criticalWarnings: [
      'En Gauss-Krüger Argentina, el primer dígito del valor X (Este) indica siempre el número de faja (ej. 4.500.000 m corresponde al meridiano central de la Faja 4). NUNCA recorte ese dígito.',
      'El datum histórico Campo Inchauspe 1969 (EPSG:22191 a 22197) genera errores de hasta 60 metros si no se transforma a POSGAR 2007.',
    ],
    alternatives: [
      {
        epsg: 5342,
        name: 'POSGAR 2007 (Geográfico 2D)',
        type: 'Geográfico 2D',
        property: 'Conforme',
        idealFor: 'Intercambio institucional y geodesia pura',
        reason: 'Coordenadas elipsoidales GRS 1980 para Argentina.',
      },
      {
        epsg: 32700 + loc.utmZone,
        name: `WGS 84 / UTM zone ${loc.utmZone}S`,
        type: 'Proyectado',
        property: 'Conforme',
        idealFor: 'Análisis que requiera alineación con estándares globales satelitales',
        reason: 'Proyección UTM estándar en metros.',
      },
    ],
    unsuitable: getCommonUnsuitableCrss(loc),
  };
}

function buildPeruRecommendation(loc: LocationAnalysis, _purpose: PurposeId, _scale: ScaleId): CRSRecommendation {
  const zone = loc.utmZone;
  const epsg = 32700 + zone; // 32717, 32718 o 32719

  return {
    epsg,
    name: `WGS 84 / UTM zone ${zone}S`,
    authority: 'EPSG',
    type: 'Proyectado',
    projectionName: 'Transversa de Mercator (UTM)',
    property: 'Conforme',
    datum: 'World Geodetic System 1984 (incorporado en REGPMOC por el IGN Perú)',
    ellipsoid: 'WGS 84 (a=6378137.0 m, 1/f=298.257223563)',
    units: 'Metro (m)',
    areaOfUse: `Perú - Huso ${zone} Sur (Meridiano central ${loc.utmCentralMeridian}°W).`,
    centralMeridian: loc.utmCentralMeridian,
    falseEasting: 500000,
    falseNorthing: 10000000,
    scaleFactor: 0.9996,
    justification: `Sistema cartográfico oficial de la República del Perú establecido por el Instituto Geográfico Nacional (IGN) mediante Resolución Jefatural N° 079-2006-IGN/OAJ/DGC. Conforme con la Red Geodésica Geocéntrica Nacional (REGPMOC) vinculada al marco SIRGAS.`,
    isOfficialNational: true,
    officialNormative: 'Resolución Jefatural IGN N° 079-2006-IGN/OAJ/DGC (Perú).',
    projString: `+proj=utm +zone=${zone} +south +datum=WGS84 +units=m +no_defs`,
    wkt2: `PROJCRS["WGS 84 / UTM zone ${zone}S", BASEGEOGCRS["WGS 84", DATUM["World Geodetic System 1984", ELLIPSOID["WGS 84",6378137,298.257223563]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["UTM zone ${zone}S", METHOD["Transverse Mercator"], PARAMETER["Latitude of natural origin",0], PARAMETER["Longitude of natural origin",${loc.utmCentralMeridian}], PARAMETER["Scale factor at natural origin",0.9996], PARAMETER["False easting",500000], PARAMETER["False northing",10000000], UNIT["metre",1]], CS[Cartesian,2], AXIS["(E)",east], AXIS["(N)",north], ID["EPSG",${epsg}]]`,
    qgisSteps: getStandardQgisSteps(epsg),
    criticalWarnings: [
      '¡Atención en catastro de predios rurales (MINAGRI/COFOPRI)!: El antiguo sistema PSAD56 (EPSG:24877, 24878, 24879) fue legalmente desestimado en Perú. La diferencia entre PSAD56 y WGS 84 en territorio peruano oscila entre 350 y 420 metros.',
    ],
    alternatives: [
      {
        epsg: 4326,
        name: 'WGS 84 (Geográfico 2D)',
        type: 'Geográfico 2D',
        property: 'Conforme',
        idealFor: 'Datos brutos GPS de campo y capas GeoJSON',
        reason: 'Coordenadas elipsoidales universales.',
      },
    ],
    unsuitable: getCommonUnsuitableCrss(loc),
  };
}

function buildBrazilRecommendation(loc: LocationAnalysis, _purpose: PurposeId, _scale: ScaleId): CRSRecommendation {
  const zone = loc.utmZone;
  const epsg = 31958 + zone; // SIRGAS 2000 / UTM zone 18S a 25S: e.g. Zone 23S -> 31983
  const validEpsg = epsg >= 31978 && epsg <= 31985 ? epsg : 32700 + zone;

  return {
    epsg: validEpsg,
    name: `SIRGAS 2000 / UTM zone ${zone}S`,
    authority: 'EPSG',
    type: 'Proyectado',
    projectionName: 'Transversa de Mercator (UTM)',
    property: 'Conforme',
    datum: 'Sistema de Referencia Geocêntrico para as Américas 2000 (SIRGAS 2000)',
    ellipsoid: 'GRS 1980 (a=6378137.0 m, 1/f=298.257222101)',
    units: 'Metro (m)',
    areaOfUse: `Brasil - Fuso ${zone} Sul.`,
    centralMeridian: loc.utmCentralMeridian,
    falseEasting: 500000,
    falseNorthing: 10000000,
    scaleFactor: 0.9996,
    justification: `Sistema geodésico de referência oficial do Brasil instituído pelo IBGE (Instituto Brasileiro de Geografia e Estatística) conforme Resolução do Presidente do IBGE nº 1/2005. Obrigatório para todos os levantamentos cadastrais e de engenharia no Brasil.`,
    isOfficialNational: true,
    officialNormative: 'Resolução IBGE nº 01/2005 (Brasil).',
    projString: `+proj=utm +zone=${zone} +south +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs`,
    wkt2: `PROJCRS["SIRGAS 2000 / UTM zone ${zone}S", BASEGEOGCRS["SIRGAS 2000", DATUM["Sistema de Referencia Geocentrico para las Americas 2000", ELLIPSOID["GRS 1980",6378137,298.257222101]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["UTM zone ${zone}S", METHOD["Transverse Mercator"], PARAMETER["Latitude of natural origin",0], PARAMETER["Longitude of natural origin",${loc.utmCentralMeridian}], PARAMETER["Scale factor at natural origin",0.9996], PARAMETER["False easting",500000], PARAMETER["False northing",10000000], UNIT["metre",1]], CS[Cartesian,2], AXIS["(E)",east], AXIS["(N)",north], ID["EPSG",${validEpsg}]]`,
    qgisSteps: getStandardQgisSteps(validEpsg),
    criticalWarnings: [
      'Cuidado com dados históricos em Córrego Alegre ou SAD69 (EPSG:29193, etc.). O desvio entre SAD69 e SIRGAS 2000 no Brasil alcança de 60 a 70 metros. Utilize sempre as grades oficiais de transformação do IBGE (progrid).',
    ],
    alternatives: [
      {
        epsg: 4674,
        name: 'SIRGAS 2000 (Geográfico 2D)',
        type: 'Geográfico 2D',
        property: 'Conforme',
        idealFor: 'Bancos de dados geográficos (PostGIS) em todo o Brasil',
        reason: 'Datum oficial nacional.',
      },
    ],
    unsuitable: getCommonUnsuitableCrss(loc),
  };
}

function buildUSRecommendation(loc: LocationAnalysis, purpose: PurposeId, scale: ScaleId): CRSRecommendation {
  // Si es nacional o cálculo de áreas en USA continental -> NAD83 / Conus Albers (EPSG:5070)
  if (scale === 'national' || scale === 'continental_global' || purpose === 'area_calculation') {
    return {
      epsg: 5070,
      name: 'NAD83 / Conus Albers',
      authority: 'EPSG',
      type: 'Proyectado',
      projectionName: 'Albers Equal Area Conic',
      property: 'Equivalente',
      datum: 'North American Datum 1983',
      ellipsoid: 'GRS 1980',
      units: 'Metro (m)',
      areaOfUse: 'Estados Unidos - 48 estados contiguos (CONUS).',
      centralMeridian: -96,
      falseEasting: 1000000,
      falseNorthing: 0,
      scaleFactor: 1.0,
      justification: 'Estándar oficial del USGS (United States Geological Survey) y USDA para cartografía temática, cálculos de superficie, inventarios agrícolas y capas ambientales en todo el territorio continental de EE.UU. Su propiedad equivalente garantiza el cálculo exacto de áreas sin deformación métrica de superficie.',
      isOfficialNational: true,
      officialNormative: 'USGS National Atlas Equal Area Standard.',
      projString: '+proj=aea +lat_1=29.5 +lat_2=45.5 +lat_0=23 +lon_0=-96 +x_0=1000000 +y_0=0 +ellps=GRS80 +datum=NAD83 +units=m +no_defs',
      wkt2: 'PROJCRS["NAD83 / Conus Albers", BASEGEOGCRS["NAD83", DATUM["North American Datum 1983", ELLIPSOID["GRS 1980",6378137,298.257222101]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["Conus Albers", METHOD["Albers Equal Area"], PARAMETER["Latitude of false origin",23], PARAMETER["Longitude of false origin",-96], PARAMETER["Latitude of 1st standard parallel",29.5], PARAMETER["Latitude of 2nd standard parallel",45.5], PARAMETER["Easting at false origin",1000000], PARAMETER["Northing at false origin",0], UNIT["metre",1]], CS[Cartesian,2], AXIS["(E)",east], AXIS["(N)",north], ID["EPSG",5070]]',
      qgisSteps: getStandardQgisSteps(5070),
      criticalWarnings: [
        'No es un sistema conforme local. Para obras civiles y planos de parcelamiento urbano en EE.UU., se debe utilizar la zona State Plane (SPCS) local del condado/estado en pies (US survey foot o International foot) o metros.',
      ],
      alternatives: [
        {
          epsg: 26900 + loc.utmZone,
          name: `NAD83 / UTM zone ${loc.utmZone}N`,
          type: 'Proyectado',
          property: 'Conforme',
          idealFor: 'Proyectos locales de ingeniería en el huso correspondiente',
          reason: 'Proyección UTM oficial en datum NAD83.',
        },
      ],
      unsuitable: getCommonUnsuitableCrss(loc),
    };
  }

  // Local UTM en USA
  const epsg = 26900 + loc.utmZone;
  return {
    epsg,
    name: `NAD83 / UTM zone ${loc.utmZone}N`,
    authority: 'EPSG',
    type: 'Proyectado',
    projectionName: 'Transversa de Mercator (UTM)',
    property: 'Conforme',
    datum: 'North American Datum 1983 (NAD83)',
    ellipsoid: 'GRS 1980',
    units: 'Metro (m)',
    areaOfUse: `Estados Unidos - Huso ${loc.utmZone}N (${loc.utmCentralMeridian}°W).`,
    centralMeridian: loc.utmCentralMeridian,
    falseEasting: 500000,
    falseNorthing: 0,
    scaleFactor: 0.9996,
    justification: `Sistema conforme estándar en metros para la zona UTM ${loc.utmZone}N en Norteamérica, basado en el datum geocéntrico continental NAD83.`,
    isOfficialNational: true,
    officialNormative: 'NOAA / National Geodetic Survey (NGS).',
    projString: `+proj=utm +zone=${loc.utmZone} +datum=NAD83 +units=m +no_defs`,
    wkt2: `PROJCRS["NAD83 / UTM zone ${loc.utmZone}N", BASEGEOGCRS["NAD83", DATUM["North American Datum 1983", ELLIPSOID["GRS 1980",6378137,298.257222101]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["UTM zone ${loc.utmZone}N", METHOD["Transverse Mercator"], PARAMETER["Latitude of natural origin",0], PARAMETER["Longitude of natural origin",${loc.utmCentralMeridian}], PARAMETER["Scale factor at natural origin",0.9996], PARAMETER["False easting",500000], PARAMETER["False northing",0], UNIT["metre",1]], CS[Cartesian,2], AXIS["(E)",east], AXIS["(N)",north], ID["EPSG",${epsg}]]`,
    qgisSteps: getStandardQgisSteps(epsg),
    criticalWarnings: [
      'Si interactúa con capas del NGS en State Plane, verifique si la unidad de entrega requerida es el US Survey Foot o el Metro.',
    ],
    alternatives: [
      {
        epsg: 4269,
        name: 'NAD83 (Geográfico 2D)',
        type: 'Geográfico 2D',
        property: 'Conforme',
        idealFor: 'Bases de datos federales',
        reason: 'Estándar oficial en coordenadas angulares.',
      },
    ],
    unsuitable: getCommonUnsuitableCrss(loc),
  };
}

function buildEuropeLAEARecommendation(loc: LocationAnalysis, _purpose: PurposeId): CRSRecommendation {
  return {
    epsg: 3035,
    name: 'ETRS89 / LAEA Europe',
    authority: 'EPSG',
    type: 'Proyectado',
    projectionName: 'Azimutal Equivalente de Lambert (LAEA)',
    property: 'Equivalente',
    datum: 'European Terrestrial Reference System 1989 (ETRS89)',
    ellipsoid: 'GRS 1980',
    units: 'Metro (m)',
    areaOfUse: 'Europa - Países miembros de la UE y EFTA (Directiva INSPIRE).',
    centralMeridian: 10.0,
    falseEasting: 4321000,
    falseNorthing: 3210000,
    scaleFactor: 1.0,
    justification: 'Sistema pan-europeo obligatorio bajo la Directiva INSPIRE (2007/2/CE) y Eurostat para análisis espacial, estadísticas demográficas, inventarios forestales y cálculo de superficies en la Unión Europea. Su condición equivalente garantiza que un polígono de 1.000 ha mida exactamente 1.000 ha en cualquier punto de Europa.',
    isOfficialNational: true,
    officialNormative: 'Directiva INSPIRE (2007/2/CE), Reglamento (UE) nº 1089/2010 de la Comisión.',
    projString: '+proj=laea +lat_0=52 +lon_0=10 +x_0=4321000 +y_0=3210000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs',
    wkt2: 'PROJCRS["ETRS89 / LAEA Europe", BASEGEOGCRS["ETRS89", DATUM["European Terrestrial Reference System 1989", ELLIPSOID["GRS 1980",6378137,298.257222101]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["Europe Equal Area 2001", METHOD["Lambert Azimuthal Equal Area"], PARAMETER["Latitude of natural origin",52], PARAMETER["Longitude of natural origin",10], PARAMETER["False easting",4321000], PARAMETER["False northing",3210000], UNIT["metre",1]], CS[Cartesian,2], AXIS["(Y)",north], AXIS["(X)",east], ID["EPSG",3035]]',
    qgisSteps: getStandardQgisSteps(3035),
    criticalWarnings: [
      'Al ser una proyección equivalente, no conserva los ángulos rectos a escala de planos de edificación urbanos. No la use para replanteo de parcelas urbanas ni trazado de tuberías locales.',
    ],
    alternatives: [
      {
        epsg: 25800 + loc.utmZone,
        name: `ETRS89 / UTM zone ${loc.utmZone}N`,
        type: 'Proyectado',
        property: 'Conforme',
        idealFor: 'Proyectos locales de ingeniería dentro del huso correspondiente',
        reason: 'Preserva formas y ángulos.',
      },
    ],
    unsuitable: getCommonUnsuitableCrss(loc),
  };
}

function buildGlobalUTMRecommendation(loc: LocationAnalysis, _purpose: PurposeId, _scale: ScaleId): CRSRecommendation {
  const { utmZone, hemisphere, utmCentralMeridian } = loc;
  const epsg = hemisphere === 'N' ? 32600 + utmZone : 32700 + utmZone;
  const zoneStr = `${utmZone}${hemisphere}`;
  const falseNorthing = hemisphere === 'N' ? 0 : 10000000;

  return {
    epsg,
    name: `WGS 84 / UTM zone ${zoneStr}`,
    authority: 'EPSG',
    type: 'Proyectado',
    projectionName: 'Transversa de Mercator (UTM Universal)',
    property: 'Conforme',
    datum: 'World Geodetic System 1984 (WGS 84)',
    ellipsoid: 'WGS 84 (a=6378137.0 m, 1/f=298.257223563)',
    units: 'Metro (m)',
    areaOfUse: `Mundial - Faja UTM ${zoneStr} (Meridiano central ${utmCentralMeridian}°).`,
    centralMeridian: utmCentralMeridian,
    falseEasting: 500000,
    falseNorthing,
    scaleFactor: 0.9996,
    justification: `Estándar geodésico global OGC/IOGP para la zona UTM ${zoneStr}. Su formulación conforme minimiza las distorsiones angulares y mantiene el factor de escala entre 0.9996 (en el meridiano central) y 1.0004 (en los bordes del huso de 6°). Es la opción más universalmente compatible en QGIS para proyectos locales y regionales.`,
    isOfficialNational: false,
    projString: `+proj=utm +zone=${utmZone} ${hemisphere === 'S' ? '+south ' : ''}+datum=WGS84 +units=m +no_defs`,
    wkt2: `PROJCRS["WGS 84 / UTM zone ${zoneStr}", BASEGEOGCRS["WGS 84", DATUM["World Geodetic System 1984", ELLIPSOID["WGS 84",6378137,298.257223563]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["UTM zone ${zoneStr}", METHOD["Transverse Mercator"], PARAMETER["Latitude of natural origin",0], PARAMETER["Longitude of natural origin",${utmCentralMeridian}], PARAMETER["Scale factor at natural origin",0.9996], PARAMETER["False easting",500000], PARAMETER["False northing",${falseNorthing}], UNIT["metre",1]], CS[Cartesian,2], AXIS["(E)",east], AXIS["(N)",north], ID["EPSG",${epsg}]]`,
    qgisSteps: getStandardQgisSteps(epsg),
    criticalWarnings: [
      'Si el área de estudio excede la faja de 6° de longitud y penetra en un huso contiguo, los errores de escala en el borde exterior aumentarán significativamente. Para proyectos que abarquen más de un huso, considere una proyección unificada nacional o cónica.',
    ],
    alternatives: [
      {
        epsg: 4326,
        name: 'WGS 84 (Geográfico 2D)',
        type: 'Geográfico 2D',
        property: 'Conforme',
        idealFor: 'Intercambio de datos brutos, GPS y almacenamiento GeoPackage',
        reason: 'Coordenadas en grados decimales sin proyección cartográfica.',
      },
    ],
    unsuitable: getCommonUnsuitableCrss(loc),
  };
}

function buildWebMappingRecommendation(loc: LocationAnalysis, scale: ScaleId): CRSRecommendation {
  return {
    epsg: 3857,
    name: 'WGS 84 / Pseudo-Mercator (Web Mercator)',
    authority: 'EPSG',
    type: 'Proyectado',
    projectionName: 'Popular Visualisation Pseudo-Mercator',
    property: 'Afiláctica / Compromiso',
    datum: 'World Geodetic System 1984 (WGS 84)',
    ellipsoid: 'WGS 84 (Esfera de radio 6378137.0 m para la proyección)',
    units: 'Metro (m)',
    areaOfUse: 'Mundial entre 85.06°S y 85.06°N (Servicios de teselas web).',
    centralMeridian: 0,
    falseEasting: 0,
    falseNorthing: 0,
    scaleFactor: 1.0,
    justification: 'Sistema estándar de teselas cartográficas en cuadrícula regular (XYZ Tiles / TMS / Slippy Map) utilizado por Google Maps, OpenStreetMap, Mapbox, Bing Maps y CartoDB. Imprescindible para publicar geoservicios web o alinear con mapas base en línea.',
    isOfficialNational: false,
    officialNormative: 'OGC OpenGIS Web Map Server Implementation Specification (CRS:84 / EPSG:3857).',
    projString: '+proj=merc +a=6378137 +b=6378137 +lat_ts=0 +lon_0=0 +x_0=0 +y_0=0 +k=1 +units=m +nadgrids=@null +wktext +no_defs',
    wkt2: 'PROJCRS["WGS 84 / Pseudo-Mercator", BASEGEOGCRS["WGS 84", DATUM["World Geodetic System 1984", ELLIPSOID["WGS 84",6378137,298.257223563]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["Popular Visualisation Pseudo-Mercator", METHOD["Popular Visualisation Pseudo Mercator"], PARAMETER["Latitude of natural origin",0], PARAMETER["Longitude of natural origin",0], PARAMETER["False easting",0], PARAMETER["False northing",0], UNIT["metre",1]], CS[Cartesian,2], AXIS["(E)",east], AXIS["(N)",north], ID["EPSG",3857]]',
    qgisSteps: {
      setProjectCrs: [
        'En QGIS, para servir de visor web con capas base de OpenStreetMap o Google Satellite, active EPSG:3857 en la barra de estado inferior.',
        'Sin embargo, mantenga sus capas de análisis vectorial o ráster en su SRC nativo proyectado (ej. UTM o nacional oficial) para los geoprocesos.',
      ],
      reprojectLayer: [
        'Al exportar con "QGIS2Web" (Leaflet u OpenLayers) o publicar en GeoServer/QGIS Server, el servicio reproyectará automáticamente a EPSG:3857.',
      ],
      measurementNotice: '¡ADVERTENCIA CRÍTICA!: NUNCA use la calculadora de campos con "$area" o "$length" en EPSG:3857 sin elipsoide. La proyección deforma el área en función de 1/cos²(latitud), por lo que a 40° de latitud el área se sobreestimará en un 70%, y a 60° de latitud en un 400%.',
    },
    criticalWarnings: [
      '¡PROHIBIDO PARA MEDIR ÁREAS Y DISTANCIAS!: EPSG:3857 NO preserva distancias ni áreas. Solo preserva ángulos rectos de teselas web cuadradas a escala de pantalla. Todo análisis cuantitativo o informe pericial debe hacerse en un SRC proyectado conforme o equivalente local.',
    ],
    alternatives: [
      {
        epsg: 4326,
        name: 'WGS 84 (Geográfico 2D)',
        type: 'Geográfico 2D',
        property: 'Conforme',
        idealFor: 'Consumo de servicios WFS / WMS y almacenamiento de capas',
        reason: 'Formato nativo estándar de geometrías GeoJSON en visores web.',
      },
      {
        epsg: loc.hemisphere === 'N' ? 32600 + loc.utmZone : 32700 + loc.utmZone,
        name: `WGS 84 / UTM zone ${loc.utmZone}${loc.hemisphere}`,
        type: 'Proyectado',
        property: 'Conforme',
        idealFor: 'Análisis cuantitativo de las geometrías antes de publicar',
        reason: 'Mantiene escala métrica real en el área de estudio.',
      },
    ],
    unsuitable: [
      {
        epsg: 4326,
        name: 'WGS 84 (como SRC del Proyecto en Web Mapping)',
        riskTitle: 'Aspecto deformado en pantalla',
        technicalReason: 'Al no tener proyección plana proyectada para pantalla, el mapa se ve achatado verticalmente (relación 1:1 en grados provoca compresión meridiana fuera del ecuador).',
      },
    ],
  };
}

function buildGPSFieldRecommendation(loc: LocationAnalysis): CRSRecommendation {
  return {
    epsg: 4326,
    name: 'WGS 84',
    authority: 'EPSG',
    type: 'Geográfico 2D',
    projectionName: 'Ninguna (Sistema de Coordenadas Geográficas 2D)',
    property: 'Conforme',
    datum: 'World Geodetic System 1984 (WGS 84)',
    ellipsoid: 'WGS 84 (a=6378137.0 m, 1/f=298.257223563)',
    units: 'Grado decimal (°)',
    areaOfUse: 'Mundial (GPS, GNSS, sensores remotos, intercambio de datos).',
    centralMeridian: 0,
    scaleFactor: 1.0,
    justification: 'Sistema geodésico de referencia universal nativo de la constelación NAVSTAR GPS y el estándar OGC por excelencia para el intercambio de datos vectoriales brutos (archivos GPX, KML, GeoJSON y tablas con lat/lon). Es el formato óptimo para diseñar formularios de captura en aplicaciones móviles de campo como QField o Mergin Maps.',
    isOfficialNational: false,
    officialNormative: 'DoD WGS 84 Technical Report (NIMA TR8350.2).',
    projString: '+proj=longlat +datum=WGS84 +no_defs',
    wkt2: 'GEOGCRS["WGS 84", DATUM["World Geodetic System 1984", ELLIPSOID["WGS 84",6378137,298.257223563]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433], CS[ellipsoidal,2], AXIS["geodetic latitude (Lat)",north], AXIS["geodetic longitude (Lon)",east], ID["EPSG",4326]]',
    qgisSteps: {
      setProjectCrs: [
        'En la creación del proyecto para campo en QField: Asigne EPSG:4326 a las capas de puntos levantados para almacenar las coordenadas GPS nativas sin alterar los valores de la antena.',
      ],
      reprojectLayer: [
        'Una vez importados los datos de campo a la oficina en QGIS, repromueva una copia de la capa a UTM o sistema oficial proyectado local para generar planos y cálculos métricos.',
      ],
      measurementNotice: 'Las herramientas que miden en grados decimales carecen de significado métrico directo porque la longitud métrica de 1 grado de longitud varía desde ~111 km en el ecuador hasta 0 km en los polos (función 111.32 * cos(lat)).',
    },
    criticalWarnings: [
      'NO use EPSG:4326 directamente en la Calculadora de Campos para calcular perímetros en metros o áreas en m² a menos que QGIS tenga configurado el elipsoide WGS 84 en las Propiedades del Proyecto (Proyecto > Propiedades > General > Medidas > Elipsoide).',
    ],
    alternatives: [
      {
        epsg: loc.hemisphere === 'N' ? 32600 + loc.utmZone : 32700 + loc.utmZone,
        name: `WGS 84 / UTM zone ${loc.utmZone}${loc.hemisphere}`,
        type: 'Proyectado',
        property: 'Conforme',
        idealFor: 'Medir en campo distancias en metros desde la app móvil',
        reason: 'Permite a QField desplegar cuadrícula métrica en tiempo real.',
      },
    ],
    unsuitable: getCommonUnsuitableCrss(loc),
  };
}

function buildUPSNorth(loc: LocationAnalysis, _purpose: PurposeId): CRSRecommendation {
  return {
    epsg: 32661,
    name: 'WGS 84 / UPS North (N,E)',
    authority: 'EPSG',
    type: 'Proyectado',
    projectionName: 'Estereográfica Polar Universal (UPS)',
    property: 'Conforme',
    datum: 'World Geodetic System 1984',
    ellipsoid: 'WGS 84',
    units: 'Metro (m)',
    areaOfUse: 'Hemisferio Norte por encima de los 84°N (Región Ártica).',
    centralMeridian: 0,
    falseEasting: 2000000,
    falseNorthing: 2000000,
    scaleFactor: 0.994,
    justification: 'La proyección UTM está matemáticamente restringida por la IOGP entre 80°S y 84°N debido a la convergencia extrema de los meridianos en los polos. Para latitudes árticas superiores a 84°N, el sistema oficial internacional complementario de UTM es la Estereográfica Polar Universal (UPS Norte).',
    isOfficialNational: false,
    projString: '+proj=ups +north +datum=WGS84 +units=m +no_defs',
    wkt2: 'PROJCRS["WGS 84 / UPS North (N,E)", BASEGEOGCRS["WGS 84", DATUM["World Geodetic System 1984", ELLIPSOID["WGS 84",6378137,298.257223563]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["Universal Polar Stereographic North", METHOD["Polar Stereographic (variant A)"], PARAMETER["Latitude of natural origin",90], PARAMETER["Longitude of natural origin",0], PARAMETER["Scale factor at natural origin",0.994], PARAMETER["False easting",2000000], PARAMETER["False northing",2000000], UNIT["metre",1]], CS[Cartesian,2], AXIS["(N)",north], AXIS["(E)",east], ID["EPSG",32661]]',
    qgisSteps: getStandardQgisSteps(32661),
    criticalWarnings: ['Las proyecciones cilíndricas (Mercator y UTM) colapsan matemáticamente en el Polo Norte. Nunca las utilice en esta latitud.'],
    alternatives: [],
    unsuitable: getCommonUnsuitableCrss(loc),
  };
}

function buildUPSSouth(loc: LocationAnalysis, _purpose: PurposeId): CRSRecommendation {
  return {
    epsg: 32662,
    name: 'WGS 84 / UPS South (N,E)',
    authority: 'EPSG',
    type: 'Proyectado',
    projectionName: 'Estereográfica Polar Universal (UPS)',
    property: 'Conforme',
    datum: 'World Geodetic System 1984',
    ellipsoid: 'WGS 84',
    units: 'Metro (m)',
    areaOfUse: 'Hemisferio Sur por debajo de los 80°S (Antártida).',
    centralMeridian: 0,
    falseEasting: 2000000,
    falseNorthing: 2000000,
    scaleFactor: 0.994,
    justification: 'Sistema cartográfico estándar internacional para la cartografía científica de la Antártida bajo el Tratado Antártico (SCAR). Evita la singularidad polar de las proyecciones cilíndricas.',
    isOfficialNational: false,
    projString: '+proj=ups +south +datum=WGS84 +units=m +no_defs',
    wkt2: 'PROJCRS["WGS 84 / UPS South (N,E)", BASEGEOGCRS["WGS 84", DATUM["World Geodetic System 1984", ELLIPSOID["WGS 84",6378137,298.257223563]], PRIMEM["Greenwich",0], UNIT["degree",0.0174532925199433]], CONVERSION["Universal Polar Stereographic South", METHOD["Polar Stereographic (variant A)"], PARAMETER["Latitude of natural origin",-90], PARAMETER["Longitude of natural origin",0], PARAMETER["Scale factor at natural origin",0.994], PARAMETER["False easting",2000000], PARAMETER["False northing",2000000], UNIT["metre",1]], CS[Cartesian,2], AXIS["(N)",north], AXIS["(E)",east], ID["EPSG",32662]]',
    qgisSteps: getStandardQgisSteps(32662),
    criticalWarnings: ['La Antártida no debe mapearse en UTM salvo islas subantárticas.'],
    alternatives: [],
    unsuitable: getCommonUnsuitableCrss(loc),
  };
}

// -------------------------------------------------------------------------
// PASOS ESTÁNDAR Y ADVERTENCIAS DE QGIS
// -------------------------------------------------------------------------

function getStandardQgisSteps(epsg: number) {
  return {
    setProjectCrs: [
      `Abra su proyecto en QGIS (versiones 3.28 LTR, 3.34 LTR, 3.38 o superior).`,
      `Vaya al menú principal: "Proyecto > Propiedades..." (o atajo de teclado: Ctrl+Shift+P / Cmd+Shift+P).`,
      `En el panel lateral izquierdo, seleccione la pestaña "SRC" (Sistema de Referencia de Coordenadas).`,
      `En la caja de texto "Filtro", ingrese el código numérico: ${epsg}`,
      `En el recuadro "Sistemas de coordenadas de referencia predefinidos", haga clic sobre el SRC resultante para seleccionarlo.`,
      `Verifique en el recuadro inferior que el área geográfica de validez cubra su zona de trabajo.`,
      `Haga clic en los botones "Aplicar" y "Aceptar". En la esquina inferior derecha de la barra de estado de QGIS verá reflejado: "EPSG:${epsg}".`,
    ],
    reprojectLayer: [
      `Para convertir una capa existente que esté en otro SRC a este sistema óptimo:`,
      `Vaya a: "Vectorial > Herramientas de gestión de datos > Reproyectar capa...".`,
      `Seleccione su capa de entrada.`,
      `En "SRC de destino", seleccione "EPSG:${epsg}".`,
      `En "Reproyectado", guarde como nuevo archivo GeoPackage (.gpkg) o Shapefile (.shp).`,
      `¡IMPORTANTE!: Nunca use "Establecer SRC de la capa" para cambiar de sistema; esa función solo redefine los metadatos erróneos, NO transforma matemáticamente las coordenadas. La herramienta correcta es "Reproyectar capa".`,
    ],
    measurementNotice: `Asegúrese de que en "Proyecto > Propiedades... > General > Medidas", la opción "Elipsoide" coincida con el elipsoide oficial del SRC (o "None / Planimetric" si calcula distancias puramente euclidianas en el plano proyectado).`,
  };
}

function getCommonUnsuitableCrss(_loc: LocationAnalysis): UnsuitableCRS[] {
  return [
    {
      epsg: 3857,
      name: 'WGS 84 / Pseudo-Mercator (Web Mercator)',
      riskTitle: 'Distorsión severa de áreas y distancias métricas',
      technicalReason:
        'La proyección Pseudo-Mercator expande la escala métrica proporcionalmente a sec(latitud). A latitudes medias de 35°-45°, un cálculo de área sobreestima la superficie real entre un 50% y un 100%. Solo debe usarse como mapa base visual, nunca para cuantificación técnica.',
    },
    {
      epsg: 4326,
      name: 'WGS 84 Geográfico (para cálculos planos)',
      riskTitle: 'Unidades en grados angulares, no en metros',
      technicalReason:
        'Las coordenadas geográficas expresan ángulos en la esfera/elipsoide. Si calcula distancias o áreas planas directamente, el software tratará 1 grado de latitud y 1 grado de longitud como distancias idénticas, generando distorsiones elípticas graves.',
    },
  ];
}
