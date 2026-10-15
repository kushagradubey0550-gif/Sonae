# SONAE Backend 🎵

A RESTful backend for a music streaming application, built with Node.js, Express.js, and MongoDB. SONAE provides user authentication, playlist management, liked songs, and listening history.

> **Project status:** Backend development in progress. External music API integration and mobile app integration are planned.

## 🚀 Features

- **User Authentication:** User registration and login with password hashing using bcrypt.
- **JWT Authentication:** Protects routes using JSON Web Tokens.
- **Playlist Management:** Create, retrieve, rename, and delete playlists.
- **Song Management:** Add and remove songs from playlists.
- **Liked Songs:** Like songs, unlike songs, check like status, and retrieve all liked songs.
- **Listening History:** Record listening events and retrieve a user's history.
- **Date-Based History:** Retrieve listening records for a specific date.
- **Listening Statistics:** Count play events for a user on a particular date.
- **MongoDB Integration:** Store users, songs, artists, albums, playlists, likes, and history records.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API and routing |
| MongoDB | NoSQL database |
| Mongoose | MongoDB object modeling |
| JSON Web Token (JWT) | Authentication |
| bcrypt | Password hashing |
| dotenv | Environment variable management |
| Thunder Client | API testing |

## 📁 Project Structure

```text
sonae_backend/
├── server.js
├── package.json
├── package-lock.json
├── .env                  # Local secrets; not committed
├── .gitignore
└── src/
    ├── config/
    │   └── db.js
    ├── controllers/
    ├── middleware/
    │   └── authMiddleware.js
    ├── models/
    │   ├── user.js
    │   ├── artist.js
    │   ├── album.js
    │   ├── song.js
    │   ├── playlist.js
    │   ├── like.js
    │   └── history.js
    ├── routes/
    └── services/
```

## ⚙️ Getting Started

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/) (version supported by your dependencies)
- npm
- A [MongoDB Atlas](https://www.mongodb.com/atlas) account or a local MongoDB instance
- [Git](https://git-scm.com/)

### 1. Clone the repository

```bash
git clone https://github.com/kushagradubey0550-gif/Sonae_Backend.git
cd Sonae_Backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```env
PORT=3000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_strong_random_secret
```

Replace the example values with your own local configuration. Never commit your `.env` file or expose database credentials and JWT secrets.

Ensure `server.js` loads environment variables using `dotenv` before accessing them.

### 4. Start the server

Use the start script defined in `package.json`. If your project does not have one yet, you can start the server with:

```bash
node server.js
```

The API should be available at:

```text
http://localhost:3000
```

Check the terminal for successful database connection and server startup messages.

## 🔐 Authentication

Protected endpoints require a valid JWT in the request header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

Obtain a token by logging in, then use it when calling protected endpoints.

## 📡 API Endpoints

Base URL: `http://localhost:3000`

All request bodies should use JSON where applicable. Protected endpoints require a valid Bearer token.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Log in and receive a JWT |

**Example registration body:**

```json
{
  "name": "Demo User",
  "email": "demo@example.com",
  "password": "your_password"
}
```

**Example login body:**

```json
{
  "email": "demo@example.com",
  "password": "your_password"
}
```

Use a test account when experimenting with the API.

### Playlists

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/playlists` | Create a playlist |
| GET | `/api/playlists` | Get the authenticated user's playlists |
| GET | `/api/playlists/:playlistId` | Get a single playlist |
| PATCH | `/api/playlists/:playlistId` | Rename a playlist |
| DELETE | `/api/playlists/:playlistId` | Delete a playlist |
| POST | `/api/playlists/:playlistId/songs` | Add a song to a playlist |
| DELETE | `/api/playlists/:playlistId/songs/:songId` | Remove a song from a playlist |

**Create playlist body:**

```json
{
  "name": "My Favorites"
}
```

**Add song body:**

```json
{
  "songId": "YOUR_MONGODB_SONG_OBJECT_ID"
}
```

Playlist ownership is determined by the authenticated user.

### Liked Songs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/:songId` | Like a song |
| DELETE | `/:songId` | Unlike a song |
| GET | `/:songId` | Check whether a song is liked |
| GET | `/api/all-liked-songs/liked-songs` | Retrieve all liked songs |

The first three endpoints use the base path configured for your likes router. Verify that router's mount path in `server.js` before calling them.

The all-liked-songs endpoint returns the authenticated user's liked songs, including populated song information where available.

### Listening History

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/history/:songId` | Record a listening event |
| GET | `/api/history` | Retrieve listening history |
| GET | `/api/history/:date` | Retrieve history for a date |
| GET | `/api/listen-count/:date` | Count plays for a date |

The listening-count route assumes its router is mounted at `/api`. If your mount path differs, adjust the URL accordingly.

Use dates in `YYYY-MM-DD` format. Date-based queries are intended to use Indian Standard Time (IST) day boundaries.

Each history document represents a play event. Replaying a song can create another history record.

### Songs and Artists — Testing Routes

The current backend includes temporary routes for creating song and artist documents to test playlist, likes, and history functionality.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/artists` | Create an artist record |
| POST | `/api/songs` | Create a song record |

These routes are for development and testing. Confirm their router mount paths and access controls in your current implementation before using them outside your local environment.

## 🗄️ Data Models

The backend currently defines Mongoose models for:

- **User:** Name, email, hashed password, and timestamps.
- **Artist:** External identifier, name, and genre.
- **Album:** External identifier, title, artist reference, and release date.
- **Song:** External identifier, title, artist reference, album reference, and duration.
- **Playlist:** Name, owner reference, and song references.
- **Like:** User and song references, with a compound unique index planned or defined to prevent duplicate likes.
- **History:** User, song, and timestamp for each play event.

## 🧪 Testing

API endpoints can be tested using [Thunder Client](https://www.thunderclient.com/) or Postman.

Recommended test sequence:

1. Register a test user.
2. Log in and obtain a JWT.
3. Create a test artist and song.
4. Create a playlist and add a song.
5. Like and unlike the song.
6. Create listening-history records and test date-based retrieval and play counts.
7. Verify that users cannot modify another user's playlists.

## 🔮 Planned Improvements

- Integrate the JioSaavn API wrapper for music search and metadata retrieval.
- Normalize external song and artist metadata.
- Improve request validation and error handling.
- Add pagination for large history and playlist responses.
- Add automated API tests.
- Integrate the backend with a React Native mobile application.
- Implement music playback and record history when playback starts successfully.
- Improve production security, logging, and deployment configuration.

## 🔒 Security Notes

- Environment variables and secrets must remain outside version control.
- Passwords are hashed before storage.
- Protected endpoints use JWT authentication.
- Resource ownership should be verified before modifying user-owned data.
- Temporary testing endpoints should be reviewed before production deployment.
- Do not commit real credentials, access tokens, private user data, or production database records.

## 👨‍💻 Development

This project is being developed incrementally, with features implemented and tested before integrating the external music API and mobile application.

Contributions, suggestions, and feedback are welcome.

---

**SONAE Backend** — Building the foundation for a music streaming experience.

