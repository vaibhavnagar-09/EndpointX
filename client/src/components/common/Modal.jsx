import { useEffect } from 'react';
import { X } from 'lucide-react';

export function Modal({ open, onClose, title, description, maxWidth = 'max-w-lg', children }) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose?.();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#212A31]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="fixed inset-0" onClick={onClose} />
      <div
        className={`animate-modal-pop relative z-10 w-full ${maxWidth} rounded-2xl border border-[#D3D9D4] bg-white shadow-2xl shadow-[#212A31]/15 max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-start justify-between border-b border-[#E6ECE9] px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-[#212A31]">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-[#647A80]">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#748D92] hover:bg-[#E6ECE9] hover:text-[#2E3944] cursor-pointer transition-colors"
            aria-label="Close modal"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
