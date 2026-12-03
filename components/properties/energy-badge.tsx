const colors: Record<string, string> = {
  A: 'bg-green-700 text-white',
  B: 'bg-lime-600 text-white',
  C: 'bg-lime-300 text-lime-950',
  D: 'bg-yellow-300 text-yellow-950',
  E: 'bg-amber-400 text-amber-950',
  F: 'bg-orange-600 text-white',
  G: 'bg-red-700 text-white',
};

export function EnergyBadge({ grade }: { grade: string }) {
  return colors[grade] ? (
    <span className={`inline-flex min-w-6 justify-center rounded px-1.5 py-0.5 text-xs font-bold ${colors[grade]}`}>
      {grade}
    </span>
  ) : null;
}
