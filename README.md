# Gaming Hub

Gaming Hub is a React web application for browsing a curated game catalog, creating an account, and saving favorite games to a personal profile. Its frontend communicates with a Node.js and Express API backed by MongoDB.

## Features

- Browse featured games and the full game catalog.
- Search games by name and filter the catalog by genre.
- Select a game to view its full description.
- Register and sign in with passwords hashed using bcrypt and sessions represented by JWTs.
- View a protected player profile and manage favorites stored in MongoDB.
- Send messages through a contact form delivered by Nodemailer.
- Navigate between Home, Games, About, Contact, Login, Register, and Profile using React Router.

## Technologies

- **Frontend:** React, Vite, React Router
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Authentication:** bcrypt, JSON Web Tokens (JWT)
- **Contact email:** Nodemailer

## Project structure

```text
gaming-hub/
├── backend/
│   ├── models/
│   │   └── User.js
│   ├── .env.example
│   ├── contactRouter.js
│   ├── package-lock.json
│   ├── package.json
│   └── server.js
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── AuthForm.jsx
│   │   ├── GameCard.jsx
│   │   └── Navbar.jsx
│   ├── context/
│   │   ├── AuthContext.js
│   │   └── AuthProvider.jsx
│   ├── hooks/
│   │   └── useAuth.js
│   ├── pages/
│   │   ├── About.jsx
│   │   ├── Contact.jsx
│   │   ├── Games.jsx
│   │   ├── Home.jsx
│   │   ├── Login.jsx
│   │   ├── Profile.jsx
│   │   └── Register.jsx
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── .gitignore
├── index.html
├── package-lock.json
├── package.json
└── vite.config.js
```

## Setup

Install Node.js and npm, and have a MongoDB database available. The backend listens on port `5000` locally. The frontend reads its API base URL from `VITE_API_BASE_URL`, which defaults to `http://localhost:5000` for local development. For a deployed frontend, set `VITE_API_BASE_URL` to the deployed backend's base URL without a trailing slash.

### Configure the backend

In a terminal, change to the backend directory and install its dependencies:

```sh
cd backend
npm install
```

Create a local environment file from the example:

```sh
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead. Edit `backend/.env` and set the following variables:

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string used by Mongoose. |
| `JWT_SECRET` | Secret used to sign and verify authentication tokens; the backend requires at least 32 bytes. |
| `SMTP_HOST` | SMTP server hostname for contact email. |
| `SMTP_PORT` | SMTP server port. |
| `SMTP_SECURE` | Whether SMTP uses a secure connection (`true` or `false`). |
| `SMTP_USER` | SMTP authentication user and sender address. |
| `SMTP_PASS` | SMTP authentication password. |
| `CONTACT_RECEIVER_EMAIL` | Address that receives contact messages. |

`MONGODB_URI` and `JWT_SECRET` are required to start the backend. SMTP settings are needed for contact-form delivery.

Start the backend from the `backend` directory:

```sh
npm start
```

The backend package also defines this command:

```sh
node server.js
```

### Install and run the frontend

In a separate terminal, change to the project root and install frontend dependencies:

```sh
npm install
```

Start the Vite development server:

```sh
npm run dev
```

Open the local URL printed by Vite in the terminal. Keep the backend running in its separate terminal.

## Frontend commands

The root `package.json` defines:

```sh
npm run dev
npm run build
npm run lint
npm run preview
```

Use `npm run build` to create the production frontend bundle in `dist/`, and `npm run lint` to run ESLint. `npm run preview` serves a previously built bundle locally.

## Security

- Never commit `.env` files or publish credentials, database connection strings, SMTP passwords, or JWT secrets.
- Keep real environment values in your local `backend/.env`; share only the blank-key `.env.example` template.
- Rotate any credential that has been exposed.
