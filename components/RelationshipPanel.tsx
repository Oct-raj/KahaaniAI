import type { Relationship } from "@/lib/types";

const ROWS: { key: keyof Relationship; label: string }[] = [
  { key: "trust", label: "Trust" },
  { key: "friendship", label: "Friendship" },
  { key: "romance", label: "Romance" },
  { key: "anger", label: "Anger" },
  { key: "respect", label: "Respect" },
];

export default function RelationshipPanel({ relationship }: { relationship: Relationship }) {
  return (
    <div className="rel-panel">
      <p className="rel-title">Relationship</p>
      {ROWS.map(({ key, label }) => (
        <div className="rel-row" key={key}>
          <span className="rel-label">{label}</span>
          <span className="rel-track"><span className="rel-bar" style={{ width: `${relationship[key]}%` }} /></span>
          <span className="rel-value">{relationship[key]}</span>
        </div>
      ))}
    </div>
  );
}
