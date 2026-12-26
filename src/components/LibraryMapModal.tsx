import { MapPin, X } from 'lucide-react';
import type { LibraryZone, StudentProfile } from '../types/nvd';

interface LibraryMapModalProps {
  zones: LibraryZone[];
  userZoneId: string | null;
  currentUser: StudentProfile;
  onSelectZone: (zoneId: string) => void;
  onClose: () => void;
}

const ZONE_RECTS: Record<string, { x: number; y: number; w: number; h: number }> = {
  'zone-front': { x: 24, y: 24, w: 224, h: 120 },
  'zone-back': { x: 272, y: 24, w: 224, h: 120 },
  'zone-media': { x: 24, y: 168, w: 184, h: 112 },
  'zone-charging': { x: 232, y: 168, w: 264, h: 112 },
};

export function LibraryMapModal({
  zones,
  userZoneId,
  currentUser,
  onSelectZone,
  onClose,
}: LibraryMapModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Library Seat Map"
    >
      <div className="w-full max-w-[680px] rounded-xl border border-slate-200 dark:border-[#2A3245] bg-white dark:bg-[#141824] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden">
        <div className="px-5 h-14 flex items-center justify-between border-b border-slate-200 dark:border-[#252C3E]">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-sky-500" />
            <h2 className="text-[15px] font-bold">NVD Library Seat Map</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Library Seat Map"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-[#212839]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Click a zone on the floor map below to drop your seat pin so friends know where you&rsquo;re studying.
          </p>

          <div className="rounded-lg border border-slate-200 dark:border-[#262E40] bg-slate-50 dark:bg-[#0F131D] p-3">
            <svg viewBox="0 0 520 304" className="w-full h-auto block" role="img" aria-label="Simplified library floor plan">
              <text x="260" y="16" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="monospace">
                NORTH WINDOWS · COURTYARD VIEW
              </text>
              {zones.map((zone) => {
                const rect = ZONE_RECTS[zone.id];
                const isMine = userZoneId === zone.id;
                const occCount = zone.occupants.length + (isMine ? 1 : 0);
                return (
                  <g
                    key={zone.id}
                    onClick={() => onSelectZone(zone.id)}
                    className="cursor-pointer"
                    role="button"
                    aria-label={`Select ${zone.name}`}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectZone(zone.id);
                      }
                    }}
                  >
                    <rect
                      x={rect.x}
                      y={rect.y}
                      width={rect.w}
                      height={rect.h}
                      rx="10"
                      fill={isMine ? 'rgba(37,99,235,0.22)' : 'rgba(148,163,184,0.09)'}
                      stroke={isMine ? '#3b82f6' : '#475569'}
                      strokeWidth={isMine ? 2 : 1}
                    />
                    <text x={rect.x + 14} y={rect.y + 24} fill="currentColor" fontSize="13" fontWeight="700">
                      {zone.name}
                    </text>
                    <text x={rect.x + 14} y={rect.y + 40} fill="#94a3b8" fontSize="10" fontFamily="monospace">
                      {occCount}/{zone.capacity} seated
                    </text>

                    {/* Existing friend pins */}
                    {zone.occupants.map((person, i) => (
                      <g key={person.id} transform={`translate(${rect.x + 26 + i * 36}, ${rect.y + 78})`}>
                        <circle r="13" fill={person.color} />
                        <text textAnchor="middle" dy="4" fill="#fff" fontSize="10" fontWeight="700">
                          {person.initials}
                        </text>
                      </g>
                    ))}

                    {/* Current user pin */}
                    {isMine && (
                      <g
                        transform={`translate(${rect.x + 26 + zone.occupants.length * 36}, ${rect.y + 78})`}
                      >
                        <circle r="14" fill={currentUser.accentColor} stroke="#facc15" strokeWidth="2.5" />
                        <text textAnchor="middle" dy="4" fill="#fff" fontSize="10" fontWeight="700">
                          {currentUser.initials}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
              <text x="260" y="298" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="monospace">
                MAIN ENTRANCE &amp; CIRCULATION DESK
              </text>
            </svg>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {zones.map((zone) => {
              const active = userZoneId === zone.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => onSelectZone(zone.id)}
                  className={`px-3 py-2 rounded-md border text-left transition-colors ${
                    active
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'border-slate-200 dark:border-[#2C3548] hover:bg-slate-100 dark:hover:bg-[#1E2536]'
                  }`}
                >
                  <div className="text-xs font-semibold">{zone.name}</div>
                  <div className={`text-[11px] truncate ${active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                    {zone.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
