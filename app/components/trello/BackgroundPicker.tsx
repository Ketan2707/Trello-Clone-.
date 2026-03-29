"use client";

export const BACKGROUND_PRESETS = [
  { id: "blue",   label: "Blue",   className: "bg-[#0079bf]" },
  { id: "ocean",  label: "Ocean",  className: "bg-gradient-to-br from-[#0079bf] to-[#5067c5]" },
  { id: "sunset", label: "Sunset", className: "bg-gradient-to-br from-[#ff9f1a] to-[#eb5a46]" },
  { id: "forest", label: "Forest", className: "bg-gradient-to-br from-[#61bd4f] to-[#0079bf]" },
  { id: "purple", label: "Purple", className: "bg-[#5067c5]" },
  { id: "pink",   label: "Pink",   className: "bg-gradient-to-br from-[#eb5a46] to-[#c377e0]" },
  { id: "dark",   label: "Dark",   className: "bg-[#172b4d]" },
  { id: "teal",   label: "Teal",   className: "bg-gradient-to-br from-[#00c2e0] to-[#61bd4f]" },
];

type Props = {
  current: string;
  onSelect: (bg: string) => void;
  onClose: () => void;
};

export function BackgroundPicker({ current, onSelect, onClose }: Props) {
  return (
    <div className="absolute right-0 top-10 z-50 w-60 rounded-lg bg-white p-3 shadow-xl ring-1 ring-black/10">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#5e6c84]">Background</p>
        <button
          type="button"
          onClick={onClose}
          className="flex h-5 w-5 items-center justify-center rounded text-[#5e6c84] hover:bg-[#f4f5f7] hover:text-[#172b4d] transition"
          aria-label="Close"
        >
          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {BACKGROUND_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            title={preset.label}
            onClick={() => { onSelect(preset.id); onClose(); }}
            className={`relative h-9 w-full rounded-md ${preset.className} transition hover:brightness-110 hover:scale-105`}
          >
            {current === preset.id && (
              <span className="absolute inset-0 flex items-center justify-center">
                <svg className="h-4 w-4 text-white drop-shadow" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
