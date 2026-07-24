import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export const normalizeMovie = (movie) => ({
  id: Number(movie.id),
  name: movie.name,
  badge: movie.badge || "New",
  image: {
    medium: movie.image?.medium || movie.image_medium || "",
    original: movie.image?.original || movie.image_original || "",
  },
  rating: {
    average: Number(movie.rating?.average ?? movie.rating_average ?? 0),
  },
  genres: Array.isArray(movie.genres)
    ? movie.genres
    : String(movie.genres || "")
        .split(",")
        .map((genre) => genre.trim())
        .filter(Boolean),
  summary: movie.summary || "",
  trailer: movie.trailer || "",
  createdByUserId: movie.created_by_user_id
    ? Number(movie.created_by_user_id)
    : null,
});

export const toMoviePayload = (movie) => ({
  name: movie.name,
  badge: movie.badge,
  image_medium: movie.imageMedium,
  image_original: movie.imageOriginal,
  rating_average: Number(movie.ratingAverage),
  genres: movie.genres,
  summary: movie.summary,
  trailer: movie.trailer,
  created_by_user_id: movie.createdByUserId || null,
});

export const movieApi = {
  async getMovies() {
    const response = await axios.get(`${API_BASE_URL}/movies.php`);
    return response.data.data.map(normalizeMovie);
  },

  async createMovie(movie) {
    const response = await axios.post(
      `${API_BASE_URL}/movies.php`,
      toMoviePayload(movie),
    );
    return normalizeMovie(response.data.data);
  },

  async updateMovie(id, movie) {
    const response = await axios.put(
      `${API_BASE_URL}/movies.php?id=${id}`,
      toMoviePayload(movie),
    );
    return normalizeMovie(response.data.data);
  },

  async deleteMovie(id) {
    await axios.delete(`${API_BASE_URL}/movies.php?id=${id}`);
  },
};
