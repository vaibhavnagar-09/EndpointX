import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-gradient-to-r from-[#124E66] to-[#1A637F] hover:from-[#0E3F52] hover:to-[#124E66] text-white shadow-sm shadow-[#212A31]/20 hover:shadow-md hover:shadow-[#124E66]/25 active:scale-[0.98]',
  dark:
    'bg-[#212A31] hover:bg-[#2E3944] text-[#FFFFFF] shadow-sm shadow-[#212A31]/25 active:scale-[0.98]',
  secondary:
    'bg-white hover:bg-[#F3F6F4] text-[#2E3944] hover:text-[#212A31] border border-[#D3D9D4] hover:border-[#748D92] shadow-xs active:scale-[0.98]',
  ghost:
    'bg-transparent hover:bg-[#E6ECE9] text-[#46575D] hover:text-[#212A31] border border-transparent',
  danger:
    'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 active:scale-[0.98]',
};

const SIZES = {
  sm: 'h-8.5 px-3.5 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-12 px-6 text-sm rounded-xl gap-2',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#124E66]/45 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}
