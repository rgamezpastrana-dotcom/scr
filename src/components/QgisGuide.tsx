import React, { useState } from 'react';
import {
  HelpCircle,
  CheckCircle2,
  Layers,
  ArrowRight,
  Terminal,
  Settings,
  AlertCircle,
  Copy,
  Check,
} from 'lucide-react';
import { CRSRecommendation } from '../types';

interface QgisGuideProps {
  recommendation: CRSRecommendation;
}

export const QgisGuide: React.FC<QgisGuideProps> = ({ recommendation }) => {
  const [activeTab, setActiveTab] = useState<'project' | 'reproject' | 'raster' | 'calculator'>('project');
  const [copiedCode, setCopiedCode] = useState(false);

  const copyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-100 bg-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              4. Integración Práctica
            </label>
            <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Settings className="w-5 h-5 text-indigo-600" />
              Guía de Implementación Paso a Paso en QGIS (3.x LTR)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Rutas exactas de los menús oficiales de QGIS para aplicar EPSG:{recommendation.epsg}
            </p>
          </div>
          <span className="text-xs font-mono font-semibold px-3 py-1 bg-slate-100 border border-slate-200 text-slate-700 rounded-full self-start sm:self-auto">
            QGIS 3.28 / 3.34 LTR / 3.38+
          </span>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 mt-5 overflow-x-auto pb-1">
          <button
            id="tab-qgis-project"
            onClick={() => setActiveTab('project')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'project'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            1. SRC del Proyecto
          </button>
          <button
            id="tab-qgis-reproject"
            onClick={() => setActiveTab('reproject')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'reproject'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            2. Reproyectar Capa Vectorial
          </button>
          <button
            id="tab-qgis-raster"
            onClick={() => setActiveTab('raster')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'raster'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            3. Reproyectar Ráster (gdalwarp)
          </button>
          <button
            id="tab-qgis-calculator"
            onClick={() => setActiveTab('calculator')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'calculator'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            4. Calculadora de Campos ($area)
          </button>
        </div>
      </div>

      {/* Tab Contents */}
      <div className="p-6 text-xs text-slate-700 leading-relaxed">
        {activeTab === 'project' && (
          <div className="space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">
              Cómo fijar el SRC del Proyecto en QGIS:
            </h3>
            <ol className="space-y-3">
              {recommendation.qgisSteps.setProjectCrs.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <div className="pt-0.5">{step}</div>
                </li>
              ))}
            </ol>

            <div className="mt-4 p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 text-xs flex items-start gap-3 text-slate-700">
              <AlertCircle className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <span>
                <strong>Atajo rápido:</strong> Puede hacer clic directo sobre el icono del globo terráqueo con el código EPSG actual en la esquina inferior derecha de la barra de estado de QGIS para abrir directamente el diálogo de selección de SRC.
              </span>
            </div>
          </div>
        )}

        {activeTab === 'reproject' && (
          <div className="space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">
              Cómo reproyectar físicamente capas vectoriales (.shp, .gpkg):
            </h3>
            <ol className="space-y-3">
              {recommendation.qgisSteps.reprojectLayer.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <div className="pt-0.5">{step}</div>
                </li>
              ))}
            </ol>

            <div className="p-4 bg-rose-50/70 rounded-xl border border-rose-200 text-xs text-rose-900 space-y-1.5">
              <div className="font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                Diferencia Crítica en QGIS: "Reproyectar capa" vs. "Asignar / Establecer proyección"
              </div>
              <p className="leading-relaxed">
                <strong>Establecer SRC de la capa (Definir proyección):</strong> NO transforma las coordenadas numéricas; solo edita la etiqueta de metadatos (.prj). Usarla para transformar provocará que sus geometrías aparezcan en el océano o a miles de kilómetros.
              </p>
              <p className="leading-relaxed">
                <strong>Reproyectar capa:</strong> Recalcula matemáticamente los vértices $(X, Y)$ de la capa al nuevo elipsoide y proyección. Esta es la herramienta correcta.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'raster' && (
          <div className="space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">
              Cómo reproyectar un archivo Ráster (MDE, GeoTIFF, Ortofoto) con GDAL:
            </h3>
            <ol className="space-y-3">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <div className="pt-0.5">
                  En el menú superior de QGIS, vaya a: <strong>Ráster &gt; Proyecciones &gt; Combar (reproyectar)...</strong>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <div className="pt-0.5">
                  En <strong>Capa de entrada</strong>, seleccione el ráster a transformar.
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <div className="pt-0.5">
                  En <strong>SRC de destino</strong>, seleccione <strong>EPSG:{recommendation.epsg}</strong>.
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  4
                </span>
                <div className="pt-0.5">
                  En <strong>Método de remuestreo</strong>:
                  <ul className="list-disc ml-5 mt-1 text-xs space-y-1 text-slate-600">
                    <li>Para Modelos Digitales de Elevación (DEM): seleccione <em>Bilineal</em> o <em>Cúbico</em> para conservar suavidad topográfica.</li>
                    <li>Para clasificación de uso de suelo o coberturas categóricas: seleccione <em>Vecino más próximo (Nearest Neighbour)</em> para no inventar clases intermedias.</li>
                  </ul>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  5
                </span>
                <div className="pt-0.5">
                  En <strong>Combar</strong>, guarde como nuevo archivo GeoTIFF (.tif) y haga clic en <strong>Ejecutar</strong>.
                </div>
              </li>
            </ol>
          </div>
        )}

        {activeTab === 'calculator' && (
          <div className="space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">
              Cálculo de Áreas y Longitudes sin distorsión en la Calculadora de Campos:
            </h3>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 space-y-2.5">
              <p>
                En QGIS existen dos funciones para calcular áreas en polígonos:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-2xs">
                  <span className="font-bold text-indigo-600 font-mono text-sm">$area</span>
                  <p className="mt-1 text-slate-600 text-xs leading-relaxed">
                    Calcula el área geodésica considerando la curvatura del elipsoide configurado en el proyecto. Es la más precisa.
                  </p>
                </div>
                <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-2xs">
                  <span className="font-bold text-slate-700 font-mono text-sm">area($geometry)</span>
                  <p className="mt-1 text-slate-600 text-xs leading-relaxed">
                    Calcula el área planimétrica puramente cartesiana euclidiana basada en las coordenadas planas del SRC de la capa.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-800">
                Fórmula recomendada en la Calculadora de Campos para hectáreas (ha):
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-900 text-indigo-300 font-mono text-xs rounded-xl border border-slate-800">
                <code>$area / 10000</code>
                <button
                  onClick={() => copyCode('$area / 10000')}
                  className="p-1.5 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg cursor-pointer transition-colors"
                  title="Copiar expresión de QGIS"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                {recommendation.qgisSteps.measurementNotice}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
