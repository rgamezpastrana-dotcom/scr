import React from 'react';
import { X, BookOpen, ShieldCheck, CheckCircle2, GraduationCap } from 'lucide-react';
import { FcbaLogo } from './FcbaLogo';

interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-slate-900 p-5 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                Glosario y Fundamentos Geodésicos Oficiales
              </h3>
              <p className="text-2xs text-slate-400">
                Terminología técnica basada estrictamente en la norma ISO 19111 y el registro EPSG
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-700 leading-relaxed">
          {/* Author & Institutional Endorsement Banner */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-left space-y-0.5">
              <h4 className="font-bold text-slate-900 text-sm">
                Roberto Gámez-Pastrana
              </h4>
              <p className="text-xs font-bold text-indigo-700 uppercase tracking-wide">
                FCBA UNIVERSIDAD VERACRUZANA
              </p>
              <p className="text-[11px] text-slate-500 leading-relaxed mt-1">
                Herramienta académica desarrollada para fortalecer las competencias en Geodesia Cartográfica, Sistemas de Información Geográfica (SIG) y Teledetección con software libre (QGIS).
              </p>
            </div>
          </div>

          <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-900 text-2xs flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>Compromiso de rigor técnico:</strong> Esta aplicación no inventa términos. Todos los nombres, parámetros, códigos EPSG y fórmulas matemáticas corresponden a la geodesia estándar reconocida por la IOGP (International Association of Oil & Gas Producers) y el OGC (Open Geospatial Consortium).
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <h4 className="font-bold text-slate-900 text-sm mb-1">
                1. ¿Qué es un Sistema de Referencia de Coordenadas (SRC / CRS)?
              </h4>
              <p>
                Un SRC (Coordinate Reference System) es un sistema matemático que relaciona coordenadas numéricas con ubicaciones físicas sobre la superficie terrestre. Se compone de un <strong>sistema de coordenadas</strong> (ejes, unidades) y un <strong>datum geodésico</strong>.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 text-sm mb-1">
                2. Datum Geodésico y Marco de Referencia
              </h4>
              <p>
                Define la posición del origen, la orientación y la escala de los ejes de coordenadas respecto a la Tierra física.
              </p>
              <ul className="list-disc ml-5 mt-1 space-y-1 text-slate-600">
                <li><strong>Marcos Modernos Geocéntricos (Globales/Regionales):</strong> ITRF, ETRS89 (Europa), SIRGAS (América Latina), NAD83 (Norteamérica). Tienen su origen en el centro de masas terrestre (geocéntricos).</li>
                <li><strong>Datums Históricos Locales:</strong> ED50 (España/Europa), PSAD56 (Andes), Campo Inchauspe (Argentina), SAD69 (Brasil). Eran topocéntricos. La transición a marcos modernos requiere transformaciones de 7 parámetros (Helmert) o rejillas NTv2 para evitar desplazamientos de 100 a 400 metros.</li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 text-sm mb-1">
                3. Propiedades Matemáticas de las Proyecciones Cartográficas
              </h4>
              <p>
                Es imposible proyectar una superficie elipsoidal tridimensional sobre un plano bidimensional sin deformar al menos una propiedad geométrica (Teorema Egregium de Gauss):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-2">
                <div className="p-3 bg-slate-50 rounded border border-slate-200">
                  <span className="font-bold text-indigo-700 block mb-1">Conforme</span>
                  <p className="text-2xs text-slate-600">
                    Conserva ángulos locales y formas geométricas infinitesimales. La elipse de deformación de Tissot es un círculo. Esencial para topografía, catastro y navegación. (Ej: UTM, Lambert Conforme).
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded border border-slate-200">
                  <span className="font-bold text-emerald-700 block mb-1">Equivalente</span>
                  <p className="text-2xs text-slate-600">
                    Conserva la proporción matemática de áreas relativas. Si un polígono mide 100 ha en el terreno, en la proyección medirá exactamente 100 ha. (Ej: Albers Equal-Area, LAEA).
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded border border-slate-200">
                  <span className="font-bold text-rose-700 block mb-1">Equidistante</span>
                  <p className="text-2xs text-slate-600">
                    Conserva la escala y distancias reales en una dirección determinada o a lo largo de líneas directrices desde un centro (Ej: Azimutal Equidistante).
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 text-sm mb-1">
                4. ¿Por qué NO usar WGS 84 / Pseudo-Mercator (EPSG:3857) para mediciones?
              </h4>
              <p>
                Web Mercator (EPSG:3857) fue creada para visualización rápida de mapas web en navegadores. En ella, el factor de escala crece con la secante de la latitud:
                a 40° de latitud (Madrid), un metro medido en EPSG:3857 tiene una distorsión lineal del <strong>30%</strong>, y un área medida en hectáreas tiene un error de más del <strong>70%</strong>. En latitudes polares, Groenlandia aparenta el tamaño de África cuando en realidad es 14 veces menor.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 text-sm mb-1">
                5. Código EPSG
              </h4>
              <p>
                Identificador numérico universal administrado por el Subcomité de Geodesia de la IOGP (anteriormente <em>European Petroleum Survey Group</em>). Identifica de manera inequívoca la combinación de datum, elipsoide, proyección y parámetros cartográficos en el software SIG como QGIS, ArcGIS y GDAL.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
