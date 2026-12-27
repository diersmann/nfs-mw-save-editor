import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useEditor } from '../state/EditorContext';
import { PageHead, SectionHead, fmt, hex, inputBase } from '../components/ui';

const hexByte = (b: number) => b.toString(16).toUpperCase().padStart(2, '0');
const ascii = (b: number) => (b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : '·');
const ROW_LIMIT = 400;

export function InspectorView() {
  const { byteDiffs, profile, patchedChecksum, changes } = useEditor();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return byteDiffs;
    return byteDiffs.filter(
      (d) => d.region.toLowerCase().includes(q) || hex(d.offset).toLowerCase().includes(q),
    );
  }, [byteDiffs, query]);

  // One line per field. The backroom's marker slots are one list in the game, so
  // every changed slot folds into a single "Backroom markers" line.
  const groups = useMemo(() => {
    const map = new Map<string, { label: string; filter: string; first: number; count: number; slots: number[] }>();
    for (const d of byteDiffs) {
      const marker = /^Junkman \/ Marker Slot #(\d+)$/.exec(d.region);
      const key = marker ? 'markers' : d.region;
      let g = map.get(key);
      if (!g) {
        g = marker
          ? { label: 'Backroom markers', filter: 'Marker Slot', first: d.offset, count: 0, slots: [] }
          : { label: d.region, filter: d.region, first: d.offset, count: 0, slots: [] };
        map.set(key, g);
      }
      g.count++;
      if (marker) {
        const slot = Number(marker[1]);
        if (!g.slots.includes(slot)) g.slots.push(slot);
      }
    }
    return [...map.values()].sort((a, b) => a.first - b.first);
  }, [byteDiffs]);

  const slotSummary = (slots: number[]) => {
    if (slots.length === 0) return '';
    const sorted = [...slots].sort((a, b) => a - b);
    const contiguous = sorted[sorted.length - 1] - sorted[0] + 1 === sorted.length;
    if (sorted.length === 1) return ` · slot ${sorted[0]}`;
    return contiguous ? ` · slots ${sorted[0]}–${sorted[sorted.length - 1]}` : ` · ${sorted.length} slots`;
  };

  if (!profile) return null;

  const liveMd5 = patchedChecksum?.computedMd5Hex ?? profile.checksum.computedMd5Hex;

  return (
    <div>
      <PageHead title="Changes" />
      {changes.length ? (
        <table className="w-full text-sm text-left">
          <thead className="border-b border-ink">
            <tr><th className="py-2">Field</th><th className="text-right">Original</th><th className="text-right">On export</th></tr>
          </thead>
          <tbody>
            {changes.map(({ label, before, after }, index) => (
              <tr key={index} className="border-b border-rule">
                <th scope="row" className="py-3 font-medium">{label}</th>
                <td className="pl-2 text-right tnum wrap-anywhere">{before}</td>
                <td className="pl-2 text-right tnum text-delta wrap-anywhere">{after}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>No edits yet. Changes you make across all sections will appear here.</p>
      )}
      {!profile.checksum.isValid && <p className="mt-4">Export will also repair the original checksum.</p>}
      <details className="mt-8 border-t border-rule">
        <summary className="cursor-pointer py-4 font-semibold">Technical details · {byteDiffs.length} bytes changed</summary>
      <section aria-labelledby="md5-h">
        <SectionHead id="md5-h" title="Checksum" />
        <dl className="text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-x-6 py-3 border-b border-rule">
            <dt className="font-semibold">Original</dt>
            <dd className="font-mono text-[13px] break-all">{profile.checksum.storedMd5Hex}</dd>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-x-6 py-3 border-b border-rule">
            <dt className="font-semibold">On export</dt>
            <dd className="font-mono text-[13px] break-all">
              <span className={liveMd5 !== profile.checksum.storedMd5Hex ? 'text-delta' : ''}>{liveMd5}</span>
              <span className="ml-3 font-sans font-semibold text-ok">Valid</span>
            </dd>
          </div>
        </dl>
      </section>

      {byteDiffs.length > 0 && (
        <>
          <section aria-labelledby="fields-h" className="mt-12">
            <SectionHead id="fields-h" title="Fields changed" meta={`${groups.length}`} />
            <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-10">
              {groups.map((g) => (
                <li key={g.label} className="py-2.5 border-b border-rule flex items-baseline justify-between gap-4 text-sm">
                  <button
                    type="button"
                    onClick={() => setQuery(g.filter)}
                    className="text-left font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                    title="Show only these bytes"
                  >
                    {g.label}
                    {g.slots.length > 0 && <span className="font-normal text-mute">{slotSummary(g.slots)}</span>}
                  </button>
                  <span className="font-mono text-[13px] text-mute whitespace-nowrap">
                    {hex(g.first)} · <span className="text-delta">{g.count}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="bytes-h" className="mt-12">
            <SectionHead
              id="bytes-h"
              title="Bytes"
              meta={`${filtered.length} of ${byteDiffs.length}`}
              actions={
                <div className="relative w-64">
                  <Search className="w-4 h-4 text-mute absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter by offset or field"
                    aria-label="Filter bytes by offset or field"
                    className={`${inputBase} h-8 w-full pl-8 text-sm`}
                  />
                </div>
              }
            />
            {filtered.length === 0 ? (
              <p className="py-6 text-sm text-mute">
                No bytes match “{query}”.{' '}
                <button type="button" onClick={() => setQuery('')} className="font-semibold text-ink underline">
                  Clear filter
                </button>
              </p>
            ) : (
              <div>
                <table className="w-full text-sm">
                  <thead className="sticky top-[100px] xl:top-14 bg-paper z-10">
                    <tr className="text-[13px] text-mute border-b border-rule-2">
                      <th className="py-2 pr-3 text-left font-semibold w-24">Offset</th>
                      <th className="hidden sm:table-cell py-2 pr-3 text-left font-semibold">Field</th>
                      <th className="py-2 pr-3 text-right font-semibold w-20">Before</th>
                      <th className="py-2 pr-3 text-right font-semibold w-20">After</th>
                      <th className="hidden sm:table-cell py-2 text-right font-semibold w-20">ASCII</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono text-[13px]">
                    {filtered.slice(0, ROW_LIMIT).map((d) => (
                      <tr key={d.offset} className="border-b border-rule hover:bg-band">
                        <td className="py-2 pr-3 text-mute align-top">
                          {hex(d.offset)}
                          <span className="sm:hidden block font-sans text-[13px] text-ink">{d.region}</span>
                        </td>
                        <td className="hidden sm:table-cell py-2 pr-3 font-sans text-sm">{d.region}</td>
                        <td className="py-2 pr-3 text-right text-mute">{hexByte(d.originalByte)}</td>
                        <td className="py-2 pr-3 text-right text-delta font-semibold">{hexByte(d.patchedByte)}</td>
                        <td className="hidden sm:table-cell py-2 text-right text-mute whitespace-pre">
                          {ascii(d.originalByte)} → {ascii(d.patchedByte)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filtered.length > ROW_LIMIT && (
                  <p className="py-3 text-center text-[13px] text-mute">
                    Showing the first {ROW_LIMIT} of {fmt(filtered.length)} bytes. Filter to narrow the list.
                  </p>
                )}
              </div>
            )}
          </section>
        </>
      )}
      </details>
    </div>
  );
}
