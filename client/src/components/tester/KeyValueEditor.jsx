import { Plus, Trash2 } from 'lucide-react';

export function KeyValueEditor({
  items = [],
  onChange,
  keyPlaceholder = 'Key',
  valuePlaceholder = 'Value',
}) {
  function updateRow(index, field, value) {
    const next = items.map((row, i) => (i === index ? { ...row, [field]: value } : row));
    onChange(next);
  }

  function addRow() {
    onChange([...items, { key: '', value: '', enabled: true }]);
  }

  function removeRow(index) {
    const next = items.filter((_, i) => i !== index);
    onChange(next.length > 0 ? next : [{ key: '', value: '', enabled: true }]);
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[28px_1fr_1fr_32px] gap-2 px-1 text-[10px] font-bold text-[#748D92] uppercase tracking-wider">
        <span />
        <span>Key</span>
        <span>Value</span>
        <span />
      </div>

      {items.map((row, index) => (
        <div key={index} className="grid grid-cols-[28px_1fr_1fr_32px] items-center gap-2">
          <input
            type="checkbox"
            checked={row.enabled !== false}
            onChange={(e) => updateRow(index, 'enabled', e.target.checked)}
            className="h-4 w-4 rounded border-[#B8C2BD] bg-white accent-[#124E66] cursor-pointer mx-auto"
            aria-label="Enable row"
          />
          <input
            type="text"
            value={row.key}
            onChange={(e) => updateRow(index, 'key', e.target.value)}
            placeholder={keyPlaceholder}
            className="h-9 rounded-lg border border-[#D3D9D4] bg-white px-3 font-mono text-xs text-[#212A31] placeholder:text-[#748D92] focus:border-[#124E66] focus:ring-2 focus:ring-[#124E66]/15 focus:outline-none"
          />
          <input
            type="text"
            value={row.value}
            onChange={(e) => updateRow(index, 'value', e.target.value)}
            placeholder={valuePlaceholder}
            className="h-9 rounded-lg border border-[#D3D9D4] bg-white px-3 font-mono text-xs text-[#212A31] placeholder:text-[#748D92] focus:border-[#124E66] focus:ring-2 focus:ring-[#124E66]/15 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => removeRow(index)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#748D92] hover:bg-rose-50 hover:text-rose-600 cursor-pointer transition-colors"
            aria-label="Remove row"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={addRow}
        className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#B8C2BD] bg-[#F3F6F4] px-3 py-1.5 text-xs font-semibold text-[#46575D] hover:border-[#124E66] hover:bg-[#E6ECE9] hover:text-[#124E66] transition-colors cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5" />
        Add row
      </button>
    </div>
  );
}
