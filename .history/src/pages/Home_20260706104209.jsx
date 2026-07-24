  import { useEffect, useMemo, useState, useRef } from "react";
  import axios from "axios";
  import { movieData, trailers, fallbackShows } from "../data/movieData";
  import { translations } from "../locales";
  import { movieApi, API_BASE_URL } from "../services/movieApi";

  const stripHtml = (value) => value?.replace(/<[^>]*>/g, "") || "-";
  const emptyMovieForm = {
    name: "",
    badge: "New",
    imageMedium: "",
    imageOriginal: "",
    ratingAverage: "8.0",
    genres: "",
    summary: "",
    trailer: "",
  };

  function Home({ theme, language, activePage, currentUser, onNavigate }) {
    const isDark = theme === "dark";
    const text = translations[language];
    const getGenreLabel = (genre) => text.genres[genre] || genre;

    const [apiItems, setApiItems] = useState([]);
    const [apiLoading, setApiLoading] = useState(false);
    const [apiError, setApiError] = useState(false);
    const [apiFetched, setApiFetched] = useState(false);
    const [movies, setMovies] = useState(movieData);
    const [databaseStatus, setDatabaseStatus] = useState("fallback");
    const [adminForm, setAdminForm] = useState(emptyMovieForm);
    const [editingMovieId, setEditingMovieId] = useState(null);
    const [adminMessage, setAdminMessage] = useState("");
    const [adminBusy, setAdminBusy] = useState(false);
    const [search, setSearch] = useState("");
    const [activeGenre, setActiveGenre] = useState("All");
    const [onlyHighRated, setOnlyHighRated] = useState(false);
    const [selectedMovie, setSelectedMovie] = useState(null);
    const [searchClose, setClosingSearch] = useState(false);
    const [showSearchModal, setShowSearchModal] = useState(false);
    const [lastSearch, setLastSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [recentSearches, setRecentSearches] = useState(() => {
      const saved = localStorage.getItem("recent-searches");
      return saved ? JSON.parse(saved) : [];
    });

    const heroRef = useRef(null);
    const [scrollY, setScrollY] = useState(0);
    const [pageTransition, setPageTransition] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(true);

    useEffect(() => {
      if ("scrollRestoration" in history) {
        history.scrollRestoration = "manual";
      }

      window.scrollTo(0, 0);

      const timer = setTimeout(() => {
        setIsRefreshing(false);
      }, 1200);

      return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
      if (showSearchModal) {
        document.body.style.overflow = "hidden";
      } else {
        document.body.style.overflow = "unset";
      }
      return () => {
        document.body.style.overflow = "unset";
      };
    }, [showSearchModal]);

    const loadMovies = async () => {
      try {
        const databaseMovies = await movieApi.getMovies();
        setMovies(databaseMovies.length ? databaseMovies : movieData);
        setDatabaseStatus("connected");
      } catch {
        setMovies(movieData);
        setDatabaseStatus("fallback");
      }
    };

    useEffect(() => {
      let isMounted = true;

      const fetchMovies = async () => {
        try {
          const databaseMovies = await movieApi.getMovies();
          if (!isMounted) return;
          setMovies(databaseMovies.length ? databaseMovies : movieData);
          setDatabaseStatus("connected");
        } catch {
          if (!isMounted) return;
          setMovies(movieData);
          setDatabaseStatus("fallback");
        }
      };

      fetchMovies();

      return () => {
        isMounted = false;
      };
    }, []);

    useEffect(() => {
      if (activePage !== "api" || apiFetched) return;

      let isMounted = true;

      const fetchApiData = async () => {
        setApiLoading(true);

        try {
          const minimumLoadingTime = new Promise((resolve) =>
            setTimeout(resolve, 1200),
          );

          const [response] = await Promise.all([
            axios.get("https://api.tvmaze.com/shows?page=1"),
            minimumLoadingTime,
          ]);

          if (isMounted) {
            setApiItems(response.data.slice(0, 10));
            setApiError(false);
          }
        } catch {
          if (isMounted) {
            setApiItems(fallbackShows);
            setApiError(true);
          }
        } finally {
          if (isMounted) {
            setApiLoading(false);
            setApiFetched(true);
          }
        }
      };

      fetchApiData();

      return () => {
        isMounted = false;
      };
    }, [activePage, apiFetched]);

    useEffect(() => {
      localStorage.setItem("recent-searches", JSON.stringify(recentSearches));
    }, [recentSearches]);

    const handleSearchChange = (value) => {
      setSearch(value);
    };

    const commitSearch = (value) => {
      const cleaned = value.trim();
      if (!cleaned) return;

      setLastSearch(cleaned);
      setCurrentPage(1);
      setSearch(cleaned);

      setRecentSearches((prev) => {
        const updated = [
          cleaned,
          ...prev.filter((i) => i.toLowerCase() !== cleaned.toLowerCase()),
        ];
        return updated.slice(0, 5);
      });
    };

    const handleNavigate = (page) => {
      setPageTransition(true);

      setTimeout(() => {
        onNavigate(page);
        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });

        setTimeout(() => {
          setPageTransition(false);
        }, 80);
      }, 250);
    };

    const handlePageChange = (newPage) => {
      setCurrentPage(newPage);
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }, 50);
    };

    const handleAdminInput = (field, value) => {
      setAdminForm((current) => ({ ...current, [field]: value }));
    };

    const resetAdminForm = () => {
      setAdminForm(emptyMovieForm);
      setEditingMovieId(null);
    };

    const handleEditMovie = (movie) => {
      setEditingMovieId(movie.id);
      setAdminForm({
        name: movie.name,
        badge: movie.badge,
        imageMedium: movie.image.medium,
        imageOriginal: movie.image.original,
        ratingAverage: String(movie.rating.average),
        genres: movie.genres.join(", "),
        summary: movie.summary || text.summaries[movie.name] || "",
        trailer: movie.trailer || trailers[movie.name] || "",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleSubmitMovie = async (event) => {
      event.preventDefault();
      setAdminBusy(true);
      setAdminMessage("");

      try {
        if (editingMovieId) {
          await movieApi.updateMovie(editingMovieId, adminForm);
          setAdminMessage("Film berhasil diperbarui di database.");
        } else {
          await movieApi.createMovie(adminForm);
          setAdminMessage("Film berhasil ditambahkan ke database.");
        }

        await loadMovies();
        resetAdminForm();
        setDatabaseStatus("connected");
      } catch (error) {
        setAdminMessage(
          error.response?.data?.message ||
            "Gagal menyimpan. Pastikan PHP server dan MySQL sudah berjalan.",
        );
      } finally {
        setAdminBusy(false);
      }
    };

    const handleDeleteMovie = async (movieId) => {
      const confirmed = window.confirm("Hapus film ini dari database?");
      if (!confirmed) return;

      setAdminBusy(true);
      setAdminMessage("");

      try {
        await movieApi.deleteMovie(movieId);
        await loadMovies();
        if (editingMovieId === movieId) resetAdminForm();
        setAdminMessage("Film berhasil dihapus dari database.");
      } catch (error) {
        setAdminMessage(
          error.response?.data?.message ||
            "Gagal menghapus. Data fallback bawaan tidak bisa dihapus dari database.",
        );
      } finally {
        setAdminBusy(false);
      }
    };

    useEffect(() => {
      const handleScroll = () => {
        setScrollY(window.scrollY);
      };
      window.addEventListener("scroll", handleScroll);
      return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const genres = useMemo(
      () => ["All", ...new Set(movies.flatMap((movie) => movie.genres))],
      [movies],
    );

    const featuredMovie = movies[0] || movieData[0];

    const topRatedMovies = useMemo(
      () =>
        [...movies]
          .sort((first, second) => second.rating.average - first.rating.average)
          .slice(0, 10),
      [movies],
    );

    const blockbusterMovies = useMemo(
      () =>
        [...movies]
          .filter((movie) =>
            ["Blockbuster", "Action Hit", "Epic", "Fan Favorite"].includes(
              movie.badge,
            ),
          )
          .slice(0, 10),
      [movies],
    );

    const newArrivals = useMemo(
      () =>
        [...movies]
          .filter((movie) => ["New", "Trending"].includes(movie.badge))
          .slice(0, 10),
      [movies],
    );

    const homeCategories = [
      { id: "topRated", title: text.categoryTopRated, data: topRatedMovies },
      {
        id: "blockbuster",
        title: text.categoryBlockbuster,
        data: blockbusterMovies,
      },
      { id: "newArrivals", title: text.categoryNew, data: newArrivals },
    ];

    const closeSearchModal = () => {
      setClosingSearch(true);

      setTimeout(() => {
        setShowSearchModal(false);
        setClosingSearch(false);
      }, 200);
    };

    const filteredMovies = movies.filter((movie) => {
      const matchesSearch = movie.name
        .toLowerCase()
        .includes(lastSearch.toLowerCase());
      const matchesGenre =
        activeGenre === "All" || movie.genres.includes(activeGenre);
      const matchesRating = !onlyHighRated || movie.rating.average >= 8.7;

      return matchesSearch && matchesGenre && matchesRating;
    });

    const ITEMS_PER_PAGE = 10;
    const totalPages = Math.ceil(filteredMovies.length / ITEMS_PER_PAGE);
    const paginatedMovies = filteredMovies.slice(
      (currentPage - 1) * ITEMS_PER_PAGE,
      currentPage * ITEMS_PER_PAGE,
    );

    const searchResults = movies.filter((movie) =>
      movie.name.toLowerCase().includes(search.toLowerCase()),
    );

    const pageBackground = isDark
      ? "bg-[#050505] text-white"
      : "bg-[#f3f4f6] text-slate-950";
    const cardClass = isDark
      ? "border-white/10 bg-gray-900"
      : "border-slate-200 bg-transparent";
    const mutedText = isDark ? "text-gray-300" : "text-slate-600";
    const subtleText = isDark ? "text-gray-400" : "text-slate-500";

    return (
      <>
        {isRefreshing && (
          <div
            className={`fixed inset-0 z-[200] flex flex-col items-center justify-center transition-opacity duration-300 ${
              isDark ? "bg-[#050505]" : "bg-[#f3f4f6]"
            }`}
          >
            <div className="animate-pulse flex flex-col items-center">
              <h1 className="bg-gradient-to-r from-red-500 via-orange-400 to-yellow-300 bg-clip-text text-4xl font-extrabold text-transparent md:text-6xl">
                MovieVerse
              </h1>
              <p
                className={`mt-4 text-sm font-bold tracking-widest ${
                  isDark ? "text-gray-400" : "text-slate-500"
                }`}
              >
                LOADING...
              </p>
            </div>
          </div>
        )}

        <main
          className={`
            min-h-screen overflow-hidden
            transition-transform transition-opacity duration-500 ease-[cubic-bezier(.22,1,.36,1)]
            ${
              pageTransition || isRefreshing
                ? "scale-[0.985] translate-y-4 opacity-0"
                : "scale-100 translate-y-0 opacity-100"
            }
            ${pageBackground}
          `}
        >
          <div className="fixed inset-0 -z-10 overflow-hidden">
            <div className="absolute left-0 top-0 h-[360px] w-[360px] rounded-full bg-red-500/20 blur-3xl"></div>
            <div className="absolute bottom-0 right-0 h-[360px] w-[360px] rounded-full bg-yellow-500/20 blur-3xl"></div>
          </div>

          {activePage === "home" && (
            <section className="mx-auto max-w-7xl px-5 pb-14 pt-0">
              <div
                ref={heroRef}
                className={`
                  relative
                  min-h-[720px]
                  overflow-hidden
                  rounded-b-[2.5rem]
                  border
                  shadow-2xl
                  transition-transform transition-opacity
                  duration-500
                  ${isDark ? "border-white/10 bg-black" : "border-slate-200 bg-white"}
                `}
              >
                <div
                  className="absolute inset-0 scale-110"
                  style={{
                    transform: `translateY(${scrollY * 0.35}px) scale(1.12)`,
                    transition: "transform .1s linear",
                  }}
                >
                  <img
                    src={featuredMovie.image.original}
                    alt={featuredMovie.name}
                    className="
                      h-full
                      w-full
                      animate-[heroZoom_18s_ease-in-out_infinite_alternate]
                      object-cover
                      opacity-70
                    "
                  />
                </div>

                <div
                  className={`
                    absolute inset-0
                    ${
                      isDark
                        ? "bg-gradient-to-r from-black via-black/80 to-black/20"
                        : "bg-gradient-to-r from-white via-white/70 to-white/10"
                    }
                  `}
                ></div>

                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>

                <div
                  className="
                    absolute
                    -left-20
                    top-10
                    h-[320px]
                    w-[320px]
                    rounded-full
                    bg-red-500/20
                    blur-3xl
                  "
                ></div>

                <div
                  className="
                    absolute
                    bottom-0
                    right-0
                    h-[320px]
                    w-[320px]
                    rounded-full
                    bg-yellow-500/20
                    blur-3xl
                  "
                ></div>

                <div className="relative z-10 flex min-h-[720px] max-w-3xl flex-col justify-end px-6 py-14 md:px-14">
                  <span
                    className="
                      mb-5
                      w-fit
                      rounded-full
                      border
                      border-yellow-400/30
                      bg-yellow-400/10
                      px-5
                      py-2
                      text-xs
                      font-extrabold
                      uppercase
                      tracking-[0.25em]
                      text-yellow-300
                      backdrop-blur-xl
                    "
                  >
                    {text.featured}
                  </span>

                  <h1
                    className={`
                      mb-5
                      text-5xl
                      font-black
                      leading-none
                      tracking-tight
                      drop-shadow-2xl
                      md:text-8xl
                      ${isDark ? "text-white" : "text-slate-950"}
                    `}
                  >
                    {featuredMovie.name}
                  </h1>

                  <div className="mb-6 flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-yellow-400 px-5 py-2 text-sm font-extrabold text-black shadow-xl">
                      {text.rating} {featuredMovie.rating.average}
                    </span>

                    {featuredMovie.genres.map((genre) => (
                      <span
                        key={genre}
                        className={`
                          rounded-full
                          px-5
                          py-2
                          text-sm
                          font-semibold
                          backdrop-blur-xl
                          ${isDark ? "bg-white/10 text-white" : "bg-black/10 text-slate-900"}
                        `}
                      >
                        {getGenreLabel(genre)}
                      </span>
                    ))}
                  </div>

                  <p
                    className={`
                      mb-8
                      max-w-2xl
                      text-base
                      leading-relaxed
                      md:text-xl
                      ${isDark ? "text-gray-200" : "text-slate-700"}
                    `}
                  >
                    {text.summaries[featuredMovie.name]}
                  </p>

                  <div className="flex flex-wrap gap-4">
                    <button
                      type="button"
                      onClick={() => setSelectedMovie(featuredMovie)}
                      className="
                        rounded-full
                        bg-gradient-to-r
                        from-red-500
                        via-orange-500
                        to-yellow-400
                        px-8
                        py-4
                        text-sm
                        font-extrabold
                        text-white
                        shadow-2xl
                        shadow-red-500/30
                        transition-transform transition-opacity
                        duration-300
                        hover:scale-110
                        hover:shadow-red-500/50
                      "
                    >
                      {text.watchTrailer}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleNavigate("movies")}
                      className={`
                        rounded-full
                        border
                        px-8
                        py-4
                        text-sm
                        font-bold
                        backdrop-blur-xl
                        transition-transform transition-opacity
                        duration-300
                        hover:scale-105
                        ${
                          isDark
                            ? "border-white/20 bg-white/10 text-white hover:bg-white/20"
                            : "border-slate-300 bg-white/70 text-slate-900 hover:bg-white"
                        }
                      `}
                    >
                      {text.openMovies}
                    </button>
                  </div>
                </div>
              </div>

              <div className="py-14 text-center">
                <h2 className="mb-4 bg-gradient-to-r from-red-500 via-yellow-400 to-orange-500 bg-clip-text text-4xl font-extrabold text-transparent md:text-6xl">
                  MovieVerse
                </h2>

                <p
                  className={`mx-auto max-w-3xl text-lg leading-relaxed md:text-xl ${mutedText}`}
                >
                  {text.heroDescription}
                </p>
              </div>

              <div className="mb-12 grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
                <InfoCard
                  value="50+"
                  label={text.totalMovies}
                  color="text-yellow-400"
                  className={cardClass}
                />
                <InfoCard
                  value="HD"
                  label={text.officialTrailer}
                  color="text-red-400"
                  className={cardClass}
                />
                <InfoCard
                  value={text.freeShort}
                  label={text.freeAccess}
                  color="text-green-400"
                  className={cardClass}
                />
              </div>

              <div className="flex flex-col gap-16">
                {homeCategories.map((category) => (
                  <div key={category.id}>
                    <div className="mb-8 flex items-center gap-4">
                      <div className="h-8 w-2 rounded-full bg-red-500"></div>
                      <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">
                        {category.title}
                      </h2>
                    </div>

                    <>
                      <div className="hidden gap-8 md:grid lg:grid-cols-3 xl:grid-cols-5">
                        {category.data.map((movie) => (
                          <MovieCard
                            key={movie.id}
                            movie={movie}
                            text={text}
                            isDark={isDark}
                            getGenreLabel={getGenreLabel}
                            onSelect={setSelectedMovie}
                            compact
                          />
                        ))}
                      </div>

                      <MobileCarousel
                        movies={category.data}
                        text={text}
                        isDark={isDark}
                        getGenreLabel={getGenreLabel}
                        onSelect={setSelectedMovie}
                      />
                    </>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activePage === "movies" && (
            <section className="mx-auto max-w-7xl px-5 pb-14 pt-28">
              <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div>
                  <p
                    className={`mb-2 text-sm font-bold uppercase tracking-[0.25em] ${isDark ? "text-red-300" : "text-red-500"}`}
                  >
                    {text.explore}
                  </p>
                  <h1 className="text-4xl font-extrabold md:text-6xl">
                    {text.popularThisWeek}
                  </h1>
                </div>

                <p className={`text-sm font-semibold ${subtleText}`}>
                  {filteredMovies.length} {text.movieFound}
                </p>
              </div>

              <form
                className={`mb-10 rounded-3xl border p-5 shadow-2xl backdrop-blur-xl ${cardClass}`}
              >
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                        setShowSearchModal(true);
                    }}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      isDark
                        ? "border-white/10 bg-black/25 text-gray-400"
                        : "border-slate-200 bg-white text-slate-500"
                    }`}
                  >
                    {lastSearch || text.searchPlaceholder}
                  </button>

                  {lastSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setLastSearch("");
                        setCurrentPage(1);
                      }}
                      className={`absolute right-4 top-1/2 -translate-y-1/2 text-lg font-bold transition ${
                        isDark
                          ? "text-gray-400 hover:text-white"
                          : "text-slate-400 hover:text-slate-950"
                      }`}
                    >
                      ✕
                    </button>
                  )}
                </div>

                <fieldset className="mt-5">
                  <legend className={`mb-3 text-sm font-bold ${subtleText}`}>
                    {text.genreFilter}
                  </legend>
                  <div className="flex flex-wrap gap-3">
                    {genres.map((genre) => (
                      <label
                        key={genre}
                        className={`cursor-pointer rounded-full border px-5 py-2 text-sm font-bold transition ${
                          activeGenre === genre
                            ? "border-red-400 bg-red-500 text-white shadow-lg shadow-red-500/25"
                            : isDark
                              ? "border-white/10 bg-white/10 text-gray-300 hover:border-yellow-400/60 hover:text-yellow-200"
                              : "border-slate-200 bg-white text-slate-700 hover:border-red-300 hover:text-red-500"
                        }`}
                      >
                        <input
                          type="radio"
                          name="genre"
                          value={genre}
                          checked={activeGenre === genre}
                          onChange={() => {
                            setActiveGenre(genre);
                            setCurrentPage(1);
                          }}
                          className="sr-only"
                        />
                        {genre === "All" ? text.genreAll : getGenreLabel(genre)}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <label
                  className={`mt-5 flex w-fit cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-bold transition ${
                    onlyHighRated
                      ? "border-yellow-400 bg-yellow-400 text-black"
                      : isDark
                        ? "border-white/10 bg-white/10 text-gray-300 hover:bg-white/15"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={onlyHighRated}
                    onChange={(event) => {
                      setOnlyHighRated(event.target.checked);
                      setCurrentPage(1);
                    }}
                    className="h-4 w-4 accent-red-500"
                  />
                  {text.highRated}
                </label>
              </form>

              {paginatedMovies.length === 0 ? (
                <div className="py-20 text-center">
                  <h2 className="mb-4 text-4xl font-bold text-red-400">
                    {text.notFound}
                  </h2>
                  <p className={subtleText}>{text.notFoundHelp}</p>
                </div>
              ) : (
                <>
                  <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                    {paginatedMovies.map((movie) => (
                      <MovieCard
                        key={movie.id}
                        movie={movie}
                        text={text}
                        isDark={isDark}
                        getGenreLabel={getGenreLabel}
                        onSelect={setSelectedMovie}
                      />
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <div className="mt-12 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handlePageChange(Math.max(1, currentPage - 1))
                        }
                        disabled={currentPage === 1}
                        className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                          currentPage === 1
                            ? "cursor-not-allowed opacity-50"
                            : isDark
                              ? "bg-white/10 text-white hover:bg-white/20"
                              : "bg-slate-200 text-slate-800 hover:bg-slate-300"
                        }`}
                      >
                        {text.pagination.prev}
                      </button>

                      {Array.from({ length: totalPages }).map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handlePageChange(i + 1)}
                          className={`flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold transition ${
                            currentPage === i + 1
                              ? "bg-red-500 text-white shadow-lg shadow-red-500/30"
                              : isDark
                                ? "bg-white/10 text-gray-300 hover:bg-white/20 hover:text-white"
                                : "bg-slate-200 text-slate-700 hover:bg-slate-300 hover:text-slate-900"
                          }`}
                        >
                          {i + 1}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() =>
                          handlePageChange(Math.min(totalPages, currentPage + 1))
                        }
                        disabled={currentPage === totalPages}
                        className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                          currentPage === totalPages
                            ? "cursor-not-allowed opacity-50"
                            : isDark
                              ? "bg-white/10 text-white hover:bg-white/20"
                              : "bg-slate-200 text-slate-800 hover:bg-slate-300"
                        }`}
                      >
                        {text.pagination.next}
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {activePage === "api" && (
            <section className="mx-auto max-w-7xl px-5 pb-14 pt-28">
              <div className="mb-8">
                <p
                  className={`mb-2 text-sm font-bold uppercase tracking-[0.25em] ${isDark ? "text-red-300" : "text-red-500"}`}
                >
                  {text.apiEyebrow}
                </p>
                <h1 className="mb-4 text-4xl font-extrabold md:text-6xl">
                  {text.apiTitle}
                </h1>
                <p className={`max-w-3xl text-lg leading-relaxed ${mutedText}`}>
                  {text.apiDescription}
                </p>
              </div>

              <div
                className={`mb-8 rounded-3xl border p-6 shadow-2xl backdrop-blur-xl ${cardClass}`}
              >
                <p
                  className={`text-sm font-bold uppercase tracking-[0.2em] ${subtleText}`}
                >
                  {text.apiSource}
                </p>
                <p className="mt-2 font-mono text-sm">
                  https://api.tvmaze.com/shows?page=1
                </p>
              </div>

              {apiLoading ? (
                <div className="grid gap-6 md:grid-cols-2">
                  {Array.from({ length: 10 }).map((_, index) => (
                    <div
                      key={index}
                      className={`rounded-3xl border p-6 shadow-xl ${cardClass}`}
                    >
                      <div
                        className={`mb-4 h-5 w-24 animate-pulse rounded-full ${isDark ? "bg-white/10" : "bg-slate-200"}`}
                      ></div>
                      <div
                        className={`mb-3 h-6 animate-pulse rounded-full ${isDark ? "bg-white/10" : "bg-slate-200"}`}
                      ></div>
                      <div
                        className={`h-4 w-4/5 animate-pulse rounded-full ${isDark ? "bg-white/10" : "bg-slate-200"}`}
                      ></div>
                    </div>
                  ))}
                  <p
                    className={`text-center font-semibold md:col-span-2 ${subtleText}`}
                  >
                    {text.apiLoading}
                  </p>
                </div>
              ) : (
                <>
                  {apiError && (
                    <div className="mb-6 rounded-2xl border border-yellow-400/30 bg-yellow-400/10 p-4 text-sm font-semibold text-yellow-500">
                      {text.apiError}
                    </div>
                  )}

                  <div className="grid gap-6 md:grid-cols-2">
                    {apiItems.map((show) => (
                      <article
                        key={show.id}
                        className={`rounded-3xl border p-6 shadow-xl transition hover:-translate-y-1 hover:shadow-red-500/20 ${cardClass}`}
                      >
                        <div className="mb-4 flex flex-wrap items-center gap-2">
                          <span className="inline-flex rounded-full bg-red-500 px-3 py-1 text-xs font-bold text-white">
                            TVMaze #{show.id}
                          </span>
                          <span className="inline-flex rounded-full bg-yellow-400 px-3 py-1 text-xs font-bold text-black">
                            {show.rating?.average
                              ? `${text.rating} ${show.rating.average}`
                              : text.apiNoRating}
                          </span>
                        </div>

                        <h2 className="mb-3 text-xl font-extrabold">
                          {show.name}
                        </h2>

                        <div className={`mb-4 grid gap-2 text-sm ${mutedText}`}>
                          <p>
                            <span className="font-bold">{text.apiLanguage}:</span>{" "}
                            {show.language || "-"}
                          </p>
                          <p>
                            <span className="font-bold">
                              {text.apiPremiered}:
                            </span>{" "}
                            {show.premiered || "-"}
                          </p>
                          <p>
                            <span className="font-bold">{text.apiGenres}:</span>{" "}
                            {show.genres?.length ? show.genres.join(", ") : "-"}
                          </p>
                        </div>

                        <p
                          className={`line-clamp-3 leading-relaxed ${mutedText}`}
                        >
                          {stripHtml(show.summary)}
                        </p>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </section>
          )}

          {activePage === "admin" && currentUser?.role === "admin" && (
            <AdminPanel
              adminBusy={adminBusy}
              adminForm={adminForm}
              adminMessage={adminMessage}
              cardClass={cardClass}
              databaseStatus={databaseStatus}
              editingMovieId={editingMovieId}
              isDark={isDark}
              movies={movies}
              mutedText={mutedText}
              subtleText={subtleText}
              onCancelEdit={resetAdminForm}
              onDeleteMovie={handleDeleteMovie}
              onEditMovie={handleEditMovie}
              onInput={handleAdminInput}
              onSubmit={handleSubmitMovie}
            />
          )}

          <footer
            className={`mt-16 border-t ${isDark ? "border-white/10" : "border-slate-200"}`}
          >
            <div className="mx-auto max-w-7xl px-5 py-10 text-center">
              <h2 className="mb-3 bg-gradient-to-r from-red-500 to-yellow-400 bg-clip-text text-3xl font-bold text-transparent">
                MovieVerse
              </h2>

              <p className={`mb-4 ${mutedText}`}>{text.footerTech}</p>

              <p className={`text-sm ${subtleText}`}>{text.footerRights}</p>
            </div>
          </footer>
        </main>

        {selectedMovie && (
          <MovieModal
            movie={selectedMovie}
            text={text}
            isDark={isDark}
            getGenreLabel={getGenreLabel}
            onClose={() => setSelectedMovie(null)}
          />
        )}

        {showSearchModal && (
          <div
            onClick={closeSearchModal}
            className={`fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-md ${
              searchClose
                ? "animate-[fadeOutDown_.2s_ease_forwards]"
                : "animate-[fadeIn_.25s_ease]"
            }`}
          >
            <div
              onClick={(event) => event.stopPropagation()}
              className={`flex max-h-[85vh] w-[92%] max-w-2xl flex-col rounded-3xl border p-6 shadow-2xl backdrop-blur-2xl transition-transform transition-opacity ${
                isDark
                  ? "border-white/10 bg-gray-900/80"
                  : "border-white/40 bg-white/70"
              }`}
            >
              <div className="relative shrink-0">
                <input
                  autoFocus
                  type="text"
                  placeholder={text.searchPlaceholder}
                  value={search}
                  onChange={(event) => handleSearchChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      commitSearch(search);
                      closeSearchModal();
                    }
                  }}
                  className={`w-full rounded-2xl border p-4 pr-12 outline-none focus:ring-2 focus:ring-red-500 ${
                    isDark
                      ? "border-white/10 bg-black/20 text-white placeholder:text-gray-400"
                      : "border-slate-200 bg-white text-slate-950 placeholder:text-slate-500"
                  }`}
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className={`absolute right-4 top-1/2 -translate-y-1/2 text-lg font-bold transition ${
                      isDark
                        ? "text-gray-400 hover:text-white"
                        : "text-slate-400 hover:text-black"
                    }`}
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="mt-6 flex-1 overflow-y-auto pr-2 scrollbar-hide">
                {search.trim() && (
                  <div>
                    <p
                      className={`mb-4 text-sm font-bold ${
                        isDark ? "text-gray-300" : "text-slate-600"
                      }`}
                    >
                      Search Results
                    </p>

                    {searchResults.length > 0 ? (
                      <div className="space-y-3">
                        {searchResults.slice(0, 5).map((movie) => (
                          <button
                            key={movie.id}
                            type="button"
                            onClick={() => {
                              setSelectedMovie(movie);
                              commitSearch(search);
                              closeSearchModal();
                            }}
                            className={`flex w-full items-center gap-4 rounded-2xl p-3 text-left transition hover:scale-[1.01] ${
                              isDark
                                ? "bg-white/5 hover:bg-white/10"
                                : "bg-slate-100 hover:bg-slate-200"
                            }`}
                          >
                            <img
                              src={movie.image.medium}
                              alt={movie.name}
                              className="h-16 w-12 rounded-lg object-cover"
                            />

                            <div className="flex-1 overflow-hidden">
                              <h3 className="truncate font-bold">{movie.name}</h3>

                              <p
                                className={`mt-1 text-sm ${
                                  isDark ? "text-gray-400" : "text-slate-500"
                                }`}
                              >
                                ⭐ {movie.rating.average} •{" "}
                                {movie.genres.join(", ")}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div
                        className={`rounded-2xl p-4 text-sm ${
                          isDark
                            ? "bg-white/5 text-gray-400"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        No movies found.
                      </div>
                    )}
                  </div>
                )}

                {recentSearches.length > 0 && (
                  <div className={search.trim() ? "mt-5" : ""}>
                    <div className="mb-3 flex items-center justify-between">
                      <p
                        className={`text-sm font-bold ${
                          isDark ? "text-gray-300" : "text-slate-600"
                        }`}
                      >
                        Recent Searches
                      </p>

                      <button
                        type="button"
                        onClick={() => setRecentSearches([])}
                        className={`text-xs font-semibold transition ${
                          isDark
                            ? "text-red-300 hover:text-red-200"
                            : "text-red-500 hover:text-red-600"
                        }`}
                      >
                        Clear All
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      {recentSearches.map((item, index) => (
                        <button
                          key={index}
                          type="button"
                          onClick={() => setSearch(item)}
                          className={`rounded-full px-4 py-2 text-sm transition hover:scale-105 ${
                            isDark
                              ? "bg-white/10 text-white hover:bg-red-500"
                              : "bg-slate-200 text-slate-800 hover:bg-red-500 hover:text-white"
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  function InfoCard({ value, label, color, className }) {
    return (
      <article
        className={`rounded-3xl border p-6 shadow-2xl backdrop-blur-xl transition hover:scale-105 ${className}`}
      >
        <h3 className={`mb-2 text-4xl font-bold ${color}`}>{value}</h3>
        <p>{label}</p>
      </article>
    );
  }

  function AdminPanel({
    adminBusy,
    adminForm,
    adminMessage,
    cardClass,
    databaseStatus,
    editingMovieId,
    isDark,
    movies,
    mutedText,
    subtleText,
    onCancelEdit,
    onDeleteMovie,
    onEditMovie,
    onInput,
    onSubmit,
  }) {
    const inputClass = `rounded-2xl border px-4 py-3 outline-none transition focus:ring-2 focus:ring-red-500 ${
      isDark
        ? "border-white/10 bg-black/25 text-white placeholder:text-gray-500"
        : "border-slate-200 bg-white text-slate-950 placeholder:text-slate-400"
    }`;

    return (
      <section className="mx-auto max-w-7xl px-5 pb-14 pt-28">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p
              className={`mb-2 text-sm font-bold uppercase tracking-[0.25em] ${
                isDark ? "text-red-300" : "text-red-500"
              }`}
            >
              Dashboard Admin
            </p>
            <h1 className="text-4xl font-extrabold md:text-6xl">
              Kelol;a Data Film
            </h1>
            <p className={`mt-4 max-w-3xl text-base leading-relaxed ${mutedText}`}>
              Sisi user membaca katalog film, sedangkan sisi admin mengelola data
              yang tersimpan di MySQL lokal dan bisa dilihat dari phpMyAdmin.
            </p>
          </div>

          <div
            className={`rounded-2xl border px-5 py-4 text-sm font-bold ${
              databaseStatus === "connected"
                ? "border-green-400/30 bg-green-400/10 text-green-400"
                : "border-yellow-400/30 bg-yellow-400/10 text-yellow-500"
            }`}
          >
            {databaseStatus === "connected"
              ? "Database MySQL terhubung"
              : `Fallback aktif: nyalakan API di ${API_BASE_URL}`}
          </div>
        </div>

        <form
          onSubmit={onSubmit}
          className={`mb-10 rounded-3xl border p-5 shadow-2xl backdrop-blur-xl md:p-7 ${cardClass}`}
        >
          <div className="mb-5 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-extrabold">
                {editingMovieId ? "Edit Film" : "Tambah Film"}
              </h2>
              <p className={`mt-1 text-sm ${subtleText}`}>
                Isi data film, poster, rating, genre, ringkasan, dan trailer.
              </p>
            </div>

            {editingMovieId && (
              <button
                type="button"
                onClick={onCancelEdit}
                className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                  isDark
                    ? "bg-white/10 text-white hover:bg-white/20"
                    : "bg-slate-200 text-slate-800 hover:bg-slate-300"
                }`}
              >
                Batal Edit
              </button>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-bold">
              Judul Film
              <input
                value={adminForm.name}
                onChange={(event) => onInput("name", event.target.value)}
                className={inputClass}
                placeholder="Contoh: Interstellar"
                required
              />
            </label>

            <label className="grid gap-2 text-sm font-bold">
              Badge
              <select
                value={adminForm.badge}
                onChange={(event) => onInput("badge", event.target.value)}
                className={inputClass}
              >
                {[
                  "Trending",
                  "Top Rated",
                  "Mind Bender",
                  "Critic Pick",
                  "New",
                  "Blockbuster",
                  "Fan Favorite",
                  "Epic",
                  "Action Hit",
                  "Comedy",
                ].map((badge) => (
                  <option key={badge} value={badge}>
                    {badge}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-2 text-sm font-bold">
              URL Poster
              <input
                value={adminForm.imageMedium}
                onChange={(event) => onInput("imageMedium", event.target.value)}
                className={inputClass}
                placeholder="https://..."
                required
              />
            </label>

            <label className="grid gap-2 text-sm font-bold">
              URL Gambar Detail
              <input
                value={adminForm.imageOriginal}
                onChange={(event) => onInput("imageOriginal", event.target.value)}
                className={inputClass}
                placeholder="https://..."
                required
              />
            </label>

            <label className="grid gap-2 text-sm font-bold">
              Rating
              <input
                type="number"
                min="0"
                max="10"
                step="0.1"
                value={adminForm.ratingAverage}
                onChange={(event) => onInput("ratingAverage", event.target.value)}
                className={inputClass}
                required
              />
            </label>

            <label className="grid gap-2 text-sm font-bold">
              Genre
              <input
                value={adminForm.genres}
                onChange={(event) => onInput("genres", event.target.value)}
                className={inputClass}
                placeholder="Action, Adventure"
                required
              />
            </label>

            <label className="grid gap-2 text-sm font-bold md:col-span-2">
              URL Trailer Embed
              <input
                value={adminForm.trailer}
                onChange={(event) => onInput("trailer", event.target.value)}
                className={inputClass}
                placeholder="https://www.youtube.com/embed/..."
              />
            </label>

            <label className="grid gap-2 text-sm font-bold md:col-span-2">
              Ringkasan
              <textarea
                value={adminForm.summary}
                onChange={(event) => onInput("summary", event.target.value)}
                className={`${inputClass} min-h-28 resize-y`}
                placeholder="Ringkasan singkat film"
              />
            </label>
          </div>

          <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center">
            <button
              type="submit"
              disabled={adminBusy}
              className="rounded-2xl bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500 px-6 py-3 font-extrabold text-white shadow-xl transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {adminBusy
                ? "Menyimpan..."
                : editingMovieId
                  ? "Update Film"
                  : "Tambah Film"}
            </button>

            {adminMessage && (
              <p className={`text-sm font-semibold ${mutedText}`}>
                {adminMessage}
              </p>
            )}
          </div>
        </form>

        <div className={`rounded-3xl border p-5 shadow-2xl ${cardClass}`}>
          <div className="mb-5 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-extrabold">Data Film</h2>
              <p className={`mt-1 text-sm ${subtleText}`}>
                {movies.length} film tersedia untuk sisi user.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-separate border-spacing-y-3 text-left text-sm">
              <thead className={subtleText}>
                <tr>
                  <th className="px-3 py-2">Film</th>
                  <th className="px-3 py-2">Genre</th>
                  <th className="px-3 py-2">Rating</th>
                  <th className="px-3 py-2">Badge</th>
                  <th className="px-3 py-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {movies.map((movie) => (
                  <tr
                    key={movie.id}
                    className={isDark ? "bg-white/5" : "bg-white"}
                  >
                    <td className="rounded-l-2xl px-3 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={movie.image.medium}
                          alt={movie.name}
                          className="h-16 w-12 rounded-lg object-cover"
                        />
                        <div>
                          <p className="font-extrabold">{movie.name}</p>
                          <p className={`line-clamp-1 max-w-xs ${subtleText}`}>
                            {movie.summary || "Belum ada ringkasan."}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">{movie.genres.join(", ")}</td>
                    <td className="px-3 py-3 font-bold">
                      {movie.rating.average}
                    </td>
                    <td className="px-3 py-3">{movie.badge}</td>
                    <td className="rounded-r-2xl px-3 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onEditMovie(movie)}
                          className="rounded-xl bg-yellow-400 px-4 py-2 font-bold text-black transition hover:scale-105"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMovie(movie.id)}
                          className="rounded-xl bg-red-500 px-4 py-2 font-bold text-white transition hover:scale-105"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    );
  }

  function MovieCard({
    movie,
    text,
    isDark,
    getGenreLabel,
    onSelect,
    compact = false,
  }) {
    return (
      <article
        className={`group overflow-hidden rounded-3xl border shadow-2xl backdrop-blur-xl transition duration-300 hover:-translate-y-3 hover:shadow-red-500/20 ${
          isDark
            ? "border-white/10 bg-gray-900"
            : "border-slate-200 bg-transparent"
        }`}
      >
        <div className="relative overflow-hidden">
          <img
            src={movie.image.medium}
            alt={movie.name}
            className={`${compact ? "h-[360px]" : "h-[380px]"} w-full object-cover transition duration-700 ease-out group-hover:scale-125 group-hover:rotate-1`}
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-90"></div>

          <div className="absolute left-4 right-4 top-4 flex items-start justify-between gap-2">
            <div className="max-w-[58%] truncate rounded-full bg-red-500 px-3 py-2 text-[11px] font-extrabold uppercase tracking-wide text-white shadow-lg">
              {text.badges[movie.badge] || movie.badge}
            </div>

            <div className="shrink-0 rounded-full bg-black/75 px-3 py-2 text-xs font-bold text-white shadow-lg backdrop-blur-lg">
              {text.rating} {movie.rating.average}
            </div>
          </div>
        </div>

        <div className={compact ? "p-4" : "p-5"}>
          <h2 className="mb-4 line-clamp-1 text-2xl font-bold">{movie.name}</h2>

          <div className="mb-4 flex flex-wrap gap-2">
            {movie.genres.map((genre) => (
              <span
                key={genre}
                className={`rounded-full px-3 py-1 text-xs ${
                  isDark ? "bg-red-500/20 text-red-300" : "bg-red-50 text-red-600"
                }`}
              >
                {getGenreLabel(genre)}
              </span>
            ))}
          </div>

          <p
            className={`mb-6 line-clamp-3 text-sm leading-relaxed ${isDark ? "text-gray-300" : "text-slate-600"}`}
          >
            {movie.summary || text.summaries[movie.name] || "Belum ada ringkasan."}
          </p>

          <button
            type="button"
            onClick={() => onSelect(movie)}
            className="w-full rounded-2xl bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500 py-3 font-bold text-white transition hover:scale-105"
          >
            {text.watchDetail}
          </button>
        </div>
      </article>
    );
  }

  function MobileCarousel({ movies, text, isDark, getGenreLabel, onSelect }) {
    const scrollRef = useRef(null);
    const [activeIndex, setActiveIndex] = useState(0);

    useEffect(() => {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActiveIndex(Number(entry.target.dataset.index));
            }
          });
        },
        {
          root: scrollRef.current,
          rootMargin: "0px -50% 0px -50%",
        },
      );

      const cards = scrollRef.current?.querySelectorAll(".carousel-card");
      cards?.forEach((card) => observer.observe(card));

      return () => observer.disconnect();
    }, [movies]);

    return (
      <div
        ref={scrollRef}
        className="flex w-full snap-x snap-mandatory overflow-x-auto px-[calc(50%-120px)] py-10 gap-4 scrollbar-hide md:hidden"
      >
        {movies.map((movie, index) => {
          const isCenter = activeIndex === index;
          return (
            <div
              key={movie.id}
              data-index={index}
              className={`carousel-card shrink-0 w-[240px] snap-center transition-all duration-300 ease-out ${
                isCenter
                  ? "z-10 scale-105 opacity-100"
                  : "z-0 scale-90 opacity-40"
              }`}
            >
              <MovieCard
                movie={movie}
                text={text}
                isDark={isDark}
                getGenreLabel={getGenreLabel}
                onSelect={onSelect}
                compact
              />
            </div>
          );
        })}
      </div>
    );
  }

  function MovieModal({ movie, text, isDark, getGenreLabel, onClose }) {
    useEffect(() => {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "unset";
      };
    }, []);

    return (
      <div
        onClick={onClose}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-md"
      >
        <article
          onClick={(e) => e.stopPropagation()}
          className={`
            relative flex h-[85vh] w-[95vw] max-w-5xl flex-col
            overflow-hidden rounded-3xl border shadow-2xl
            ${isDark ? "border-white/10 bg-gray-900" : "border-slate-200 bg-white"}
          `}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-red-500 text-lg font-bold text-white shadow-lg transition hover:scale-110 hover:bg-red-600"
          >
            ✕
          </button>

          <div className="relative w-full shrink-0">
            <img
              src={movie.image.original}
              alt={movie.name}
              className="h-[30vh] w-full object-cover md:h-[40vh]"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent"></div>

            <div className="absolute bottom-4 left-6 right-6 text-white md:bottom-6">
              <h2 className="mb-2 text-3xl font-extrabold drop-shadow-lg md:mb-4 md:text-5xl">
                {movie.name}
              </h2>

              <div className="flex flex-wrap gap-2 md:gap-3">
                <span className="rounded-full bg-yellow-500 px-3 py-1 text-xs font-bold text-black shadow-md md:text-sm">
                  {text.rating} {movie.rating.average}
                </span>

                {movie.genres.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-full bg-red-500/80 px-3 py-1 text-xs font-semibold shadow-md backdrop-blur-md md:text-sm"
                  >
                    {getGenreLabel(genre)}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 scrollbar-hide md:p-10">
            <h3
              className={`mb-3 text-xl font-bold md:text-2xl ${
                isDark ? "text-white" : "text-slate-900"
              }`}
            >
              {text.movieSummary}
            </h3>
            <p
              className={`mb-10 text-base leading-relaxed md:text-lg ${
                isDark ? "text-gray-300" : "text-slate-600"
              }`}
            >
              {movie.summary || text.summaries[movie.name] || "Belum ada ringkasan."}
            </p>

            <h3
              className={`mb-4 text-xl font-bold md:text-2xl ${
                isDark ? "text-white" : "text-slate-900"
              }`}
            >
              {text.officialTrailer}
            </h3>
            <div className="overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
              <iframe
                className="h-[250px] w-full sm:h-[350px] md:h-[500px]"
                src={movie.trailer || trailers[movie.name] || ""}
                title={`${movie.name} Trailer`}
                allowFullScreen
              ></iframe>
            </div>
          </div>
        </article>
      </div>
    );
  }

  <style jsx global>{`
    @keyframes heroZoom {
      0% {
        transform: scale(1.05);
      }

      100% {
        transform: scale(1.18);
      }
    }
  `}</style>;

  export default Home;
