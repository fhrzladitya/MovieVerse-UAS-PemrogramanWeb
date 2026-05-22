export const SortingControls = ({ sortType, setSortType, text, isDark }) => (
  <fieldset className="shrink-0 md:min-w-[200px]">
    <legend
      className={`mb-3 text-sm font-bold ${isDark ? "text-gray-400" : "text-slate-500"}`}
    >
      {text.sortLabel}
    </legend>
    <select
      value={sortType}
      onChange={(e) => setSortType(e.target.value)}
      className={`w-full appearance-none rounded-full border px-5 py-2 text-sm font-bold transition outline-none cursor-pointer ${
        isDark
          ? "border-white/10 bg-black/50 text-white focus:border-red-500"
          : "border-slate-200 bg-white text-slate-900 focus:border-red-500"
      }`}
    >
      <option value="ratingDesc">{text.sortOptions.ratingDesc}</option>
      <option value="yearDesc">{text.sortOptions.yearDesc}</option>
      <option value="az">{text.sortOptions.az}</option>
    </select>
  </fieldset>
);
