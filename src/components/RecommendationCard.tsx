import React, { useState } from 'react';
import {
  Check,
  Copy,
  AlertTriangle,
  Layers,
  FileCode,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  XCircle,
  ExternalLink,
  BookOpen,
  Compass,
} from 'lucide-react';
import { CRSRecommendation, LocationAnalysis, PropertyType } from '../types';

interface RecommendationCardProps {
  recommendation: CRSRecommendation;
  locationAnalysis?: LocationAnalysis;
  onSelectAlternative?: (epsg: number) => void;
}

const PROPERTY_BADGE: Record<PropertyType, { text: string; bg: string }> = {
  Conforme: { text: 'Conforme (Preserva Ángulos y Formas)', bg: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  Equivalente: { text: 'Equivalente (Preserva Áreas y Superficies)', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  Equidistante: { text: 'Equidistante (Preserva Distancias desde el Centro)', bg: 'bg-rose-50 text-rose-700 border-rose-200' },
  'Afiláctica / Compromiso': { text: 'Afiláctica (Compromiso Cartográfico)', bg: 'bg-amber-50 text-amber-800 border-amber-200' },
};

export const RecommendationCard: React.FC<RecommendationCardProps> = ({
  recommendation,
  locationAnalysis,
  onSelectAlternative,
}) => {
  const [copiedEpsg, setCopiedEpsg] = useState(false);
  const [copiedProj, setCopiedProj] = useState(false);
  const [copiedWkt, setCopiedWkt] = useState(false);
  const [showTechnicalParams, setShowTechnicalParams] = useState(false);
  const [showWkt, setShowWkt] = useState(false);

  const copyToClipboard = (text: string, type: 'epsg' | 'proj' | 'wkt') => {
    navigator.clipboard.writeText(text);
    if (type === 'epsg') {
      setCopiedEpsg(true);
      setTimeout(() => setCopiedEpsg(false), 2000);
    } else if (type === 'proj') {
      setCopiedProj(true);
      setTimeout(() => setCopiedProj(false), 2000);
    } else if (type === 'wkt') {
      setCopiedWkt(true);
      setTimeout(() => setCopiedWkt(false), 2000);
    }
  };

  const propertyBadge = PROPERTY_BADGE[recommendation.property];

  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full text-xs font-semibold uppercase tracking-wider">
                Recomendación Óptima para QGIS
              </span>
              {recommendation.isOfficialNational && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-400/30 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Estándar Oficial Nacional
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {recommendation.name}
            </h2>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              {recommendation.justification}
            </p>
          </div>

          {/* Prominent EPSG Badge with Quick Copy */}
          <div className="shrink-0 flex flex-col items-start sm:items-end">
            <span className="text-[11px] text-slate-400 uppercase tracking-wider font-mono font-bold mb-1">
              Código EPSG QGIS
            </span>
            <div className="flex items-center gap-2.5 bg-slate-800/90 border border-slate-700 px-4 py-2 rounded-xl shadow-xs">
              <span className="text-2xl sm:text-3xl font-black text-indigo-400 font-mono tracking-tight">
                {recommendation.epsg}
              </span>
              <button
                id="btn-copy-epsg-primary"
                onClick={() => copyToClipboard(recommendation.epsg.toString(), 'epsg')}
                className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                title="Copiar código EPSG al portapapeles"
              >
                {copiedEpsg ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
            {copiedEpsg && (
              <span className="text-xs text-indigo-400 font-mono mt-1 font-medium">
                ¡Copiado para el filtro de QGIS!
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Geodetic Parameters Grid */}
      <div className="p-6 space-y-6">
        {/* Core Metadata Table */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-5 bg-slate-50/70 rounded-xl border border-slate-100">
          <div>
            <span className="block text-[11px] text-slate-400 font-bold uppercase tracking-wider mb-1">
              Tipo de SRC
            </span>
            <span className="text-sm font-bold text-slate-800">{recommendation.type}</span>
          </div>

          <div>
            <span className="block text-[11px] text-slate-400 font-bold uppercase tracking-wider mb-1">
              Proyección Cartográfica
            </span>
            <span className="text-sm font-bold text-slate-800">{recommendation.projectionName}</span>
          </div>

          <div>
            <span className="block text-[11px] text-slate-400 font-bold uppercase tracking-wider mb-1">
              Datum Geodésico
            </span>
            <span className="text-sm font-bold text-slate-800">{recommendation.datum}</span>
          </div>

          <div>
            <span className="block text-[11px] text-slate-400 font-bold uppercase tracking-wider mb-1">
              Elipsoide de Referencia
            </span>
            <span className="text-sm font-bold text-slate-800">{recommendation.ellipsoid}</span>
          </div>
        </div>

        {/* Coordenadas UTM y Geográficas del Punto del Proyecto */}
        {locationAnalysis && (
          <div className="p-4 bg-slate-900 text-slate-100 rounded-xl border border-indigo-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-slate-300 font-sans font-bold text-[11px] uppercase tracking-wider">
                Ubicación del Punto en UTM:
              </span>
              <span className="text-emerald-400 font-bold">
                {locationAnalysis.utmGridString}
              </span>
            </div>
            <div className="text-slate-400 text-[11px] flex items-center gap-3">
              <span>X: {locationAnalysis.utmFormattedX}</span>
              <span className="text-slate-600">•</span>
              <span>Y: {locationAnalysis.utmFormattedY}</span>
            </div>
          </div>
        )}

        {/* Property & Legal Normative */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-50/80 rounded-xl border border-slate-200 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-600 font-medium">Propiedad Matemática:</span>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${propertyBadge.bg}`}>
              {propertyBadge.text}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-600">Unidad de Medida:</span>
            <span className="font-mono text-slate-900 font-bold">{recommendation.units}</span>
            {recommendation.officialNormative && (
              <>
                <span className="text-slate-300">•</span>
                <span className="text-slate-600">{recommendation.officialNormative}</span>
              </>
            )}
          </div>
        </div>

        {/* Critical Warnings / Alertas Geodésicas */}
        {recommendation.criticalWarnings && recommendation.criticalWarnings.length > 0 && (
          <div className="p-4 sm:p-5 bg-amber-50 rounded-xl border border-amber-200/90 space-y-2.5">
            <h3 className="text-xs font-bold text-amber-900 flex items-center gap-2 uppercase tracking-wide">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              Alertas Geodésicas Críticas y Prevención de Errores
            </h3>
            <ul className="space-y-1.5 text-xs text-amber-800">
              {recommendation.criticalWarnings.map((warning, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <span className="font-mono text-amber-600 font-bold shrink-0">•</span>
                  <span>{warning}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Technical Cartographic Parameters (Expandable) */}
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowTechnicalParams(!showTechnicalParams)}
            className="w-full px-4 py-3.5 bg-slate-50/80 hover:bg-slate-100 text-left flex items-center justify-between text-xs font-bold text-slate-800 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <FileCode className="w-4 h-4 text-indigo-600" />
              Parámetros Cartográficos Avanzados (Proj4 y WKT2)
            </span>
            {showTechnicalParams ? (
              <ChevronUp className="w-4 h-4 text-slate-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            )}
          </button>

          {showTechnicalParams && (
            <div className="p-5 space-y-4 bg-white border-t border-slate-200 text-xs font-mono">
              {/* Proj Parameters */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider font-sans">
                    Cadena PROJ (Proj.4 string)
                  </span>
                  <button
                    onClick={() => copyToClipboard(recommendation.projString, 'proj')}
                    className="flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
                  >
                    {copiedProj ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedProj ? 'Copiado' : 'Copiar PROJ'}</span>
                  </button>
                </div>
                <pre className="p-3 bg-slate-900 text-indigo-300 rounded-xl text-xs overflow-x-auto whitespace-pre-wrap leading-relaxed border border-slate-800">
                  {recommendation.projString}
                </pre>
              </div>

              {/* Cartographic Constants */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                {recommendation.centralMeridian !== undefined && (
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block text-[10px] font-sans font-bold uppercase tracking-wider">Meridiano Central:</span>
                    <span className="font-bold text-slate-800">{recommendation.centralMeridian}°</span>
                  </div>
                )}
                {recommendation.falseEasting !== undefined && (
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block text-[10px] font-sans font-bold uppercase tracking-wider">Falso Este (x_0):</span>
                    <span className="font-bold text-slate-800">{recommendation.falseEasting.toLocaleString()} m</span>
                  </div>
                )}
                {recommendation.falseNorthing !== undefined && (
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block text-[10px] font-sans font-bold uppercase tracking-wider">Falso Norte (y_0):</span>
                    <span className="font-bold text-slate-800">{recommendation.falseNorthing.toLocaleString()} m</span>
                  </div>
                )}
                {recommendation.scaleFactor !== undefined && (
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block text-[10px] font-sans font-bold uppercase tracking-wider">Factor de Escala (k_0):</span>
                    <span className="font-bold text-slate-800">{recommendation.scaleFactor}</span>
                  </div>
                )}
              </div>

              {/* WKT2 Toggle */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowWkt(!showWkt)}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-bold underline flex items-center gap-1 mb-2 cursor-pointer font-sans"
                >
                  {showWkt ? 'Ocultar Definición WKT2' : 'Ver Definición WKT2 (Well-Known Text)'}
                </button>
                {showWkt && (
                  <div>
                    <div className="flex justify-end mb-1.5">
                      <button
                        onClick={() => copyToClipboard(recommendation.wkt2, 'wkt')}
                        className="text-xs text-slate-600 hover:text-slate-900 font-semibold flex items-center gap-1.5 cursor-pointer font-sans"
                      >
                        {copiedWkt ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>Copiar WKT2</span>
                      </button>
                    </div>
                    <pre className="p-3 bg-slate-900 text-slate-300 rounded-xl text-xs overflow-x-auto max-h-48 whitespace-pre-wrap leading-relaxed border border-slate-800">
                      {recommendation.wkt2}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Alternative Systems Section */}
        {recommendation.alternatives && recommendation.alternatives.length > 0 && (
          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600" />
              Sistemas de Coordenadas Alternativos Válidos
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {recommendation.alternatives.map((alt) => (
                <div
                  key={alt.epsg}
                  className="p-4 rounded-xl border border-slate-200 hover:border-slate-300 bg-white transition-all space-y-2 flex flex-col justify-between shadow-2xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs sm:text-sm text-slate-900">{alt.name}</span>
                      <span className="font-mono text-xs font-bold px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md border border-slate-200">
                        EPSG:{alt.epsg}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{alt.reason}</p>
                  </div>
                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-indigo-700 font-medium">Uso idóneo: {alt.idealFor}</span>
                    <button
                      onClick={() => copyToClipboard(alt.epsg.toString(), 'epsg')}
                      className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer transition-colors"
                      title="Copiar código EPSG"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Unsuitable Systems (Explicit Warning of What NOT to do) */}
        {recommendation.unsuitable && recommendation.unsuitable.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <h3 className="text-xs font-bold text-rose-900 uppercase tracking-wider flex items-center gap-1.5">
              <XCircle className="w-4 h-4 text-rose-600" />
              Sistemas Desaconsejados para este Estudio (Riesgo Cartográfico)
            </h3>
            <div className="space-y-2">
              {recommendation.unsuitable.map((item) => (
                <div
                  key={item.epsg}
                  className="p-3.5 bg-rose-50/60 rounded-xl border border-rose-200/80 text-xs flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-rose-950 flex items-center gap-2">
                      <span>{item.name}</span>
                      <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-rose-200/80 text-rose-900 font-bold">
                        EPSG:{item.epsg}
                      </span>
                    </div>
                    <p className="text-xs text-rose-800 mt-1 leading-relaxed">
                      <strong>Motivo de rechazo:</strong> {item.technicalReason}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
