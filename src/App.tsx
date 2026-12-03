import React, { useState, useMemo } from 'react';
import { Navbar } from './components/Navbar';
import { MapSelector } from './components/MapSelector';
import { PurposeSelector } from './components/PurposeSelector';
import { RecommendationCard } from './components/RecommendationCard';
import { QgisGuide } from './components/QgisGuide';
import { AIConsultantModal } from './components/AIConsultantModal';
import { TechnicalReportModal } from './components/TechnicalReportModal';
import { InfoModal } from './components/InfoModal';
import { FcbaLogo } from './components/FcbaLogo';
import { analyzeLocation, determineBestCRS } from './geodesy/engine';
import { Coordinates, PurposeId, ScaleId } from './types';
import { ShieldCheck, Compass, CheckCircle2 } from 'lucide-react';

export default function App() {
  // Default coordinates: Orizaba, Veracruz, México (18.849722, -97.103611 - Huso UTM Zona 14N)
  const [coordinates, setCoordinates] = useState<Coordinates>({
    lat: 18.849722,
    lng: -97.103611,
  });

  // Default purpose of study
  const [selectedPurpose, setSelectedPurpose] = useState<PurposeId>('cadastre_engineering');

  // Default territorial scale
  const [selectedScale, setSelectedScale] = useState<ScaleId>('local');

  // Modal visibility states
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isAIConsultantOpen, setIsAIConsultantOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);

  // Deterministic Mathematical Analysis of the Location
  const locationAnalysis = useMemo(() => {
    return analyzeLocation(coordinates);
  }, [coordinates]);

  // Deterministic Geodetic CRS Determination
  const recommendation = useMemo(() => {
    return determineBestCRS(coordinates, selectedPurpose, selectedScale);
  }, [coordinates, selectedPurpose, selectedScale]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col font-sans antialiased selection:bg-indigo-600 selection:text-white">
      {/* Top Navigation Bar */}
      <Navbar
        onOpenReport={() => setIsReportOpen(true)}
        onOpenAIConsultant={() => setIsAIConsultantOpen(true)}
        onOpenInfo={() => setIsInfoOpen(true)}
      />

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Intro Context Banner with Institutional Affiliation */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 flex-1">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 shadow-2xs">
                <Compass className="w-4 h-4" />
              </span>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                Asistente Técnico de Sistemas de Coordenadas de Referencia (SRC / CRS) para QGIS
              </h2>
            </div>
            <p className="text-xs text-slate-500 max-w-3xl leading-relaxed">
              Seleccione la ubicación de su proyecto en el mapa y defina el objetivo técnico del estudio. El motor geodésico determinará el código <strong className="text-slate-700">EPSG oficial óptimo</strong> según las normas cartográficas de cada país (IGN, IGAC, INEGI, IGM), minimizando distorsiones lineales de escala y preservando la propiedad geométrica requerida.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium border border-slate-200/60">
                ISO 19111:2019
              </div>
              <div className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium border border-slate-200/60">
                IOGP EPSG
              </div>
              <div className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-semibold border border-indigo-200">
                QGIS 3.x LTR
              </div>
            </div>
          </div>

          {/* Author & Institutional Affiliation Badge */}
          <div className="shrink-0 border-t lg:border-t-0 lg:border-l border-slate-100 pt-3 lg:pt-0 lg:pl-5">
            <FcbaLogo variant="badge" />
          </div>
        </div>

        {/* 1. Map Location Selector */}
        <section aria-labelledby="section-map">
          <MapSelector
            locationAnalysis={locationAnalysis}
            onCoordinatesChange={setCoordinates}
          />
        </section>

        {/* 2. Study Purpose & Scale Selector */}
        <section aria-labelledby="section-purpose">
          <PurposeSelector
            selectedPurpose={selectedPurpose}
            selectedScale={selectedScale}
            onSelectPurpose={setSelectedPurpose}
            onSelectScale={setSelectedScale}
          />
        </section>

        {/* 3. Optimal CRS Recommendation Card */}
        <section aria-labelledby="section-recommendation">
          <RecommendationCard
            recommendation={recommendation}
            locationAnalysis={locationAnalysis}
          />
        </section>

        {/* 4. Practical Implementation Guide in QGIS */}
        <section aria-labelledby="section-qgis-guide">
          <QgisGuide
            recommendation={recommendation}
          />
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 text-xs py-5 px-4 sm:px-6 lg:px-8 border-t border-slate-800 shrink-0 mt-10">
        <div className="max-w-7xl w-full mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Author & Institutional Endorsement */}
          <div className="text-center md:text-left space-y-0.5">
            <p className="text-slate-200 font-bold text-xs tracking-tight">
              Roberto Gámez-Pastrana
            </p>
            <p className="text-indigo-400 font-bold text-[10px] uppercase tracking-wide">
              FCBA UNIVERSIDAD VERACRUZANA
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-slate-400 text-xs">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="text-slate-300">
                Repositorio EPSG: v10.098 • ISO 19111
              </span>
            </div>
            <span className="hidden sm:inline text-slate-700">|</span>
            <span className="text-indigo-400 font-semibold">Ready for QGIS 3.34+ LTR</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <AIConsultantModal
        isOpen={isAIConsultantOpen}
        onClose={() => setIsAIConsultantOpen(false)}
        locationAnalysis={locationAnalysis}
        recommendation={recommendation}
        selectedPurpose={selectedPurpose}
        selectedScale={selectedScale}
      />

      <TechnicalReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        locationAnalysis={locationAnalysis}
        recommendation={recommendation}
        selectedPurpose={selectedPurpose}
        selectedScale={selectedScale}
      />

      <InfoModal
        isOpen={isInfoOpen}
        onClose={() => setIsInfoOpen(false)}
      />
    </div>
  );
}
