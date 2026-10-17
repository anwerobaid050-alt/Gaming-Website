import { Link } from "react-router-dom";
import "../App.css";

const features = [
  {
    icon: "✦",
    title: "Find your next world",
    description: "Explore a handpicked collection across different styles and genres, from cozy escapes to pulse-pounding adventures.",
  },
  {
    icon: "⌕",
    title: "Search with ease",
    description: "Know what you want to play? Search the collection by game name and get to your next session faster.",
  },
  {
    icon: "◈",
    title: "Browse by genre",
    description: "Narrow the collection by genre to discover the kind of experience you are in the mood for.",
  },
  {
    icon: "▣",
    title: "Get to know each game",
    description: "Open any game card to see its artwork, genre, and a fuller description before you decide what to play.",
  },
];

function About() {
  return (
    <main className="about-page">
      <section className="about-hero">
        <p className="games-section__eyebrow">WELCOME TO GAMING HUB</p>
        <h1>Discover worlds.<br /><span>Find your next adventure.</span></h1>
        <p>
          Gaming Hub makes it easy to discover games worth your time. Browse a
          growing collection, find new genres, and get one step closer to your
          next favorite.
        </p>
        <Link className="landing-hero__button" to="/games">
          Explore the collection <span aria-hidden="true">↗</span>
        </Link>
      </section>

      <section className="about-features">
        <div className="section-heading">
          <div>
            <p className="games-section__eyebrow">MADE FOR CURIOUS PLAYERS</p>
            <h2>A better way to discover</h2>
          </div>
        </div>
        <div className="about-feature-grid">
          {features.map((feature) => (
            <article className="about-feature" key={feature.title}>
              <span className="about-feature__icon" aria-hidden="true">{feature.icon}</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="about-note">
        <span className="about-note__mark" aria-hidden="true">G</span>
        <div>
          <h2>Play what moves you.</h2>
          <p>Great adventures start with a single discovery. Let’s find yours.</p>
        </div>
      </section>
    </main>
  );
}

export default About;
