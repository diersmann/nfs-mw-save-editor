import { Fragment, useMemo, useState } from 'react';
import { useEditor } from '../state/EditorContext';
import { PanelHead } from './SidePanel';
import { Button, fmt, hex } from './ui';

const byte = (b: number) => b.toString(16).toUpperCase().padStart(2, '0');
const ROW_LIMIT = 400;

export function ChangesPanel() {
  const { byteDiffs, profile, checksums, changes, resetAll } = useEditor();
  const [query, setQuery] = useState('');

  const found = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? byteDiffs.filter((d) => d.region.toLowerCase().includes(q) || hex(d.offset).toLowerCase().includes(q)) : byteDiffs;
  }, [byteDiffs, query]);

  if (!profile) return null;

  return (
    <>
      <PanelHead title={changes.length ? `${changes.length} ${changes.length === 1 ? 'change' : 'changes'}` : 'No changes'}>
        <span>{changes.length ? 'This is what the exported copy will have.' : 'Edits you make show up here before you export.'}</span>
        {changes.length > 0 && <Button variant="link" onClick={resetAll}>Undo all</Button>}
      </PanelHead>
      <section>
        {changes.length > 0 && (
          <table className="changes">
            <thead><tr><th>Field</th><th>In your save</th><th>On export</th></tr></thead>
            <tbody>
              {changes.map(({ label, before, after }, i) => (
                <tr key={i}><th scope="row">{label}</th><td>{before}</td><td>{after}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        {!profile.checksum.isValid && <p>Export also repairs the checksum.</p>}
        <details>
          <summary>Technical details, {fmt(byteDiffs.length)} bytes changed</summary>
          <dl className="hashes">
            {checksums.original.map(({ label, stored }, i) => (
              <Fragment key={label}>
                <dt>{label} in your save</dt><dd>{stored}</dd>
                <dt>{label} on export</dt><dd>{checksums.patched[i]?.computed ?? stored}</dd>
              </Fragment>
            ))}
          </dl>
          {byteDiffs.length > 0 && (
            <>
              <input type="search" className="field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by offset or field" aria-label="Filter bytes by offset or field" />
              {found.length ? (
                <table className="bytes">
                  <thead><tr><th>Offset</th><th>Field</th><th>Before</th><th>After</th></tr></thead>
                  <tbody>
                    {found.slice(0, ROW_LIMIT).map((d) => (
                      <tr key={d.offset}><td>{hex(d.offset)}</td><td>{d.region}</td><td>{byte(d.originalByte)}</td><td>{byte(d.patchedByte)}</td></tr>
                    ))}
                  </tbody>
                </table>
              ) : <p className="dim">No bytes match “{query}”.</p>}
              {found.length > ROW_LIMIT && <p className="dim">Showing the first {ROW_LIMIT} of {fmt(found.length)}. Filter to narrow the list.</p>}
            </>
          )}
        </details>
      </section>
    </>
  );
}
