export function PropertyTitle({ title }: { title: string | null | undefined }) {
  // Convert pasted mathematical lettering without changing symbols such as m².
  const text = title?.replace(/[\u{1D400}-\u{1D7FF}]/gu, letter => letter.normalize('NFKC'));

  return (
    <span className="font-display text-xl font-semibold normal-case not-italic leading-snug tracking-normal [overflow-wrap:anywhere]">
      {text}
    </span>
  );
}
