import { Button, NumberInput, Was, fmt, money } from './ui';

const MAX = 999_999_999;

/** `onChange` gets a step from the old amount to the new one, so fast presses add up. */
export function Cash({ value, original, onChange }: {
  value: number;
  original: number | undefined;
  onChange: (change: (cash: number) => number, key?: string) => void;
}) {
  const add = (n: number) => onChange((cash) => Math.min(MAX, cash + n));
  const full = value >= MAX;
  return (
    <section className="cash">
      <h2><label htmlFor="cash">Cash</label></h2>
      <div className="figure">
        <span aria-hidden>$</span>
        <NumberInput id="cash" value={value} max={MAX} className="" style={{ width: `${fmt(value).length * 0.47 + 0.15}em` }}
          onChange={(n) => onChange(() => n, 'cash')} />
      </div>
      <div className="actions">
        <Button disabled={full} onClick={() => add(1_000_000)}>Add 1 million</Button>
        <Button disabled={full} onClick={() => add(10_000_000)}>Add 10 million</Button>
        <Button disabled={full} onClick={() => add(MAX)}>Max out</Button>
        <Was from={original} to={value} format={money} />
      </div>
    </section>
  );
}
