import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import GameCard from "../components/GameCard.jsx";
import { API_BASE_URL } from "../config/api.js";
import useAuth from "../hooks/useAuth.js";
import "../App.css";

function isGame(game) {
  return (
    game &&
    Number.isSafeInteger(game.id) &&
    typeof game.name === "string" &&
    typeof game.genre === "string" &&
    typeof game.shortDescription === "string" &&
    typeof game.description === "string" &&
    typeof game.image === "string"
  );
}

function Profile() {
  const navigate = useNavigate();
  const { token, signOut } = useAuth();
  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState("");
  const [favorites, setFavorites] = useState([]);
  const [favoritesError, setFavoritesError] = useState("");
  const [isProfileLoading, setIsProfileLoading] = useState(true);
  const [isFavoritesLoading, setIsFavoritesLoading] = useState(true);
  const [pendingFavoriteIds, setPendingFavoriteIds] = useState(() => new Set());
  const [selectedGame, setSelectedGame] = useState(null);

  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
      return undefined;
    }

    const controller = new AbortController();

    async function loadProfile() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        const result = await response.json().catch(() => ({}));

        if (response.status === 401) {
          signOut();
          navigate("/login", { replace: true });
          return false;
        }

        if (!response.ok) {
          throw new Error(result.message || "Unable to load your profile.");
        }

        if (
          !result.user ||
          typeof result.user.id !== "string" ||
          typeof result.user.name !== "string" ||
          typeof result.user.email !== "string"
        ) {
          throw new Error("The server returned an unexpected profile response.");
        }

        setProfile(result.user);
        return true;
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setProfileError(
            loadError instanceof TypeError
              ? "Could not reach the Gaming Hub server. Make sure the backend is running."
              : loadError.message
          );
        }
        return false;
      } finally {
        if (!controller.signal.aborted) {
          setIsProfileLoading(false);
        }
      }
    }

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

        if (!Array.isArray(result.favorites) || result.favorites.some((game) => !isGame(game))) {
          throw new Error("The server returned an unexpected favorites response.");
        }

        setFavorites(result.favorites);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setFavoritesError(
            loadError instanceof TypeError
              ? "Could not load saved games. Check that the backend is running."
              : loadError.message
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsFavoritesLoading(false);
        }
      }
    }

    loadProfile().then((profileLoaded) => {
      if (profileLoaded && !controller.signal.aborted) {
        loadFavorites();
      } else if (!controller.signal.aborted) {
        setIsFavoritesLoading(false);
        setFavoritesError("Favorites are unavailable until your profile can be verified.");
      }
    });

    return () => controller.abort();
  }, [navigate, signOut, token]);

  async function removeFavorite(game) {
    if (!token) return;

    setFavoritesError("");
    setPendingFavoriteIds((current) => new Set(current).add(game.id));

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/favorites/${game.id}`,
        {
          method: "DELETE",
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
        throw new Error(result.message || "Unable to remove this favorite.");
      }

      setFavorites((current) => current.filter((favorite) => favorite.id !== game.id));
      setSelectedGame((current) => current?.id === game.id ? null : current);
    } catch (removeError) {
      setFavoritesError(
        removeError instanceof TypeError
          ? "Could not update favorites. Check that the backend is running."
          : removeError.message
      );
    } finally {
      setPendingFavoriteIds((current) => {
        const updated = new Set(current);
        updated.delete(game.id);
        return updated;
      });
    }
  }

  if (!token) return null;

  return (
    <main className="auth-page profile-page">
      <section className="auth-panel profile-panel">
        <p className="games-section__eyebrow">PLAYER PROFILE</p>
        <h1>Your profile</h1>
        {profile ? (
          <dl className="profile-details">
            <div>
              <dt>Name</dt>
              <dd>{profile.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{profile.email}</dd>
            </div>
            <div>
              <dt>Player ID</dt>
              <dd>{profile.id}</dd>
            </div>
          </dl>
        ) : profileError ? (
          <div className="auth-message auth-message--error" role="alert">
            <p>{profileError}</p>
            <Link to="/login">Return to sign in</Link>
          </div>
        ) : (
          <p className="auth-panel__intro" role="status">
            {isProfileLoading ? "Loading your profile..." : "Your profile is unavailable."}
          </p>
        )}

        <section className="profile-favorites" aria-labelledby="profile-favorites-heading">
          <div className="profile-favorites__heading">
            <div>
              <p className="games-section__eyebrow">YOUR COLLECTION</p>
              <h2 id="profile-favorites-heading">Favorite games</h2>
            </div>
            {!isFavoritesLoading && !favoritesError && (
              <span className="games-section__count">
                {favorites.length} {favorites.length === 1 ? "GAME" : "GAMES"}
              </span>
            )}
          </div>

          {isFavoritesLoading ? (
            <p className="favorite-status" role="status">Loading your favorites...</p>
          ) : (
            <>
              {favoritesError && (
                <div className="auth-message auth-message--error favorite-error" role="alert">
                  <p>{favoritesError}</p>
                </div>
              )}
              {favorites.length ? (
                <div className="game-grid profile-favorites__grid">
                  {favorites.map((game) => (
                    <GameCard
                      key={game.id}
                      game={game}
                      onSelect={setSelectedGame}
                      isAuthenticated
                      isFavorite
                      isPending={pendingFavoriteIds.has(game.id)}
                      isFavoritesLoading={false}
                      onToggleFavorite={removeFavorite}
                    />
                  ))}
                </div>
              ) : favoritesError ? null : (
                <div className="favorites-empty">
                  <span className="favorites-empty__icon" aria-hidden="true">♡</span>
                  <h3>No favorites saved yet</h3>
                  <p>Save games from the collection and they’ll be waiting here next time you sign in.</p>
                  <Link className="landing-hero__button" to="/games">
                    Explore games <span aria-hidden="true">↗</span>
                  </Link>
                </div>
              )}
            </>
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
                <p className="games-section__eyebrow">FAVORITE GAME</p>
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
        </section>
      </section>
    </main>
  );
}

export default Profile;
