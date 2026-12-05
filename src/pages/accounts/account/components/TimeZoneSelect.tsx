import { useId, useMemo } from 'react';

const COMMON_ZONES = ['Asia/Ho_Chi_Minh', 'Asia/Bangkok', 'UTC'];
const FALLBACK_ZONES = [
  'Africa/Cairo', 'Africa/Johannesburg', 'Africa/Lagos',
  'America/Anchorage', 'America/Argentina/Buenos_Aires', 'America/Chicago',
  'America/Denver', 'America/Los_Angeles', 'America/Mexico_City', 'America/New_York',
  'America/Phoenix', 'America/Sao_Paulo', 'America/St_Johns', 'America/Toronto',
  'Asia/Dubai', 'Asia/Hong_Kong', 'Asia/Jakarta', 'Asia/Kabul', 'Asia/Kathmandu',
  'Asia/Kolkata', 'Asia/Seoul', 'Asia/Shanghai', 'Asia/Singapore', 'Asia/Tokyo',
  'Australia/Adelaide', 'Australia/Brisbane', 'Australia/Perth', 'Australia/Sydney',
  'Europe/Berlin', 'Europe/London', 'Europe/Moscow', 'Europe/Paris',
  'Pacific/Auckland', 'Pacific/Chatham', 'Pacific/Honolulu', 'Pacific/Kiritimati',
];

function zoneOption(id: string, now: Date) {
  try {
    const offset = new Intl.DateTimeFormat('en', {
      timeZone: id,
      timeZoneName: 'longOffset' as Intl.DateTimeFormatOptions['timeZoneName'],
    }).formatToParts(now).find((part) => part.type === 'timeZoneName')?.value.replace(/^GMT/, 'UTC');
    return { id, label: offset ? `${offset} · ${id}` : id };
  } catch {
    return { id, label: id };
  }
}

export function TimeZoneSelect({
  value,
  onChange,
  english,
}: {
  value: string;
  onChange: (value: string) => void;
  english: boolean;
}) {
  const id = useId();
  const { groups, common, known, now } = useMemo(() => {
    const intl = Intl as typeof Intl & { supportedValuesOf?: (key: 'timeZone') => string[] };
    const all = intl.supportedValuesOf?.('timeZone') ?? FALLBACK_ZONES;
    const now = new Date();
    const groups = new Map<string, ReturnType<typeof zoneOption>[]>();
    for (const zone of [...all].sort()) {
      if (COMMON_ZONES.includes(zone)) continue;
      const region = zone.split('/')[0];
      const options = groups.get(region) ?? [];
      options.push(zoneOption(zone, now));
      groups.set(region, options);
    }
    return {
      groups,
      common: COMMON_ZONES.map((zone) => zoneOption(zone, now)),
      known: new Set([...COMMON_ZONES, ...all]),
      now,
    };
  }, []);

  return (
    <div className="min-w-0 text-sm">
      <label htmlFor={id}>{english ? 'Time zone' : 'Múi giờ'}</label>
      <select
        id={id}
        className="mt-1 h-10 w-full rounded-control border border-input bg-card px-3 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-describedby={`${id}-offset`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {!known.has(value) && <option value={value}>{zoneOption(value, now).label}</option>}
        <optgroup label={english ? 'Common' : 'Phổ biến'}>
          {common.map((zone) => <option key={zone.id} value={zone.id}>{zone.label}</option>)}
        </optgroup>
        {[...groups].map(([region, zones]) => (
          <optgroup key={region} label={region}>
            {zones.map((zone) => <option key={zone.id} value={zone.id}>{zone.label}</option>)}
          </optgroup>
        ))}
      </select>
      <p id={`${id}-offset`} className="mt-1 text-xs text-muted-foreground">
        {english ? 'UTC offsets shown are current and may change with daylight saving time.' : 'Độ lệch UTC hiển thị theo thời điểm hiện tại và có thể đổi theo giờ mùa hè.'}
      </p>
    </div>
  );
}
