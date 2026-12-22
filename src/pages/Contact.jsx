import { useRef, useState } from "react";
import { API_BASE_URL } from "../config/api.js";
import "../App.css";

function Contact() {
  const [isSending, setIsSending] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const submissionInProgress = useRef(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (submissionInProgress.current) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const contact = {
      name: String(formData.get("name") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      message: String(formData.get("message") ?? "").trim(),
      website: String(formData.get("website") ?? "").trim(),
    };

    if (!contact.name || !contact.email || !contact.message) {
      setFeedback({ type: "error", message: "Please complete all fields." });
      return;
    }

    if (contact.name.length > 100 || contact.email.length > 254) {
      setFeedback({
        type: "error",
        message: "Please check the length of your name and email.",
      });
      return;
    }

    if (contact.message.length > 5000) {
      setFeedback({
        type: "error",
        message: "Your message must be 5000 characters or fewer.",
      });
      return;
    }

    submissionInProgress.current = true;
    setIsSending(true);
    setFeedback(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contact),
      });
      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          typeof result?.message === "string"
            ? result.message
            : "We could not send your message. Please try again."
        );
      }

      form.reset();
      setFeedback({
        type: "success",
        message: result?.message || "Your message has been sent.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "We could not send your message. Please try again.",
      });
    } finally {
      submissionInProgress.current = false;
      setIsSending(false);
    }
  }

  return (
    <main className="contact-page">
      <section className="contact-intro">
        <p className="games-section__eyebrow">GET IN TOUCH</p>
        <h1>Let’s talk games.</h1>
        <p>
          Have an idea, a question, or a game we should know about? Send us a
          note using the form.
        </p>
        <div className="contact-aside">
          <span aria-hidden="true">✦</span>
          <p>
            Send a note to the Gaming Hub team. We’ll reply to the email address
            you provide.
          </p>
        </div>
      </section>

      <section className="contact-form-panel">
        <h2>Send a message</h2>
        <p className="contact-form-panel__hint">All fields are required.</p>
        <form
          className="contact-form"
          onSubmit={handleSubmit}
          onChange={() => setFeedback(null)}
        >
          <label className="contact-form__honeypot" aria-hidden="true">
            <span>Leave this field empty</span>
            <input name="website" type="text" tabIndex="-1" autoComplete="off" />
          </label>
          <label>
            <span>Name</span>
            <input
              name="name"
              type="text"
              autoComplete="name"
              maxLength="100"
              required
              disabled={isSending}
            />
          </label>
          <label>
            <span>Email</span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              maxLength="254"
              required
              disabled={isSending}
            />
          </label>
          <label>
            <span>Message</span>
            <textarea
              name="message"
              rows="5"
              maxLength="5000"
              required
              disabled={isSending}
            />
          </label>
          <button
            className="landing-hero__button"
            type="submit"
            disabled={isSending}
          >
            {isSending ? "Sending…" : "Send Message"}{" "}
            <span aria-hidden="true">↗</span>
          </button>
        </form>
        {feedback && (
          <p
            className={
              feedback.type === "success"
                ? "contact-success"
                : "contact-success contact-error"
            }
            role={feedback.type === "error" ? "alert" : "status"}
          >
            {feedback.message}
          </p>
        )}
      </section>
    </main>
  );
}

export default Contact;
