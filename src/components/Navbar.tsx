import React from 'react';
import { Compass, Sparkles, FileText, Info } from 'lucide-react';
import { FcbaLogo } from './FcbaLogo';

interface NavbarProps {
  onOpenReport: () => void;
  onOpenAIConsultant: () => void;
  onOpenInfo: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenReport,
  onOpenAIConsultant,
  onOpenInfo,
}) => {
  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 sticky top-0 z-40 flex items-center justify-between shadow-xs shrink-0">
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between gap-3">
        {/* Left: App Brand & Institutional Logo */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-xs shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight truncate">
                Selector de SRC para QGIS
              </h1>
              <span className="hidden sm:inline-block text-slate-400 font-normal text-xs">
                v2.4
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden md:block truncate">
              Determinación técnica del Sistema de Referencia de Coordenadas (EPSG)
            </p>
          </div>

          {/* Author & University Affiliation Lockup */}
          <div className="hidden lg:flex items-center gap-3 pl-4 ml-1 border-l border-slate-200 shrink-0">
            <FcbaLogo variant="horizontal" />
          </div>
        </div>

        {/* Right: Actions and Status */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Status pill */}
          <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-full text-xs font-medium text-slate-600">
            <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
            <span>EPSG Database Online</span>
          </div>

          <button
            id="btn-open-ai-consultant"
            onClick={onOpenAIConsultant}
            className="flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors"
            title="Consultar al Asistente Geodésico con IA"
          >
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span className="hidden md:inline">Asesor Geodésico</span>
            <span className="md:hidden">Asesor</span>
          </button>

          <button
            id="btn-export-report"
            onClick={onOpenReport}
            className="flex items-center gap-1.5 bg-slate-900 text-white px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold hover:bg-slate-800 transition-colors shadow-xs"
            title="Exportar informe técnico para la memoria del proyecto"
          >
            <FileText className="w-4 h-4 text-emerald-400" />
            <span>Memoria Técnica</span>
          </button>

          <button
            id="btn-show-info"
            onClick={onOpenInfo}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors border border-transparent hover:border-slate-200"
            title="Normativa y Fundamentos Geodésicos"
          >
            <Info className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};

