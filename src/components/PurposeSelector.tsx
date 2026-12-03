import React from 'react';
import {
  Compass,
  Ruler,
  Layers,
  GitCommit,
  Target,
  Globe,
  Navigation,
  CheckCircle,
  HelpCircle,
} from 'lucide-react';
import { PurposeId, ScaleId, PropertyType } from '../types';
import { STUDY_PURPOSES, SCALE_OPTIONS } from '../geodesy/studyPurposes';

interface PurposeSelectorProps {
  selectedPurpose: PurposeId;
  selectedScale: ScaleId;
  onSelectPurpose: (purpose: PurposeId) => void;
  onSelectScale: (scale: ScaleId) => void;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  Compass: <Compass className="w-5 h-5 text-indigo-500" />,
  Ruler: <Ruler className="w-5 h-5 text-emerald-500" />,
  Layers: <Layers className="w-5 h-5 text-blue-500" />,
  GitCommit: <GitCommit className="w-5 h-5 text-amber-500" />,
  Target: <Target className="w-5 h-5 text-rose-500" />,
  Globe: <Globe className="w-5 h-5 text-teal-500" />,
  Navigation: <Navigation className="w-5 h-5 text-purple-500" />,
};

const PROPERTY_COLOR_MAP: Record<PropertyType, string> = {
  Conforme: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  Equivalente: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Equidistante: 'bg-rose-100 text-rose-800 border-rose-200',
  'Afiláctica / Compromiso': 'bg-amber-100 text-amber-800 border-amber-200',
};

export const PurposeSelector: React.FC<PurposeSelectorProps> = ({
  selectedPurpose,
  selectedScale,
  onSelectPurpose,
  onSelectScale,
}) => {
  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-5 sm:p-6 space-y-6">
      {/* Purpose of Study Selection */}
      <div>
        <div className="mb-3.5">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
            2. Propósito del Estudio Cartográfico / SIG
          </label>
          <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Compass className="w-5 h-5 text-indigo-600" />
            Disciplina y Propiedad Geométrica Requerida
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Seleccione la disciplina principal de su proyecto. Cada propósito exige una propiedad matemática rigurosa de la proyección (Conforme, Equivalente, etc.).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {STUDY_PURPOSES.map((purpose) => {
            const isSelected = selectedPurpose === purpose.id;
            return (
              <button
                key={purpose.id}
                id={`btn-purpose-${purpose.id}`}
                type="button"
                onClick={() => onSelectPurpose(purpose.id)}
                className={`text-left p-4 rounded-xl border transition-all duration-150 relative flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-500 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                          : 'bg-slate-100 text-slate-600 border-slate-200/80'
                      }`}>
                        {ICON_MAP[purpose.iconName] || <Compass className="w-4 h-4" />}
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                        {purpose.title}
                      </span>
                    </div>
                    {isSelected && (
                      <CheckCircle className="w-4 h-4 text-indigo-600 shrink-0" />
                    )}
                  </div>

                  <p className="text-xs text-slate-500 mb-2 leading-relaxed">
                    {purpose.subtitle}
                  </p>
                </div>

                <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider ${
                      PROPERTY_COLOR_MAP[purpose.idealProperty]
                    }`}
                  >
                    {purpose.idealProperty}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono truncate max-w-[140px]">
                    {purpose.recommendedFamily}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Spatial Scale / Territorial Scope */}
      <div className="pt-4 border-t border-slate-100">
        <div className="mb-3">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
            3. Extensión Territorial / Escala de Trabajo
          </label>
          <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            Alcance del Proyecto
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            La extensión determina si basta con una proyección por huso local (UTM de 6°) o si se requiere un origen nacional continuo.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {SCALE_OPTIONS.map((scale) => {
            const isSelected = selectedScale === scale.id;
            return (
              <button
                key={scale.id}
                id={`btn-scale-${scale.id}`}
                type="button"
                onClick={() => onSelectScale(scale.id)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-500 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-slate-900">
                    {scale.title}
                  </span>
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md border border-slate-200/60">
                    {scale.rangeKm}
                  </span>
                </div>
                <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                  {scale.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
