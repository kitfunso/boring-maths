/** Text size in percent of the card width at which the longest word fills the card. */
export function fitPercent(text: string): number {
  const longest = Math.max(1, ...text.split(/\s+|(?<=\w)-/).map((word) => word.length));
  return Math.round(1500 / longest) / 10;
}

/** Shrinks a value until its longest word fits the card, so a big amount never runs over the edge. */
export function FitText({ children }: { children: string }) {
  return (
    <span className="block @container">
      <span className="block" style={{ fontSize: `min(1em, ${fitPercent(String(children))}cqi)` }}>
        {children}
      </span>
    </span>
  );
}
