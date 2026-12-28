import type { AwarenessUser } from "@/lib/collaboration";

const SHOWN = 3;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

/** Who else has the note open. */
export function People({ people }: { people: AwarenessUser[] }) {
  if (people.length === 0) return null;
  const label = `${people.length} ${people.length === 1 ? "other person" : "other people"} here`;

  return (
    <span className="tooltip bottom" data-tip={people.map((p) => p.name).join(", ")}>
      <span className="flex" role="img" aria-label={label}>
        {/* The bar is full on a phone, so there it is a number. */}
        <span className="avatar scale-80 bg-accent! text-accent-content! sm:hidden">
          +{people.length}
        </span>
        <span className="avatars scale-90 max-sm:hidden">
          {people.slice(0, SHOWN).map((p) => (
            <span key={p.id} className="avatar bg-accent! text-accent-content!">
              {initials(p.name)}
            </span>
          ))}
          {people.length > SHOWN && <span className="avatar">+{people.length - SHOWN}</span>}
        </span>
      </span>
    </span>
  );
}
