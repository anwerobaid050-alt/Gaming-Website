import { Link, NavLink, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";

function Navbar() {
  const navigate = useNavigate();
  const { token, signOut } = useAuth();

  function handleLogout() {
    signOut();
    navigate("/", { replace: true });
  }

  return (
    <header className="navbar">
      <div className="navbar__content">
        <Link className="navbar__brand" to="/">
          <img className="navbar__logo" src="/gaming-hub-user-logo.png" alt="" aria-hidden="true" />
          <span className="navbar__brand-name">Gaming Hub</span>
        </Link>
        <nav className="navbar__links" aria-label="Main navigation">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/games">Games</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/contact">Contact</NavLink>
        </nav>
        <div className="navbar__actions">
          {token ? (
            <>
              <NavLink className="navbar__login-link" to="/profile">Profile</NavLink>
              <button className="navbar__auth-button" type="button" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink className="navbar__login-link" to="/login">Login</NavLink>
              <NavLink className="navbar__register-link" to="/register">
                Register <span aria-hidden="true">↗</span>
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;