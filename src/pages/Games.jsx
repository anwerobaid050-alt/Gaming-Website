import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import GameCard from "../components/GameCard.jsx";
import { API_BASE_URL } from "../config/api.js";
import useAuth from "../hooks/useAuth.js";
import "../App.css";

const EMPTY_FAVORITES = new Set();

function Games() {
  const navigate = useNavigate();
  const { token, signOut } = useAuth();
  const [searchText, setSearchText] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [games, setGames] = useState([]);
  const [selectedGame, setSelectedGame] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [favoritesState, setFavoritesState] = useState({
    token: null,
    ids: EMPTY_FAVORITES,
    error: "",
    isLoading: false,
  });
  const [pendingFavorites, setPendingFavorites] = useState({
    token: null,
    ids: EMPTY_FAVORITES,
  });

  useEffect(() => {
    async function loadGames() {
      try {
        const response = await fetch(`${API_BASE_URL}/games`);

        if (!response.ok) {
          throw new Error(`Games API returned HTTP ${response.status}.`);
        }

        const gamesFromServer = await response.json();

        if (
          !Array.isArray(gamesFromServer) ||
          gamesFromServer.some((game) =>
            !game ||
            typeof game.id !== "number" ||
            typeof game.name !== "string" ||
            typeof game.genre !== "string" ||
            typeof game.image !== "string" ||
            typeof game.shortDescription !== "string" ||
            typeof game.description !== "string"
          )
        ) {
          throw new Error("Games API returned data in an unexpected format.");
        }

        setGames(gamesFromServer);
      } catch (fetchError) {
        setError(
          fetchError instanceof TypeError
            ? "Unable to connect to the games backend. Start the backend server and try again."
            : `Unable to load games. ${fetchError.message}`
        );
      } finally {
        setIsLoading(false);
      }
    }

    loadGames();
  }, []);

  useEffect(() => {
    if (!token) return undefined;

    const controller = new AbortController();

    async function loadFavorites() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/favorites`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        const result = await response.json().catch(() => ({}));

        if (response.status === 401) {
          signOut();
          navigate("/login", { replace: true });
          return;
        }

        if (!response.ok) {
          throw new Error(result.message || "Unable to load your favorites.");
        }

        if (
          !Array.isArray(result.favorites) ||
          result.favorites.some((game) => !game || !Number.isSafeInteger(game.id))
        ) {
          throw new Error("The server returned an unexpected favorites response.");
        }

        setFavoritesState({
          token,
          ids: new Set(result.favorites.map((game) => game.id)),
          error: "",
          isLoading: false,
        });
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setFavoritesState({
            token,
            ids: EMPTY_FAVORITES,
            error: loadError instanceof TypeError
              ? "Could not load saved favorites. Check that the backend is running."
              : loadError.message,
            isLoading: false,
          });
        }
      }
    }

    loadFavorites();
    return () => controller.abort();
  }, [navigate, signOut, token]);

  async function toggleFavorite(game) {
    if (!token) {
      navigate("/login");
      return;
    }

    const isFavorite = favoritesState.token === token && favoritesState.ids.has(game.id);
    const method = isFavorite ? "DELETE" : "POST";
    setFavoritesState((current) => ({
      ...current,
      error: current.token === token ? "" : current.error,
    }));
    setPendingFavorites((current) => {
      const ids = current.token === token ? new Set(current.ids) : new Set();
      ids.add(game.id);
      return { token, ids };
    });

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/favorites/${game.id}`,
        {
          method,
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const result = await response.json().catch(() => ({}));

      if (response.status === 401) {
        signOut();
        navigate("/login", { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Unable to update this favorite.");
      }

      setFavoritesState((current) => {
        const updated = new Set(current.token === token ? current.ids : []);
        if (isFavorite) {
          updated.delete(game.id);
        } else {
          updated.add(game.id);
        }
        return { token, ids: updated, error: "", isLoading: false };
      });
    } catch (toggleError) {
      setFavoritesState((current) => ({
        ...current,
        token,
        error: toggleError instanceof TypeError
          ? "Could not update favorites. Check that the backend is running."
          : toggleError.message,
      }));
    } finally {
      setPendingFavorites((current) => {
        const updated = new Set(current.token === token ? current.ids : []);
        updated.delete(game.id);
        return { token, ids: updated };
      });
    }
  }

  const isFavoritesLoading = Boolean(token) &&
    (favoritesState.token !== token || favoritesState.isLoading);
  const favoriteIds = favoritesState.token === token
    ? favoritesState.ids
    : EMPTY_FAVORITES;
  const favoriteError = favoritesState.token === token ? favoritesState.error : "";

  const genres = [...new Set(games.map((game) => game.genre))];
  const filteredGames = games.filter((game) =>
    game.name.toLowerCase().includes(searchText.toLowerCase()) &&
    (selectedGenre === "All" || game.genre === selectedGenre)
  );

  return (
    <main className="home-page">
        <section className="home-hero">
          <p className="home-hero__eyebrow">DISCOVER YOUR NEXT ADVENTURE</p>
          <h1>Find your <span>next game.</span></h1>
          <p className="home-hero__subtitle">
            Explore the collection and find something new to play.
          </p>

          <div className="search-controls">
            <label className="search-box">
              <span className="search-box__icon" aria-hidden="true">⌕</span>
              <input
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search games by name..."
                aria-label="Search games by name"
              />
              <span className="search-box__hint">SEARCH</span>
            </label>
            <label className="category-filter">
              <span>Genre</span>
              <select
                value={selectedGenre}
                onChange={(event) => setSelectedGenre(event.target.value)}
                aria-label="Filter games by genre"
              >
                <option value="All">All genres</option>
                {genres.map((genre) => (
                  <option key={genre} value={genre}>{genre}</option>
                ))}
              </select>
            </label>
          </div>
        </section>

        {token && isFavoritesLoading && (
          <p className="favorite-status" role="status">Loading your favorites...</p>
        )}
        {favoriteError && (
          <p className="auth-message auth-message--error favorite-error" role="alert">
            {favoriteError}
          </p>
        )}

        {selectedGame && (
          <section className="selected-game" aria-live="polite">
            <img
              className="selected-game__image"
              src={selectedGame.image}
              alt={selectedGame.name}
              onError={(event) => {
                if (event.currentTarget.dataset.fallback === "true") return;
                event.currentTarget.dataset.fallback = "true";
                event.currentTarget.src = "/game-art-fallback.svg";
              }}
            />
            <div className="selected-game__content">
              <p className="games-section__eyebrow">SELECTED GAME</p>
              <h2>{selectedGame.name}</h2>
              <p className="game-card__genre">{selectedGame.genre}</p>
              <p className="selected-game__description">{selectedGame.description}</p>
            </div>
            <button
              className="selected-game__close"
              type="button"
              onClick={() => setSelectedGame(null)}
            >
              Close
            </button>
          </section>
        )}

        <section className="games-section" aria-label="Game collection">
          <div className="games-section__heading">
            <div>
              <p className="games-section__eyebrow">THE COLLECTION</p>
              <h2>Featured games</h2>
            </div>
            <span className="games-section__count">
              {filteredGames.length} {filteredGames.length === 1 ? "GAME" : "GAMES"}
            </span>
          </div>

          {isLoading ? (
            <p className="empty-message">Loading games...</p>
          ) : error ? (
            <p className="empty-message">{error}</p>
          ) : filteredGames.length > 0 ? (
            <div className="game-grid">
              {filteredGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  onSelect={setSelectedGame}
                  isAuthenticated={Boolean(token)}
                  isFavorite={favoriteIds.has(game.id)}
                  isPending={pendingFavorites.token === token && pendingFavorites.ids.has(game.id)}
                  isFavoritesLoading={isFavoritesLoading}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          ) : (
            <p className="empty-message">No games found. Try another search.</p>
          )}
        </section>
    </main>
  );
}

export default Games;