import dns from "node:dns/promises";
import { Buffer } from "node:buffer";
import cors from "cors";
import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import process from "node:process";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import contactRouter from "./contactRouter.js";
import User from "./models/User.js";

if (process.env.VERCEL !== "1") {
  dns.setServers(["1.1.1.1", "8.8.8.8"]);
}

const app = express();
let databaseConnectionPromise;

function getConfigurationError() {
  const jwtSecret = process.env.JWT_SECRET;
  if (typeof jwtSecret !== "string" || Buffer.byteLength(jwtSecret) < 32) {
    return "JWT_SECRET must be set to a strong secret of at least 32 bytes.";
  }

  if (!process.env.MONGODB_URI) {
    return "MONGODB_URI is not set.";
  }

  return null;
}

function getSafeMongoErrorDetails(error) {
  const message = error instanceof Error ? error.message : String(error);
  const safeMessage = message.replace(
    /mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi,
    "[redacted MongoDB URI]"
  );

  return {
    name: error instanceof Error ? error.name : "Unknown error",
    message: safeMessage,
    ...(typeof error?.code === "string" || typeof error?.code === "number"
      ? { code: error.code }
      : {}),
  };
}

async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!databaseConnectionPromise) {
    databaseConnectionPromise = mongoose
      .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 })
      .catch((error) => {
        databaseConnectionPromise = undefined;
        throw error;
      });
  }

  await databaseConnectionPromise;
  return mongoose.connection;
}

async function requireDatabase(request, response, next) {
  const configurationError = getConfigurationError();
  if (configurationError) {
    console.error(configurationError);
    return response.status(503).json({
      message: "The service is not configured. Please try again later.",
    });
  }

  try {
    await connectToDatabase();
    return next();
  } catch (error) {
    console.error("MongoDB connection failed.", getSafeMongoErrorDetails(error));
    return response.status(503).json({
      message: "The database is temporarily unavailable. Please try again later.",
    });
  }
}

app.use(cors());
app.use(express.json({ limit: "10kb" }));
app.use("/api/contact", contactRouter);

const games = [
  {
    id: 1,
    name: "Minecraft",
    genre: "Sandbox",
    shortDescription: "Build, explore, and survive in a world made of blocks.",
    description: "Mine resources, craft tools, and shape a procedurally generated world block by block. Play at your own pace, build with friends, or brave the night and its creatures in survival mode.",
    image: "https://upload.wikimedia.org/wikipedia/commons/c/cd/Screenshot_from_the_Minecraft_Nether.png",
  },
  {
    id: 2,
    name: "Elden Ring",
    genre: "Action RPG",
    shortDescription: "Explore the Lands Between and take on formidable foes.",
    description: "Journey through the Lands Between, a vast fantasy realm filled with hidden paths, ancient ruins, and dangerous enemies. Shape your character and face challenging battles at your own pace.",
    image: "https://cdn.cloudflare.steamstatic.com/steam/apps/1245620/header.jpg",
  },
  {
    id: 3,
    name: "Red Dead Redemption 2",
    genre: "Action Adventure",
    shortDescription: "Ride across a richly detailed American frontier.",
    description: "Follow outlaw Arthur Morgan and the Van der Linde gang as their world changes at the end of the frontier era. Roam a detailed open world, take on missions, and meet the people who live across it.",
    image: "https://cdn.cloudflare.steamstatic.com/steam/apps/1174180/header.jpg",
  },
  {
    id: 4,
    name: "Cyberpunk 2077",
    genre: "RPG",
    shortDescription: "Make your mark in the neon-lit streets of Night City.",
    description: "Play as V, a mercenary navigating the crowded streets and power struggles of Night City. Customize your skills and approach missions in a story-driven role-playing adventure.",
    image: "https://cdn.cloudflare.steamstatic.com/steam/apps/1091500/header.jpg",
  },
  {
    id: 5,
    name: "God of War",
    genre: "Action Adventure",
    shortDescription: "Join Kratos and Atreus on a journey through Norse realms.",
    description: "Travel through a world inspired by Norse mythology as Kratos guides his son Atreus on a perilous journey. Explore, fight powerful foes, and uncover how their relationship grows along the way.",
    image: "https://cdn.cloudflare.steamstatic.com/steam/apps/1593500/header.jpg",
  },
  {
    id: 6,
    name: "Rocket League",
    genre: "Sports",
    shortDescription: "Score goals with rocket-powered cars in high-speed matches.",
    description: "Drive customizable cars across an arena and launch an oversized ball toward the goal in this fast-paced sports game. Its simple objective leaves plenty of room to master aerial moves and team strategy.",
    image: "https://cdn.cloudflare.steamstatic.com/steam/apps/252950/header.jpg",
  },
  {
    id: 7,
    name: "Stardew Valley",
    genre: "Simulation",
    shortDescription: "Build a farm and find a new life in a welcoming valley.",
    description: "Turn an overgrown plot into a thriving farm by growing crops, raising animals, and exploring nearby caves. Get to know the residents of Pelican Town and choose how to spend each day.",
    image: "https://cdn.cloudflare.steamstatic.com/steam/apps/413150/header.jpg",
  },
  {
    id: 8,
    name: "Hades",
    genre: "Roguelike",
    shortDescription: "Battle through the Underworld in a stylish mythic adventure.",
    description: "Fight your way out of the Greek Underworld as Zagreus, son of Hades, in quick and challenging runs. Meet gods and other figures from myth, whose boons and stories change how each escape attempt unfolds.",
    image: "https://cdn.cloudflare.steamstatic.com/steam/apps/1145360/header.jpg",
  },
  {
    id: 9,
    name: "Portal 2",
    genre: "Puzzle",
    shortDescription: "Solve inventive puzzles with a portal-creating device.",
    description: "Use a portal gun to bend space and solve a series of clever environmental puzzles inside the Aperture Science facility. A sharp sense of humor and a memorable co-op campaign round out the adventure.",
    image: "https://cdn.cloudflare.steamstatic.com/steam/apps/620/header.jpg",
  },
  {
    id: 10,
    name: "Baldur's Gate 3",
    genre: "RPG",
    shortDescription: "Shape a story-rich fantasy adventure with every choice.",
    description: "Gather a party and travel through the Forgotten Realms in a turn-based role-playing adventure based on Dungeons & Dragons. Your decisions shape relationships, battles, and the direction of the story.",
    image: "https://cdn.cloudflare.steamstatic.com/steam/apps/1086940/header.jpg",
  },
];

app.get("/games", (request, response) => {
  response.json(games);
});

app.use("/api/auth", requireDatabase);
app.use("/api/favorites", requireDatabase);

app.post("/api/auth/register", async (request, response) => {
  const { name, email, password } = request.body ?? {};

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return response.status(400).json({
      message: "Name, email, and password are required.",
    });
  }

  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedName || !normalizedEmail || !password) {
    return response.status(400).json({
      message: "Name, email, and password are required.",
    });
  }

  if (
    normalizedEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    return response.status(400).json({
      message: "Enter a valid email address.",
    });
  }

  if (Buffer.byteLength(password, "utf8") > 72) {
    return response.status(400).json({
      message: "Password must be 72 bytes or fewer.",
    });
  }

  try {
    const existingUser = await User.exists({ email: normalizedEmail });

    if (existingUser) {
      return response.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password: passwordHash,
    });

    return response.status(201).json({
      message: "Registration successful.",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    if (error instanceof mongoose.Error.ValidationError) {
      return response.status(400).json({
        message: "Registration data is invalid.",
      });
    }

    const errorType = error instanceof Error ? error.name : "Unknown error";
    console.error("User registration failed.", errorType);
    return response.status(500).json({
      message: "Unable to register the account right now.",
    });
  }
});

app.post("/api/auth/login", async (request, response) => {
  const { email, password } = request.body ?? {};

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return response.status(400).json({
      message: "Email and password are required.",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (
    normalizedEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return response.status(400).json({
      message: "Enter valid login credentials.",
    });
  }

  try {
    const user = await User.findOne({ email: normalizedEmail });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return response.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign({}, process.env.JWT_SECRET, {
      algorithm: "HS256",
      subject: user.id,
      expiresIn: "1h",
    });

    return response.status(200).json({
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "Unknown error";
    console.error("User login failed.", errorType);
    return response.status(500).json({
      message: "Unable to log in right now.",
    });
  }
});

function authenticateToken(request, response, next) {
  const authorization = request.get("authorization");
  const bearerMatch = authorization?.match(/^Bearer\s+(\S+)$/i);

  if (!bearerMatch) {
    return response.status(401).json({
      message: "Authentication required.",
    });
  }

  try {
    const payload = jwt.verify(bearerMatch[1], process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      !mongoose.isValidObjectId(payload.sub)
    ) {
      return response.status(401).json({
        message: "Invalid or expired authentication token.",
      });
    }

    request.authUserId = payload.sub;
    return next();
  } catch {
    return response.status(401).json({
      message: "Invalid or expired authentication token.",
    });
  }
}

app.get("/api/auth/me", authenticateToken, async (request, response) => {
  try {
    const user = await User.findById(request.authUserId).select("name email");

    if (!user) {
      return response.status(404).json({
        message: "User not found.",
      });
    }

    return response.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "Unknown error";
    console.error("Authenticated user lookup failed.", errorType);
    return response.status(500).json({
      message: "Unable to retrieve the authenticated user right now.",
    });
  }
});

function getGameIdFromRequest(request, response) {
  const gameIdParam = request.params.gameId;

  if (!/^[1-9]\d*$/.test(gameIdParam)) {
    response.status(400).json({ message: "A valid game ID is required." });
    return null;
  }

  const gameId = Number(gameIdParam);
  if (!Number.isSafeInteger(gameId)) {
    response.status(400).json({ message: "A valid game ID is required." });
    return null;
  }

  const game = games.find((item) => item.id === gameId);
  if (!game) {
    response.status(404).json({ message: "Game not found." });
    return null;
  }

  return game;
}

function toSafeGame(game) {
  return {
    id: game.id,
    name: game.name,
    genre: game.genre,
    shortDescription: game.shortDescription,
    description: game.description,
    image: game.image,
  };
}

app.get("/api/favorites", authenticateToken, async (request, response) => {
  try {
    const user = await User.findById(request.authUserId).select("favoriteGameIds");

    if (!user) {
      return response.status(404).json({ message: "User not found." });
    }

    const favoriteIds = new Set(user.favoriteGameIds ?? []);
    const favorites = games
      .filter((game) => favoriteIds.has(game.id))
      .map(toSafeGame);

    return response.status(200).json({ favorites });
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "Unknown error";
    console.error("Authenticated favorites lookup failed.", errorType);
    return response.status(500).json({
      message: "Unable to retrieve favorites right now.",
    });
  }
});

app.post(
  "/api/favorites/:gameId",
  authenticateToken,
  async (request, response) => {
    const game = getGameIdFromRequest(request, response);
    if (!game) return;

    try {
      const user = await User.findByIdAndUpdate(
        request.authUserId,
        { $addToSet: { favoriteGameIds: game.id } },
        { new: true, runValidators: true }
      ).select("_id");

      if (!user) {
        return response.status(404).json({ message: "User not found." });
      }

      return response.status(200).json({ favorite: toSafeGame(game) });
    } catch (error) {
      const errorType = error instanceof Error ? error.name : "Unknown error";
      console.error("Authenticated favorite update failed.", errorType);
      return response.status(500).json({
        message: "Unable to save this favorite right now.",
      });
    }
  }
);

app.delete(
  "/api/favorites/:gameId",
  authenticateToken,
  async (request, response) => {
    const game = getGameIdFromRequest(request, response);
    if (!game) return;

    try {
      const user = await User.findByIdAndUpdate(
        request.authUserId,
        { $pull: { favoriteGameIds: game.id } },
        { new: true }
      ).select("_id");

      if (!user) {
        return response.status(404).json({ message: "User not found." });
      }

      return response.status(200).json({
        message: "Favorite removed.",
        gameId: game.id,
      });
    } catch (error) {
      const errorType = error instanceof Error ? error.name : "Unknown error";
      console.error("Authenticated favorite removal failed.", errorType);
      return response.status(500).json({
        message: "Unable to remove this favorite right now.",
      });
    }
  }
);

app.use((error, request, response, next) => {
  if (response.headersSent) {
    return next(error);
  }

  if (error?.type === "entity.parse.failed") {
    return response.status(400).json({
      message: "Request body must be valid JSON.",
    });
  }

  if (error?.type === "entity.too.large") {
    return response.status(413).json({
      message: "Request body is too large.",
    });
  }

  const errorType = error instanceof Error ? error.name : "Unknown error";
  console.error("Request processing failed.", errorType);
  return response.status(500).json({
    message: "Unable to process the request right now.",
  });
});

async function startLocalServer() {
  const configurationError = getConfigurationError();
  if (configurationError) {
    console.error(configurationError);
    process.exitCode = 1;
    return;
  }

  try {
    await connectToDatabase();
    console.log("Connected to MongoDB.");

    const port = Number(process.env.PORT) || 5000;
    app.listen(port, () => {
      console.log(`Gaming Hub backend is listening on port ${port}.`);
    });
  } catch (error) {
    console.error("MongoDB connection failed.", getSafeMongoErrorDetails(error));
    process.exitCode = 1;
  }
}

export default app;

if (process.env.VERCEL !== "1") {
  startLocalServer();
}
