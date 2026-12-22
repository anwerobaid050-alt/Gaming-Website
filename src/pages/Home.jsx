import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_BASE_URL } from "../config/api.js";
import "../App.css";

function Home() {
  const [featuredGames, setFeaturedGames] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadFeaturedGames() {
      try {
        const response = await fetch(`${API_BASE_URL}/games`);

        if (!response.ok) {
          throw new Error(`Games API returned HTTP ${response.status}.`);
        }

        const games = await response.json();

        if (
          !Array.isArray(games) ||
          games.some((game) =>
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

        setFeaturedGames(games.slice(0, 3));
      } catch (fetchError) {
        setError(
          fetchError instanceof TypeError
            ? "Featured games are unavailable. Start the backend server and try again."
            : `Unable to load featured games. ${fetchError.message}`
        );
      } finally {
        setIsLoading(false);
      }
    }

    loadFeaturedGames();
  }, []);

  return (
    <main>
      <section className="landing-hero">
        <div className="landing-hero__content">
          <p className="landing-hero__eyebrow">A NEW WORLD IS WAITING</p>
          <h1>ENTER THE<br /><span>GAMEVERSE</span></h1>
          <p className="landing-hero__description">
            Discover your next obsession. Explore legendary worlds, find new
            favorites, and make every session an adventure.
          </p>
          <Link className="landing-hero__button" to="/games">
            Explore Games <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <a className="landing-hero__scroll" href="#featured-games">
          <span aria-hidden="true" /> SCROLL TO EXPLORE
        </a>
      </section>

      <section className="featured-section" id="featured-games">
        <div className="section-heading">
          <div>
            <p className="games-section__eyebrow">PICK YOUR NEXT ADVENTURE</p>
            <h2>Featured games</h2>
          </div>
          <Link className="text-link" to="/games">View all games <span aria-hidden="true">→</span></Link>
        </div>

        {isLoading ? (
          <p className="empty-message">Loading featured games...</p>
        ) : error ? (
          <p className="empty-message">{error}</p>
        ) : (
          <div className="featured-grid">
            {featuredGames.map((game) => (
              <article className="featured-card" key={game.id}>
                <img
                  src={game.image}
                  alt={`${game.name} game artwork`}
                  loading="lazy"
                  onError={(event) => {
                    if (event.currentTarget.dataset.fallback === "true") return;
                    event.currentTarget.dataset.fallback = "true";
                    event.currentTarget.src = "/game-art-fallback.svg";
                  }}
                />
                <div className="featured-card__body">
                  <span className="featured-card__genre">{game.genre}</span>
                  <h3>{game.name}</h3>
                  <p>{game.shortDescription}</p>
                  <Link className="featured-card__link" to="/games">
                    Explore game <span aria-hidden="true">↗</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="home-callout">
        <div>
          <p className="games-section__eyebrow">READY PLAYER ONE?</p>
          <h2>Your next favorite is waiting.</h2>
        </div>
        <Link className="landing-hero__button" to="/games">
          Browse the collection <span aria-hidden="true">↗</span>
        </Link>
      </section>
    </main>
  );
}

export default Home;
