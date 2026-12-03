/**
 * Tipos oficiales para el Asistente de Sistemas de Referencia de Coordenadas (SRC) para QGIS
 * Terminología rigurosa alineada con OGC, ISO 19111 y el registro oficial EPSG (IOGP).
 */

export interface Coordinates {
  lat: number;
  lng: number;
}

export type PropertyType = 'Conforme' | 'Equivalente' | 'Equidistante' | 'Afiláctica / Compromiso';

export type PurposeId =
  | 'area_calculation'
  | 'cadastre_engineering'
  | 'regional_planning'
  | 'linear_infrastructure'
  | 'radial_buffer'
  | 'web_mapping'
  | 'gps_mobile_field';

export type ScaleId = 'local' | 'regional' | 'national' | 'continental_global';

export interface StudyPurposeOption {
  id: PurposeId;
  title: string;
  subtitle: string;
  idealProperty: PropertyType;
  description: string;
  recommendedFamily: string;
  iconName: string;
}

export interface ScaleOption {
  id: ScaleId;
  title: string;
  rangeKm: string;
  description: string;
  utmConstraint: string;
}

export interface LocationAnalysis {
  lat: number;
  lng: number;
  latDMS: string;
  lngDMS: string;
  utmZone: number;
  hemisphere: 'N' | 'S';
  utmCentralMeridian: number;
  deltaMeridian: number;
  estimatedScaleFactor: number;
  utmEasting: number;
  utmNorthing: number;
  utmFormattedX: string;
  utmFormattedY: string;
  utmGridString: string;
  countryCode?: string;
  countryName?: string;
  jurisdictionName?: string;
  isPolar: boolean;
}

export interface AlternativeCRS {
  epsg: number;
  name: string;
  type: 'Proyectado' | 'Geográfico 2D';
  property: PropertyType;
  idealFor: string;
  reason: string;
}

export interface UnsuitableCRS {
  epsg: number;
  name: string;
  riskTitle: string;
  technicalReason: string;
}

export interface CRSRecommendation {
  epsg: number;
  name: string;
  authority: 'EPSG';
  type: 'Proyectado' | 'Geográfico 2D';
  projectionName: string;
  property: PropertyType;
  datum: string;
  ellipsoid: string;
  units: string;
  areaOfUse: string;
  centralMeridian?: number;
  falseEasting?: number;
  falseNorthing?: number;
  scaleFactor?: number;
  justification: string;
  isOfficialNational: boolean;
  officialNormative?: string;
  projString: string;
  wkt2: string;
  qgisSteps: {
    setProjectCrs: string[];
    reprojectLayer: string[];
    measurementNotice: string;
  };
  criticalWarnings: string[];
  alternatives: AlternativeCRS[];
  unsuitable: UnsuitableCRS[];
}
