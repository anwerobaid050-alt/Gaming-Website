import { Router } from "express";
import process from "node:process";
import nodemailer from "nodemailer";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MAX_MESSAGE_LENGTH = 5000;
const CONTACT_RATE_LIMIT = 5;
const CONTACT_RATE_WINDOW_MS = 15 * 60 * 1000;
const CONTACT_RATE_CLEANUP_MS = 60 * 1000;

const contactRequests = new Map();
let lastRateLimitCleanup = 0;

function getSmtpConfiguration(environment) {
  const missing = [];
  const smtpHost = environment.SMTP_HOST?.trim();
  const smtpUser = environment.SMTP_USER?.trim();
  const contactReceiverEmail = environment.CONTACT_RECEIVER_EMAIL?.trim();
  const smtpPass = environment.SMTP_PASS;
  const rawPort = environment.SMTP_PORT?.trim();
  const rawSecure = environment.SMTP_SECURE?.trim().toLowerCase();
  const smtpPort = Number(rawPort);

  if (!smtpHost) missing.push("SMTP_HOST");
  if (!rawPort) missing.push("SMTP_PORT");
  if (!rawSecure) missing.push("SMTP_SECURE");
  if (!smtpUser) missing.push("SMTP_USER");
  if (!smtpPass) missing.push("SMTP_PASS");
  if (!contactReceiverEmail) missing.push("CONTACT_RECEIVER_EMAIL");

  if (
    !missing.length &&
    (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535)
  ) {
    missing.push("SMTP_PORT (must be a valid port number)");
  }

  if (!missing.length && rawSecure !== "true" && rawSecure !== "false") {
    missing.push("SMTP_SECURE (must be true or false)");
  }

  if (
    !missing.length &&
    (!EMAIL_PATTERN.test(smtpUser) || !EMAIL_PATTERN.test(contactReceiverEmail))
  ) {
    missing.push("SMTP_USER and CONTACT_RECEIVER_EMAIL (must be email addresses)");
  }

  if (missing.length) return { missing };

  return {
    config: {
      host: smtpHost,
      port: smtpPort,
      secure: rawSecure === "true",
      auth: { user: smtpUser, pass: smtpPass },
      from: smtpUser,
      to: contactReceiverEmail,
    },
  };
}

function validateContactBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Please complete all fields and try again." };
  }

  const { name, email, message, website } = body;
  if (typeof website === "string" && website.trim()) {
    return { error: "Please complete all fields and try again." };
  }

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof message !== "string"
  ) {
    return { error: "Name, email, and message are required." };
  }

  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedMessage = message.trim();

  if (!normalizedName || !normalizedEmail || !normalizedMessage) {
    return { error: "Name, email, and message are required." };
  }

  if (normalizedName.length > MAX_NAME_LENGTH) {
    return { error: `Name must be ${MAX_NAME_LENGTH} characters or fewer.` };
  }

  if (
    normalizedEmail.length > MAX_EMAIL_LENGTH ||
    !EMAIL_PATTERN.test(normalizedEmail)
  ) {
    return { error: "Enter a valid email address." };
  }

  if (normalizedMessage.length > MAX_MESSAGE_LENGTH) {
    return {
      error: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`,
    };
  }

  return {
    value: {
      name: normalizedName,
      email: normalizedEmail,
      message: normalizedMessage,
    },
  };
}

function isRateLimited(ip, now) {
  if (now - lastRateLimitCleanup >= CONTACT_RATE_CLEANUP_MS) {
    for (const [key, entry] of contactRequests) {
      if (entry.resetAt <= now) contactRequests.delete(key);
    }
    lastRateLimitCleanup = now;
  }

  const current = contactRequests.get(ip);
  if (!current || current.resetAt <= now) {
    contactRequests.set(ip, { count: 1, resetAt: now + CONTACT_RATE_WINDOW_MS });
    return { limited: false };
  }

  if (current.count >= CONTACT_RATE_LIMIT) {
    return { limited: true, retryAfter: Math.ceil((current.resetAt - now) / 1000) };
  }

  current.count += 1;
  return { limited: false };
}

const contactRouter = Router();

contactRouter.post("/", async (request, response) => {
  const validation = validateContactBody(request.body);
  if (validation.error) {
    return response.status(400).json({ message: validation.error });
  }

  const rateLimit = isRateLimited(request.ip || "unknown", Date.now());
  if (rateLimit.limited) {
    response.set("Retry-After", String(rateLimit.retryAfter));
    return response.status(429).json({
      message: "Too many messages have been sent. Please try again later.",
    });
  }

  const { config, missing } = getSmtpConfiguration(process.env);
  if (missing) {
    console.error(`Contact email configuration is incomplete: ${missing.join(", ")}.`);
    return response.status(503).json({
      message: "The email service is not configured. Please try again later.",
    });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.auth,
    });
    const result = await transporter.sendMail({
      from: config.from,
      to: config.to,
      replyTo: {
        name: validation.value.name,
        address: validation.value.email,
      },
      subject: "Gaming Hub contact message",
      text: [
        `Name: ${validation.value.name}`,
        `Email: ${validation.value.email}`,
        "",
        validation.value.message,
      ].join("\n"),
    });

    const acceptedRecipients = Array.isArray(result.accepted)
      ? result.accepted.map((recipient) =>
        typeof recipient === "string" ? recipient.toLowerCase() : ""
      )
      : [];

    if (!acceptedRecipients.includes(config.to.toLowerCase())) {
      console.error("Contact email was not accepted by the SMTP server.");
      return response.status(502).json({
        message: "We could not send your message. Please try again later.",
      });
    }

    return response.status(200).json({ message: "Your message has been sent." });
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "Unknown error";
    console.error("Contact email delivery failed.", errorType);
    return response.status(502).json({
      message: "We could not send your message. Please try again later.",
    });
  }
});

export default contactRouter;
