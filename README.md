# Vibe Editor

A mobile-friendly AI-powered IDE that runs locally in Termux on Android. Vibe Editor serves a lightweight web app from `server.js`, provides a local file workspace, chat-based NVIDIA AI assistant support, and an isolated live preview panel.

## Project Overview

Vibe Editor is built for a phone-only workflow. It uses a single Node.js Express server to serve static assets and proxy requests to the NVIDIA NIM API. The frontend is written in vanilla HTML, CSS, and ES module JavaScript so it can run directly in Chrome Mobile without build tools.

## Features

- Mobile-first 3-panel layout with Sidebar, AI Chat, and Live Preview
- Local file workspace stored in `localStorage`
- Virtual file explorer with create, rename, delete, and open support
- AI chat interface with streaming NVIDIA responses and markdown rendering
- Image and file attachments in chat, encoded for NVIDIA API use
- Isolated preview iframe with manual Run Code and Reload controls
- Settings modal for API key, base URL, model selection, tokens, temperature, theme, and font size
- Chat history saved in `localStorage` with export support
- Dark and light theme support with smooth transitions
- PWA manifest for installable web app behavior

## Folder Structure

```text
vibe-editor/
├── server.js              # Express server and reverse proxy routes
├── package.json           # Project metadata and dependencies
├── manifest.json          # PWA install manifest
├── index.html             # Main application shell
├── css/
│   └── style.css          # All layout and theme styles
└── js/
    ├── main.js            # App entry point and event wiring
    ├── api.js             # NVIDIA API proxy calls and stream handling
    ├── settings.js        # Settings storage and modal logic
    ├── theme.js           # Theme and font size management
    ├── editor.js          # Code editor and virtual file system
    ├── preview.js         # Live preview iframe logic
    ├── chat.js            # Chat UI, message rendering, and session flow
    ├── history.js         # Chat session history storage and restore
    ├── upload.js          # Attachment file/image processing
    └── ui.js              # Shared UI helpers (toast notifications)
```

## Technologies Used

- Node.js
- Express
- Vanilla HTML, CSS, JavaScript
- ES modules
- `localStorage` for local data persistence
- Chrome Mobile compatible UI
- NVIDIA NIM API via local proxy endpoint

## Installation

1. Install `nodejs` and `npm` in Termux:
   ```bash
   pkg install nodejs
   ```
2. Navigate to the project folder:
   ```bash
   cd /path/to/rxcist-
   ```
3. Install the dependency:
   ```bash
   npm install
   ```

## How to Run

Start the server with:

```bash
node server.js
```

Then open Chrome Mobile and visit:

```text
http://localhost:8080
```

## API / Setup Instructions

- The app uses `server.js` as a reverse proxy for NVIDIA requests.
- The proxy endpoint is available at `/proxy?url=...`.
- Configure your NVIDIA API key in the Settings panel.
- The default base URL is:
  `https://integrate.api.nvidia.com/v1`
- On first use, open Settings and enter your API key, then choose a model and save.
- Use the Test Connection button to verify the proxy can reach the NVIDIA models endpoint.

## Important Files

- `server.js` — serves static files and proxies GET/POST requests to the NVIDIA API with CORS support and a 120-second timeout.
- `index.html` — root page that loads the web app and applies the saved theme before paint.
- `css/style.css` — responsive layout, mobile stack behavior, theming, and component styles.
- `js/api.js` — builds proxy requests, handles streaming responses, and provides model list fetch.
- `js/chat.js` — orchestrates chat message state, attachments, AI responses, and session saving.
- `js/editor.js` — provides the code editor UI, line numbers, and workspace file operations.
- `js/preview.js` — executes selected code blocks in an isolated iframe sandbox.
- `js/settings.js` — saves and restores user configuration options.

## Future Improvements

- Add more robust syntax highlighting for the editor
- Support filesystem persistence via Termux filesystem APIs
- Add better error handling for streamed AI responses
- Implement a proper virtual scrolling list for large history data
- Add drag-resize support for panels on desktop/tablet views
- Improve attachment handling with file previews and labels
- Add keyboard navigation and focus management for mobile UI
- Add test coverage and automated end-to-end validation

## Notes

- This project is designed to run fully locally on Android using Termux and Chrome Mobile.
- No bundlers, build tools, or React-like frameworks are used.
- All app code is served from the same project directory.

