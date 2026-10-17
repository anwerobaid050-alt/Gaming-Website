import { Link } from "react-router-dom";

function GameCard({
  game,
  onSelect,
  isAuthenticated,
  isFavorite,
  isPending,
  isFavoritesLoading,
  onToggleFavorite,
}) {
  return (
    <article className="game-card">
      {isAuthenticated ? (
        <button
          className={`game-card__favorite${isFavorite ? " is-favorite" : ""}`}
          type="button"
          aria-label={`${isFavorite ? "Remove" : "Add"} ${game.name} ${isFavorite ? "from" : "to"} favorites`}
          aria-pressed={isFavorite}
          disabled={isPending || isFavoritesLoading}
          onClick={() => onToggleFavorite(game)}
        >
          <span aria-hidden="true">{isFavorite ? "♥" : "♡"}</span>
        </button>
      ) : (
        <Link
          className="game-card__favorite"
          to="/login"
          aria-label={`Sign in to save ${game.name} to favorites`}
          title="Sign in to save favorites"
        >
          <span aria-hidden="true">♡</span>
        </Link>
      )}
      <button
        className="game-card__select"
        type="button"
        onClick={() => onSelect(game)}
      >
        <img
          className="game-card__image"
          src={game.image}
          alt={game.name}
          loading="lazy"
          onError={(event) => {
            if (event.currentTarget.dataset.fallback === "true") return;
            event.currentTarget.dataset.fallback = "true";
            event.currentTarget.src = "/game-art-fallback.svg";
          }}
        />
        <span className="game-card__content">
          <span className="game-card__title">{game.name}</span>
          <span className="game-card__genre">{game.genre}</span>
          <span className="game-card__description">{game.shortDescription}</span>
        </span>
      </button>
    </article>
  );
}

export default GameCard;
