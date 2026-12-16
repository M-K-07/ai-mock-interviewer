export default function InterviewLoading() {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#050608] px-6 py-7 md:px-12">
      <div className="flex items-center justify-between">
        <div className="skeleton h-5 w-32" />
        <div className="skeleton h-7 w-40 rounded-full" />
        <div className="skeleton h-5 w-14" />
      </div>

      <div className="mx-auto my-auto flex max-w-[680px] w-full flex-col items-center gap-8">
        <div className="skeleton h-7 w-44 rounded-full" />
        <div className="space-y-3 w-full flex flex-col items-center">
          <div className="skeleton h-7 w-4/5" />
          <div className="skeleton h-7 w-3/5" />
        </div>
        <div className="skeleton h-16 w-72" />
      </div>

      <div className="flex justify-center gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton h-11 w-24" />
        ))}
      </div>
    </div>
  );
}
