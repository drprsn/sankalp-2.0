/** Marks a member who joined through an approved change request, on every dashboard that lists members. */
export function ChangeTag({ change }: { change?: string }) {
  if (!change) return null;
  return <span className="ml-1 whitespace-nowrap rounded-full bg-amber-300/20 px-1.5 py-0.5 align-middle text-[10px] font-semibold text-amber-600">({change})</span>;
}
/** A team-level line such as "New member: Ravi (replaced Kiran) · Removed: Sita". */
export function MemberNote({ note, fee }: { note?: string; fee?: string }) {
  if (!note && !fee) return null;
  return (
    <div className="mt-0.5 space-y-0.5 text-[11px] leading-snug">
      {note && <div className="font-semibold text-amber-600">[Team changed] {note}</div>}
      {fee && <div className="text-red-400">{fee}</div>}
    </div>
  );
}
