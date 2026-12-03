import React, { useState } from 'react';
import { X, Copy, Check, Printer, FileText, Download } from 'lucide-react';
import { CRSRecommendation, LocationAnalysis, PurposeId, ScaleId } from '../types';
import { FcbaLogo } from './FcbaLogo';

interface TechnicalReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  locationAnalysis: LocationAnalysis;
  recommendation: CRSRecommendation;
  selectedPurpose: PurposeId;
  selectedScale: ScaleId;
}

export const TechnicalReportModal: React.FC<TechnicalReportModalProps> = ({
  isOpen,
  onClose,
  locationAnalysis,
  recommendation,
  selectedPurpose,
  selectedScale,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const dateStr = new Date().toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const reportText = `Roberto Gámez-Pastrana
FCBA UNIVERSIDAD VERACRUZANA
MEMORIA TÉCNICA DE GEODESIA Y JUSTIFICACIÓN DE SRC PARA QGIS
============================================================
Fecha de Emisión: ${dateStr}
Norma de Referencia: ISO 19111:2019 / OGC Abstract Specification Topic 2
Responsable: Roberto Gámez-Pastrana • FCBA UNIVERSIDAD VERACRUZANA

1. LOCALIZACIÓN GEOGRÁFICA DEL PROYECTO
------------------------------------------------------------
- Latitud (grados decimales): ${locationAnalysis.lat.toFixed(6)}°
- Longitud (grados decimales): ${locationAnalysis.lng.toFixed(6)}°
- Coordenadas DMS: ${locationAnalysis.latDMS} / ${locationAnalysis.lngDMS}
- Huso Cartográfico UTM: Zona ${locationAnalysis.utmZone} (${locationAnalysis.hemisphere === 'N' ? 'Hemisferio Norte' : 'Hemisferio Sur'})
- Meridiano Central UTM (λ0): ${locationAnalysis.utmCentralMeridian}°
- Desviación al Meridiano Central (Δλ): ${locationAnalysis.deltaMeridian.toFixed(2)}°
- Factor de Escala Local Estimado (k): ${locationAnalysis.estimatedScaleFactor.toFixed(5)}
- Jurisdicción Nacional / Regional: ${locationAnalysis.countryName || 'Internacional'}

2. PARÁMETROS DEL ESTUDIO SIG
------------------------------------------------------------
- Propósito Principal: ${selectedPurpose}
- Propiedad Cartográfica Exigida: ${recommendation.property}
- Alcance Territorial: ${selectedScale}

3. SISTEMA DE REFERENCIA DE COORDENADAS SELECCIONADO
------------------------------------------------------------
- Identificador EPSG: EPSG:${recommendation.epsg}
- Denominación Oficial: ${recommendation.name}
- Autoridad de Registro: OGC / IOGP EPSG Geodetic Parameter Registry
- Tipo de SRC: ${recommendation.type}
- Proyección Cartográfica: ${recommendation.projectionName}
- Propiedad de la Proyección: ${recommendation.property}
- Datum Geodésico: ${recommendation.datum}
- Elipsoide de Referencia: ${recommendation.ellipsoid}
- Unidades de Medida: ${recommendation.units}
- Área de Aplicación: ${recommendation.areaOfUse}
${recommendation.officialNormative ? `- Marco Normativo Oficial: ${recommendation.officialNormative}` : ''}

4. PARÁMETROS MATEMÁTICOS DE PROYECCIÓN
------------------------------------------------------------
${recommendation.centralMeridian !== undefined ? `- Longitud de Origen (Meridiano Central): ${recommendation.centralMeridian}°\n` : ''}${recommendation.falseEasting !== undefined ? `- Falso Este (x_0): ${recommendation.falseEasting.toLocaleString()} metros\n` : ''}${recommendation.falseNorthing !== undefined ? `- Falso Norte (y_0): ${recommendation.falseNorthing.toLocaleString()} metros\n` : ''}${recommendation.scaleFactor !== undefined ? `- Factor de Escala en el Origen (k_0): ${recommendation.scaleFactor}\n` : ''}
Cadena PROJ:
${recommendation.projString}

5. JUSTIFICACIÓN TÉCNICA
------------------------------------------------------------
${recommendation.justification}

6. ADVERTENCIAS GEODÉSICAS Y CONDICIONES DE APLICACIÓN
------------------------------------------------------------
${recommendation.criticalWarnings.map((w, idx) => `[${idx + 1}] ${w}`).join('\n')}

7. PROCEDIMIENTO DE IMPLEMENTACIÓN EN QGIS (3.x)
------------------------------------------------------------
A. Configuración del Proyecto:
${recommendation.qgisSteps.setProjectCrs.map((s, idx) => `   ${idx + 1}. ${s}`).join('\n')}

B. Reproyección de Capas Vectoriales:
${recommendation.qgisSteps.reprojectLayer.map((s, idx) => `   ${idx + 1}. ${s}`).join('\n')}

C. Medición de Áreas:
   ${recommendation.qgisSteps.measurementNotice}
`;

  const handleCopy = () => {
    navigator.clipboard.writeText(reportText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Top Header */}
        <div className="bg-slate-900 p-4 sm:p-5 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                Memoria Técnica de Geodesia y Selección de SRC
              </h3>
              <p className="text-2xs text-slate-400">
                Documento justificativo para la memoria del proyecto SIG
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copiado' : 'Copiar Texto'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Author & Institutional Letterhead Banner inside Document */}
        <div className="bg-white px-6 pt-5 pb-4 border-b border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h4 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
              Roberto Gámez-Pastrana
            </h4>
            <p className="text-xs font-bold text-indigo-700 uppercase tracking-wide mt-0.5">
              FCBA UNIVERSIDAD VERACRUZANA
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Memoria Técnica Justificativa de Geodesia y Selección de SRC para QGIS
            </p>
          </div>
          <div className="text-right text-[11px] text-slate-500 hidden sm:block shrink-0">
            <div>Fecha: <strong className="text-slate-700">{dateStr}</strong></div>
            <div>Ref: <span className="font-mono text-indigo-600 font-semibold">EPSG:{recommendation.epsg}</span></div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto bg-slate-50 font-mono text-xs text-slate-800 leading-relaxed whitespace-pre-wrap select-text">
          {reportText}
        </div>
      </div>
    </div>
  );
};
