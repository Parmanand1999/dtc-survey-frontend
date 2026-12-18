import { answerGroups } from "./requirementFields";

// What the commuter typed or saw, when it is not the same as the standard value ("Original response", RFP 3.11).
// A stop that is not in the master data already shows its own text as the value, so it is not repeated.
const wroteOf = (row) =>
  row.original && row.original !== row.standard && !String(row.standard).startsWith(`${row.original} (`) ? row.original : null;

const Answer = ({ row, changed }) => {
  const wrote = wroteOf(row);
  return (
    <div className={`flex flex-col gap-0.5 rounded-lg px-2.5 py-1.5 ${changed ? "bg-amber-50 ring-1 ring-amber-200" : ""} ${row.wide ? "sm:col-span-2" : ""}`}>
      <dt className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        {row.field}
        {changed && <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">Changed</span>}
      </dt>
      <dd className="text-sm font-medium leading-snug">
        <span className={row.wide ? "whitespace-pre-wrap" : ""}>{row.standard}</span>
        {row.code && !row.wide && <span className="ml-2 font-mono text-[11px] font-normal text-muted-foreground">{row.code}</span>}
        {wrote && <span className="mt-0.5 block text-xs font-normal text-muted-foreground">Commuter wrote: {wrote}</span>}
      </dd>
    </div>
  );
};

// Every answer except the ratings (those are stars above), in groups. Two columns, so 17 answers do not become 17 tall rows.
const AnswerGroups = ({ answers, changedKeys }) => (
  <div className="flex flex-col gap-4">
    {answerGroups(answers).map((group) => (
      <div key={group.title}>
        <h4 className="mb-1 border-b border-slate-100 pb-1 text-xs font-semibold uppercase tracking-wide text-primary">{group.title}</h4>
        <dl className="grid gap-x-4 gap-y-0.5 sm:grid-cols-2">
          {group.rows.map((row) => (
            <Answer key={row.key} row={row} changed={changedKeys.has(row.key)} />
          ))}
        </dl>
      </div>
    ))}
  </div>
);

export default AnswerGroups;
