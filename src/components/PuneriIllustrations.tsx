import React from 'react';

interface SvgProps {
  className?: string;
}

/**
 * Respectful, architectural line-art arch inspired by classic Puneri mandir facades.
 */
export const DagdushethArchSvg: React.FC<SvgProps> = ({ className = 'w-28 h-28' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    {/* Top Kalash & Spire Outline */}
    <path
      d="M60 10V17M56 17C56 14.5 64 14.5 64 17C64 19.5 56 19.5 56 17Z"
      stroke="#F2A900"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
    <path
      d="M42 32L60 19L78 32"
      stroke="#C1272D"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Outer Heritage Frame */}
    <path
      d="M22 108V42C22 36.5 26.5 32 32 32H88C93.5 32 98 36.5 98 42V108"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Pillars */}
    <path
      d="M32 32V108M88 32V108"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      opacity="0.7"
    />
    {/* Scalloped Cusped Arch */}
    <path
      d="M34 108V62C34 55 39 51 44 49C47 43 53 40 60 39C67 40 73 43 76 49C81 51 86 55 86 62V108"
      stroke="#C1272D"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Inner Halo / Sanctum Glow Line */}
    <circle cx="60" cy="67" r="9" stroke="#F2A900" strokeWidth="1.5" strokeDasharray="2.5 2.5" />
    {/* Tilak Mark */}
    <path d="M60 62V72" stroke="#C1272D" strokeWidth="1.8" strokeLinecap="round" />
    {/* Base Plinth */}
    <path
      d="M14 108H106M18 103H102"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Clean inline SVG line art of a pleated Modak.
 */
export const ModakSvg: React.FC<SvgProps> = ({ className = 'w-12 h-12' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    {/* Outer Modak Silhouette */}
    <path
      d="M32 10C30.5 16 14 25 14 39C14 46.5 21.5 50 32 50C42.5 50 50 46.5 50 39C50 25 33.5 16 32 10Z"
      stroke="#C1272D"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Traditional Pleats */}
    <path
      d="M32 12C29 22 22 30 22 49M32 12C35 22 42 30 42 49M32 12V49"
      stroke="#F2A900"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {/* Plate Line */}
    <path
      d="M12 53C20 55 44 55 52 53"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Pune Metro train on an elevated track.
 */
export const PuneMetroSvg: React.FC<SvgProps> = ({ className = 'w-44 h-20' }) => (
  <svg
    viewBox="0 0 180 72"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    {/* Elevated Viaduct Track & Pillars */}
    <path
      d="M8 54H172M12 58H168"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M34 58V68M90 58V68M146 58V68"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      opacity="0.65"
    />
    {/* Overhead Pantograph Line */}
    <path d="M56 18L64 11H76M70 11H120" stroke="#F2A900" strokeWidth="1.3" strokeLinecap="round" />
    {/* Metro Train Body */}
    <path
      d="M24 50H148C154 50 158 46 156 40L150 25C148.5 21.5 145 19 141 19H28C24.5 19 22 21.5 22 25V47C22 48.7 23 50 24 50Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Coach Stripe (Kumkum & Haldi) */}
    <path d="M22 41H155" stroke="#C1272D" strokeWidth="1.8" />
    <path d="M22 44.5H156" stroke="#F2A900" strokeWidth="1.4" />
    {/* Windows */}
    <rect x="30" y="25" width="16" height="10" rx="2" stroke="currentColor" strokeWidth="1.4" />
    <rect x="52" y="25" width="16" height="10" rx="2" stroke="currentColor" strokeWidth="1.4" />
    <rect x="74" y="25" width="16" height="10" rx="2" stroke="currentColor" strokeWidth="1.4" />
    <rect x="96" y="25" width="16" height="10" rx="2" stroke="currentColor" strokeWidth="1.4" />
    <rect x="118" y="25" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.4" />
    {/* Aerodynamic Windshield */}
    <path
      d="M138 25H146L151 35H138V25Z"
      stroke="#C1272D"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Bogies / Wheels */}
    <circle cx="42" cy="51.5" r="2.2" stroke="currentColor" strokeWidth="1.4" />
    <circle cx="56" cy="51.5" r="2.2" stroke="currentColor" strokeWidth="1.4" />
    <circle cx="122" cy="51.5" r="2.2" stroke="currentColor" strokeWidth="1.4" />
    <circle cx="136" cy="51.5" r="2.2" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);

/**
 * Small cutting chai glass / cup with gentle steam.
 */
export const ChaiCupSvg: React.FC<SvgProps> = ({ className = 'w-12 h-12' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    {/* Steam Wisps */}
    <path
      d="M25 19C23 15 27 12 25 8M33 18C31 14 35 11 33 7M40 20C38 16 42 13 40 9"
      stroke="#F2A900"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {/* Cup Rim & Body */}
    <path
      d="M17 24H45L41.5 47C41 49.5 39 51 36.5 51H25.5C23 51 21 49.5 20.5 47L17 24Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Tea Level Line */}
    <path d="M19 32H43" stroke="#C1272D" strokeWidth="1.5" strokeLinecap="round" />
    {/* Cup Handle */}
    <path
      d="M44.5 28H48C50.5 28 52 30 52 33C52 36 50.5 38 48 38H43"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
    {/* Saucer */}
    <path
      d="M13 54H49"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Puneri Patya (classic Pune shop signboard) heading frame.
 */
export const PuneriPatyaHeading: React.FC<{
  kicker?: string;
  title: string;
  subtitle?: string;
  align?: 'left' | 'center';
  className?: string;
}> = ({ kicker, title, subtitle, align = 'left', className = '' }) => {
  const alignClasses = align === 'center' ? 'text-center items-center' : 'text-left items-start';
  return (
    <div
      className={`relative rounded-xl border border-[#C1272D]/35 dark:border-amber-500/35 bg-[#FFF8E7] dark:bg-slate-900 p-5 sm:p-6 shadow-xs ${className}`}
    >
      {/* Inner Zari Signboard Frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-1.5 rounded-lg border border-[#F2A900]/55 dark:border-amber-500/25"
      />
      {/* Corner Screws / Brass Studs */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-3 left-3 w-1.5 h-1.5 rounded-full bg-[#C1272D]/70 dark:bg-amber-400/70"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-3 right-3 w-1.5 h-1.5 rounded-full bg-[#C1272D]/70 dark:bg-amber-400/70"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 left-3 w-1.5 h-1.5 rounded-full bg-[#C1272D]/70 dark:bg-amber-400/70"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 right-3 w-1.5 h-1.5 rounded-full bg-[#C1272D]/70 dark:bg-amber-400/70"
      />

      <div className={`relative z-10 flex flex-col gap-1.5 px-2 ${alignClasses}`}>
        {kicker && (
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C1272D] dark:text-amber-400">
            {kicker}
          </p>
        )}
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold tracking-tight text-[#6E141B] dark:text-amber-100 leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
};

/**
 * Subtle hairline section divider with centered Puneri motif.
 */
export const PuneriDivider: React.FC<{
  motif?: 'modak' | 'chai' | 'metro' | 'arch';
  className?: string;
}> = ({ motif = 'modak', className = '' }) => {
  return (
    <div className={`flex items-center justify-center gap-4 my-2 ${className}`} aria-hidden="true">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#F2A900]/55 to-[#C1272D]/40" />
      <div className="text-[#6E141B] dark:text-amber-200 shrink-0 opacity-85">
        {motif === 'modak' && <ModakSvg className="w-8 h-8" />}
        {motif === 'chai' && <ChaiCupSvg className="w-8 h-8" />}
        {motif === 'metro' && <PuneMetroSvg className="w-24 h-10" />}
        {motif === 'arch' && <DagdushethArchSvg className="w-10 h-10" />}
      </div>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#F2A900]/55 to-[#C1272D]/40" />
    </div>
  );
};
