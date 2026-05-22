export const MovieCardSkeleton = ({ isDark }) => (
  <div
    className={`overflow-hidden rounded-3xl border shadow-xl ${isDark ? "border-white/10 bg-gray-900" : "border-slate-200 bg-white"}`}
  >
    <div
      className={`h-[360px] w-full animate-pulse ${isDark ? "bg-white/10" : "bg-slate-200"}`}
    ></div>
    <div className="p-4">
      <div
        className={`mb-4 h-6 w-3/4 animate-pulse rounded-full ${isDark ? "bg-white/10" : "bg-slate-200"}`}
      ></div>
      <div className="mb-4 flex gap-2">
        <div
          className={`h-6 w-16 animate-pulse rounded-full ${isDark ? "bg-white/10" : "bg-slate-200"}`}
        ></div>
      </div>
      <div
        className={`h-3 w-full animate-pulse rounded-full ${isDark ? "bg-white/10" : "bg-slate-200"}`}
      ></div>
    </div>
  </div>
);
