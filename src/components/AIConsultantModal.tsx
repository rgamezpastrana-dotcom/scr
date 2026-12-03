import React, { useState } from 'react';
import {
  Sparkles,
  X,
  Send,
  Loader2,
  BookOpen,
  HelpCircle,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { CRSRecommendation, LocationAnalysis, PurposeId, ScaleId } from '../types';

interface AIConsultantModalProps {
  isOpen: boolean;
  onClose: () => void;
  locationAnalysis: LocationAnalysis;
  recommendation: CRSRecommendation;
  selectedPurpose: PurposeId;
  selectedScale: ScaleId;
}

export const AIConsultantModal: React.FC<AIConsultantModalProps> = ({
  isOpen,
  onClose,
  locationAnalysis,
  recommendation,
  selectedPurpose,
  selectedScale,
}) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [consultationHistory, setConsultationHistory] = useState<
    Array<{ q: string; a: string; timestamp: Date; isFallback?: boolean; modelUsed?: string }>
  >([]);

  if (!isOpen) return null;

  const quickPrompts = [
    `¿Qué factor de escala k y distorsión lineal tiene mi ubicación (${locationAnalysis.lat.toFixed(2)}°, ${locationAnalysis.lng.toFixed(2)}°)?`,
    `¿Por qué está desaconsejado medir superficies en QGIS con Web Mercator (EPSG:3857)?`,
    `¿Cómo aplico la rejilla de transformación NTv2 en QGIS para evitar desfases métricos de datum histórico?`,
    `¿Qué sucede si mi proyecto de ingeniería cruza hacia el huso UTM contiguo?`,
  ];

  const handleAsk = async (questionToAsk?: string) => {
    const q = (questionToAsk || query).trim();
    if (!q) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/geodesy-consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: locationAnalysis,
          purpose: selectedPurpose,
          scale: selectedScale,
          recommendation: recommendation,
          userQuery: q,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Error del servidor (${response.status})`);
      }

      const data = await response.json();
      setConsultationHistory((prev) => [
        ...prev,
        {
          q,
          a: data.consultation || data.answer,
          timestamp: new Date(),
          isFallback: !!data.isDeterministicFallback,
          modelUsed: data.modelUsed,
        },
      ]);
      setQuery('');
    } catch (err: any) {
      setError(err.message || 'Error al consultar al asesor geodésico.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-slate-900 p-5 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-400 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white tracking-tight">
                Asesor Geodésico & Experto QGIS
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Basado en IOGP / EPSG, estándares ISO 19111 y cartografía matemática
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Current Geodetic Context Capsule */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-700">Punto de Consulta:</span>
              <span className="font-mono text-indigo-700 font-semibold">
                {locationAnalysis.lat.toFixed(4)}°, {locationAnalysis.lng.toFixed(4)}° (Huso {locationAnalysis.utmZone}{locationAnalysis.hemisphere})
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-500 font-medium">SRC Actual:</span>
              <span className="font-mono font-bold text-xs px-2 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-md">
                EPSG:{recommendation.epsg}
              </span>
            </div>
          </div>

          {/* Quick Questions */}
          <div>
            <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400 block mb-2.5">
              Preguntas Geodésicas Frecuentes
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {quickPrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleAsk(p)}
                  disabled={loading}
                  className="text-left p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-xs text-slate-700 transition-all disabled:opacity-50 cursor-pointer shadow-2xs leading-relaxed"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* History */}
          {consultationHistory.length > 0 && (
            <div className="space-y-4 pt-2">
              {consultationHistory.map((item, idx) => (
                <div key={idx} className="space-y-2.5 border-t border-slate-100 pt-3.5">
                  <div className="flex items-start gap-2.5 text-xs font-bold text-slate-900 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <HelpCircle className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <span>{item.q}</span>
                  </div>
                  <div className="p-4 bg-indigo-50/40 rounded-xl border border-indigo-100 text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                    <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-indigo-100/60">
                      <span className="flex items-center gap-1 text-[11px] font-semibold text-indigo-700">
                        <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                        {item.isFallback ? 'Motor Geodésico Determinista Oficial' : 'Asesor Geodésico con IA'}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {item.modelUsed ? item.modelUsed.replace('gemini-', '') : 'ISO 19111'}
                      </span>
                    </div>
                    {item.a}
                  </div>
                </div>
              ))}
            </div>
          )}

          {error && (
            <div className="p-3.5 bg-red-50 text-red-800 rounded-xl border border-red-200 text-xs flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Input Footer */}
        <div className="p-4 bg-slate-50/80 border-t border-slate-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk();
            }}
            className="flex gap-2.5"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Escriba su consulta técnica sobre geodesia, proyecciones o QGIS..."
              disabled={loading}
              className="flex-1 px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden bg-white shadow-2xs"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer shadow-xs"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>Consultar</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
