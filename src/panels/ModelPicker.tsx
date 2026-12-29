import { useState } from 'react';
import { CAR_CATALOG } from '../core/constants';
import { carName } from '../components/carName';

const GROUPS = [
  { category: 'bonus', title: 'Bonus cars' },
  { category: 'career', title: 'Career and Blacklist cars' },
  { category: 'police', title: 'Police cars (experimental)' },
] as const;

/** Every car the game knows, filtered as you type. */
export function ModelPicker({ current, onPick }: { current?: string | null; onPick: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const words = query.trim().toLowerCase().split(/\s+/);
  const found = CAR_CATALOG.filter((c) => words.every((w) => `${c.name} ${c.manufacturer} ${c.id}`.toLowerCase().includes(w)));

  return (
    <div className="picker">
      <input type="search" className="field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by make or model" aria-label="Search cars" />
      {!found.length && <p className="dim">No car matches “{query}”.</p>}
      {GROUPS.map(({ category, title }) => {
        const cars = found.filter((c) => c.category === category);
        return cars.length > 0 && (
          <section key={category} aria-label={title}>
            <h4>{title}</h4>
            <div className="models">
              {cars.map((c) => {
                const { make, model } = carName({ catalogId: c.id, displayName: c.name });
                return (
                  <button type="button" key={c.id} disabled={c.id === current} onClick={() => onPick(c.id)}>
                    <small>{make}</small> {model}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
