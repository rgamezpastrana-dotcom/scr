import React from 'react';

interface AuthorAffiliationProps {
  variant?: 'full' | 'horizontal' | 'icon' | 'badge';
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showSubtitle?: boolean;
}

export const FcbaLogo: React.FC<AuthorAffiliationProps> = ({
  variant = 'horizontal',
  className = '',
}) => {
  // Variant: Centered Full block
  if (variant === 'full') {
    return (
      <div className={`flex flex-col items-center text-center ${className}`}>
        <span className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
          Roberto Gámez-Pastrana
        </span>
        <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider mt-0.5">
          FCBA UNIVERSIDAD VERACRUZANA
        </span>
      </div>
    );
  }

  // Variant: Badge / Card representation
  if (variant === 'badge') {
    return (
      <div
        className={`inline-flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 px-3.5 py-2 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-200/90 transition-colors ${className}`}
      >
        <span className="text-xs font-bold text-slate-900 tracking-tight">
          Roberto Gámez-Pastrana
        </span>
        <span className="hidden sm:inline text-slate-300">•</span>
        <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wide">
          FCBA UNIVERSIDAD VERACRUZANA
        </span>
      </div>
    );
  }

  // Variant: Compact inline
  if (variant === 'icon') {
    return (
      <span className={`inline-flex items-center text-[11px] font-bold text-indigo-700 uppercase tracking-wide ${className}`}>
        FCBA UNIVERSIDAD VERACRUZANA
      </span>
    );
  }

  // Default: Horizontal stacked lockup (ideal for Navbar & Headers)
  return (
    <div className={`flex flex-col text-left leading-tight ${className}`}>
      <span className="text-xs font-bold text-slate-900 tracking-tight">
        Roberto Gámez-Pastrana
      </span>
      <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wide mt-0.5">
        FCBA UNIVERSIDAD VERACRUZANA
      </span>
    </div>
  );
};

export const AuthorAffiliation = FcbaLogo;
