import { useEffect, useMemo, useState, useRef } from "react";
import axios from "axios";
import { movieData, trailers, fallbackShows } from "../data/movieData";
import { translations } from "../locales";

const stripHtml = (value) => value?.replace(/<[^>]*>/g, "") || "-";

function Home({ theme, language, activePage, onNavigate }) {
  const isDark = theme === "dark";
  const text = translations[language];
  const getGenreLabel = (genre) => text.genres[genre] || genre;

  const [apiItems, setApiItems] = useState([]);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState(false);
  const [apiFetched, setApiFetched] = useState(false);
  const [search, setSearch] = useState("");
  const [activeGenre, setActiveGenre] = useState("All");
  const [sortType, setSortType] = useState("ratingDesc");
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [lastSearch, setLastSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [recentSearches, setRecentSearches] = useState(() =>
    JSON.parse(localStorage.getItem("recent-searches") || "[]"),
  );
  const [watchlist, setWatchlist] = useState(() =>
    JSON.parse(localStorage.getItem("movie-watchlist") || "[]"),
  );

  const heroRef = useRef(null);
  const [scrollY, setScrollY] = useState(0);
  const [pageTransition, setPageTransition] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(true);

  useEffect(() => {
    localStorage.setItem("recent-searches", JSON.stringify(recentSearches));
    localStorage.setItem("movie-watchlist", JSON.stringify(watchlist));
  }, [recentSearches, watchlist]);

  useEffect(() => {
    setCurrentPage(1);
  }, [lastSearch, activeGenre, sortType, activePage]);

  useEffect(() => {
    const timer = setTimeout(() => setIsRefreshing(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  const toggleWatchlist = (id) => {
    setWatchlist((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 50);
  };

  const filteredMovies = useMemo(() => {
    let base = movieData.filter((m) => {
      const matchSearch = m.name
        .toLowerCase()
        .includes(lastSearch.toLowerCase());
      const matchGenre =
        activeGenre === "All" || m.genres.includes(activeGenre);
      const matchWatch = activePage !== "watchlist" || watchlist.includes(m.id);
      return matchSearch && matchGenre && matchWatch;
    });

    return [...base].sort((a, b) => {
      if (sortType === "ratingDesc") return b.rating.average - a.rating.average;
      if (sortType === "yearDesc") return b.year - a.year;
      if (sortType === "az") return a.name.localeCompare(b.name);
      return 0;
    });
  }, [lastSearch, activeGenre, sortType, activePage, watchlist]);

  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.ceil(filteredMovies.length / ITEMS_PER_PAGE);
  const paginatedMovies = filteredMovies.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  return (
    <>
      {isRefreshing && (
        <div
          className={`fixed inset-0 z-[200] flex flex-col items-center justify-center ${isDark ? "bg-[#050505]" : "bg-[#f3f4f6]"}`}
        >
          <h1 className="bg-gradient-to-r from-red-500 via-orange-400 to-yellow-300 bg-clip-text text-6xl font-extrabold text-transparent animate-pulse">
            MovieVerse
          </h1>
        </div>
      )}

      <main
        className={`min-h-screen ${isDark ? "bg-[#050505] text-white" : "bg-[#f3f4f6] text-slate-950"}`}
      >
        {(activePage === "movies" || activePage === "watchlist") && (
          <section className="mx-auto max-w-7xl px-5 pt-28 pb-14">
            <h1 className="mb-8 text-6xl font-extrabold">
              {activePage === "watchlist" ? "Watchlist" : text.popularThisWeek}
            </h1>

            <div
              className={`mb-10 rounded-3xl border p-5 ${isDark ? "border-white/10 bg-gray-900" : "border-slate-200 bg-white"}`}
            >
              <div className="flex flex-col md:flex-row justify-between gap-6">
                <input
                  className={`w-full rounded-full border px-5 py-2 ${isDark ? "bg-black/50 border-white/10" : "bg-slate-100 border-slate-200"}`}
                  placeholder={text.searchPlaceholder}
                  onChange={(e) => setLastSearch(e.target.value)}
                />
                <select
                  value={sortType}
                  onChange={(e) => setSortType(e.target.value)}
                  className={`rounded-full px-5 py-2 ${isDark ? "bg-black/50" : "bg-slate-100"}`}
                >
                  <option value="ratingDesc">
                    {text.sortOptions.ratingDesc}
                  </option>
                  <option value="yearDesc">{text.sortOptions.yearDesc}</option>
                  <option value="az">{text.sortOptions.az}</option>
                </select>
              </div>
            </div>

            {paginatedMovies.length > 0 ? (
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {paginatedMovies.map((m) => (
                  <MovieCard
                    key={m.id}
                    movie={m}
                    text={text}
                    isDark={isDark}
                    onSelect={setSelectedMovie}
                    isWatchlisted={watchlist.includes(m.id)}
                    onToggleWatchlist={toggleWatchlist}
                  />
                ))}
              </div>
            ) : (
              <p className="text-center py-20">{text.notFound}</p>
            )}

            {totalPages > 1 && (
              <div className="mt-12 flex justify-center gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => handlePageChange(currentPage - 1)}
                  className="px-4 py-2 rounded-xl bg-red-500 text-white disabled:opacity-30"
                >
                  {text.pagination.prev}
                </button>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => handlePageChange(currentPage + 1)}
                  className="px-4 py-2 rounded-xl bg-red-500 text-white disabled:opacity-30"
                >
                  {text.pagination.next}
                </button>
              </div>
            )}
          </section>
        )}
      </main>

      {selectedMovie && (
        <div
          onClick={() => setSelectedMovie(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md"
        >
          <article
            onClick={(e) => e.stopPropagation()}
            className={`relative w-[90vw] max-w-4xl max-h-[85vh] overflow-y-auto rounded-3xl p-8 ${isDark ? "bg-gray-900" : "bg-white"}`}
          >
            <div className="absolute inset-0 z-[-1] overflow-hidden opacity-30">
              <img
                src={selectedMovie.image.original}
                className="h-full w-full object-cover scale-150 blur-[80px]"
              />
            </div>
            <h2 className="text-4xl font-bold mb-4">{selectedMovie.name}</h2>
            <p className="mb-6">{text.summaries[selectedMovie.name]}</p>
            <iframe
              className="w-full h-[400px] rounded-2xl"
              src={trailers[selectedMovie.name]}
            />
          </article>
        </div>
      )}
    </>
  );
}

function MovieCard({
  movie,
  text,
  isDark,
  onSelect,
  isWatchlisted,
  onToggleWatchlist,
}) {
  return (
    <article
      className={`rounded-3xl border p-4 ${isDark ? "border-white/10 bg-gray-900" : "border-slate-200"}`}
    >
      <img
        src={movie.image.medium}
        className="h-64 w-full object-cover rounded-2xl mb-4"
      />
      <div className="flex justify-between items-center mb-2">
        <h3 className="font-bold text-lg truncate">{movie.name}</h3>
        <button
          onClick={() => onToggleWatchlist(movie.id)}
          className="text-2xl"
        >
          {isWatchlisted ? "❤️" : "🤍"}
        </button>
      </div>
      <p className="text-red-500 font-bold mb-4">
        {movie.year} • ⭐ {movie.rating.average}
      </p>
      <button
        onClick={() => onSelect(movie)}
        className="w-full py-2 bg-red-500 rounded-xl text-white font-bold"
      >
        {text.watchDetail}
      </button>
    </article>
  );
}

export default Home;
