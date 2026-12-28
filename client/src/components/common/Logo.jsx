export function Logo({ size = 32, showText = true, showTagline = false, className = '' }) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none group ${className}`}>
      <div
        className="relative shrink-0 transition-transform duration-300 group-hover:scale-105"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-sm"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="epx-logo-cosmic" x1="2" y1="2" x2="38" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#212A31" />
              <stop offset="52%" stopColor="#2E3944" />
              <stop offset="100%" stopColor="#124E66" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="36" height="36" rx="11" fill="url(#epx-logo-cosmic)" />
          <path
            d="M11 20a9 9 0 0 1 9-9"
            stroke="#748D92"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M29 20a9 9 0 0 1-9 9"
            stroke="#D3D9D4"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.9"
          />
          <path
            d="M14.2 14.2l11.6 11.6M25.8 14.2L14.2 25.8"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="20" cy="20" r="2.7" fill="#D3D9D4" />
        </svg>
      </div>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-[18px] font-extrabold tracking-tight text-[#212A31]">
            Endpoint<span className="text-[#124E66]">X</span>
          </span>
          {showTagline && (
            <span className="mt-1 text-[10px] font-semibold tracking-wider text-[#748D92] uppercase">
              Test. Trace. Monitor. Optimize.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
