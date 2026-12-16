import DashboardShell from "@/components/DashboardShell";

export default function DashboardLoading() {
  return (
    <DashboardShell>
      <div className="mx-auto max-w-[1100px] space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="skeleton h-4 w-24" />
            <div className="skeleton h-9 w-64" />
          </div>
          <div className="skeleton h-11 w-44" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="surface-card p-5 space-y-3">
              <div className="skeleton h-3.5 w-24" />
              <div className="skeleton h-9 w-16" />
            </div>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="surface-card p-6 space-y-4">
            <div className="skeleton h-5 w-36" />
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-12 w-full" />
            ))}
          </div>
          <div className="surface-card p-6 space-y-4">
            <div className="skeleton h-5 w-40" />
            <div className="skeleton h-44 w-full" />
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
