/** Stand-in for a room photo: a small gradient derived from the room's slug, so each room looks distinct. */
export function RoomAvatar({ seed, className = 'size-5' }: { seed: string; className?: string }) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 360;
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 rounded-md ${className}`}
      style={{ background: `linear-gradient(135deg, hsl(${h} 45% 32%), hsl(${(h + 50) % 360} 55% 62%))` }}
    />
  );
}
