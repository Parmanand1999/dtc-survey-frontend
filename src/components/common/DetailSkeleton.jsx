// Grey blocks in the shape of a detail page (a summary, a wide column and a narrow one) while it loads,
// so the page does not jump when the data arrives.
const Block = ({ className }) => <div className={`animate-pulse rounded-lg bg-slate-200/70 ${className}`} />;

const DetailSkeleton = ({ label = "Loading" }) => (
  <div className="flex flex-col gap-4" aria-busy="true" aria-label={label}>
    <Block className="h-7 w-72" />
    <Block className="h-32" />
    <div className="grid items-start gap-4 lg:grid-cols-3">
      <Block className="h-96 lg:col-span-2" />
      <div className="flex flex-col gap-4">
        <Block className="h-56" />
        <Block className="h-40" />
      </div>
    </div>
  </div>
);

export default DetailSkeleton;
