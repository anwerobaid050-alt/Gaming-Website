import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../config/api.js";
import useAuth from "../hooks/useAuth.js";

function AuthForm({ mode }) {
  const isRegister = mode === "register";
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    setSuccess("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const payload = {
      email: formData.get("email"),
      password: formData.get("password"),
    };

    if (isRegister) {
      payload.name = formData.get("name");
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message =
          typeof result?.message === "string"
            ? result.message
            : response.status === 404
              ? "The authentication endpoint was not found. Restart the backend from its backend folder and try again."
              : `Unable to complete your request (HTTP ${response.status}).`;
        throw new Error(message);
      }

      if (isRegister) {
        form.reset();
        setSuccess("Your account is ready. You can now sign in.");
      } else if (typeof result.token === "string" && result.token) {
        if (signIn(result.token)) {
          navigate("/profile", { replace: true });
        } else {
          throw new Error("The server returned an invalid login session.");
        }
      } else {
        throw new Error("The server did not return a valid login session.");
      }
    } catch (submitError) {
      setError(
        submitError instanceof TypeError
          ? "Could not reach the Gaming Hub server. Make sure the backend is running."
          : submitError.message
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <p className="games-section__eyebrow">
          {isRegister ? "JOIN THE COMMUNITY" : "WELCOME BACK"}
        </p>
        <h1>{isRegister ? "Create your account" : "Sign in to Gaming Hub"}</h1>
        <p className="auth-panel__intro">
          {isRegister
            ? "Create an account to get started."
            : "Sign in to continue to your profile."}
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegister && (
            <label>
              <span>Name</span>
              <input
                name="name"
                type="text"
                autoComplete="name"
                maxLength={100}
                required
                disabled={isSubmitting}
              />
            </label>
          )}
          <label>
            <span>Email</span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              required
              disabled={isSubmitting}
            />
          </label>
          <label>
            <span>Password</span>
            <input
              name="password"
              type="password"
              autoComplete={isRegister ? "new-password" : "current-password"}
              required
              disabled={isSubmitting}
            />
          </label>
          {error && (
            <p className="auth-message auth-message--error" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="auth-message auth-message--success" role="status">
              {success}
            </p>
          )}
          <button
            className="landing-hero__button auth-form__submit"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? (isRegister ? "Creating account..." : "Signing in...")
              : (isRegister ? "Create account" : "Sign in")}
            {!isSubmitting && <span aria-hidden="true">↗</span>}
          </button>
        </form>

        <p className="auth-panel__switch">
          {isRegister ? "Already have an account?" : "New to Gaming Hub?"}{" "}
          <Link to={isRegister ? "/login" : "/register"}>
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </section>
    </main>
  );
}

export default AuthForm;
