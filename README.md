# MarkdownBin

A secure, self-hostable Markdown pastebin with password-protected editing capabilities.

## Features

- **Full Markdown Support**: Render beautiful Markdown with syntax highlighting for code blocks
- **Password Protection**: Secure your pastes with bcrypt-hashed passwords for editing and deletion
- **Automatic Expiration**: Set paste lifetimes (10 minutes, 1 hour, 1 day, 1 week, or never)
- **SQLite Database**: Simple, file-based database with no external dependencies
- **Docker Ready**: Easy deployment with Docker and Docker Compose
- **Security First**: XSS prevention with DOMPurify, rate limiting, and secure headers
- **Lightweight**: Minimal dependencies, fast performance

## Quick Start

### Prerequisites

- Node.js 18+ and npm 9+
- Docker (optional, for containerized deployment)

### Local Development

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd md
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env as needed
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   ```
   http://localhost:3000
   ```

### Docker Deployment

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd md
   ```

2. **Start with Docker Compose**
   ```bash
   docker-compose up -d
   ```

3. **Open your browser**
   ```
   http://localhost:3000
   ```

4. **View logs**
   ```bash
   npm run docker:logs
   ```

## Usage

### Creating a Paste

1. Visit the home page
2. Enter your Markdown content
3. Optionally add a title
4. Set a password for editing/deletion
5. Choose an expiration time
6. Click "Create Paste"

### Editing a Paste

1. View the paste you want to edit
2. Click the "Edit" button
3. Enter your password
4. Modify the content
5. Save changes

### API Usage

For programmatic access via CLI (curl, scripts), see the comprehensive [API.md](API.md) documentation with examples for:
- Creating pastes from command line
- Retrieving raw content
- Updating and deleting pastes
- Batch operations

For detailed implementation information, see [PROJECT_PLAN.md](PROJECT_PLAN.md).

## Documentation

- **[API.md](API.md)**: Complete API documentation with curl examples for CLI usage
- **[PROJECT_PLAN.md](PROJECT_PLAN.md)**: Comprehensive implementation plan with phases, architecture, and technical details
- **[RESOURCES.md](RESOURCES.md)**: Curated list of GitHub projects, libraries, and learning resources

## Technology Stack

**Backend:**
- Node.js + Express.js
- SQLite3 (better-sqlite3)
- bcrypt for password hashing

**Frontend:**
- Pico.css for styling
- marked.js for Markdown rendering
- highlight.js for syntax highlighting
- DOMPurify for XSS prevention

**DevOps:**
- Docker + Docker Compose
- PM2 (optional, for production)

## Security Features

- **Password Hashing**: bcrypt with 12 salt rounds
- **XSS Prevention**: DOMPurify sanitization
- **Rate Limiting**: Protection against brute-force attacks
- **Input Validation**: Strict validation on all inputs
- **Security Headers**: Helmet.js middleware
- **Parameterized Queries**: SQL injection prevention

## Configuration

Environment variables can be configured in `.env` file (copy from `.env.example`):

### Core Settings
- `PORT`: Server port (default: 3000)
- `NODE_ENV`: Environment mode (`development` or `production`)
- `DATABASE_PATH`: SQLite database file location (default: `./data/pastes.db`)

### Security Settings
- `BCRYPT_ROUNDS`: Password hashing complexity (default: 12)
- `MIN_PASSWORD_LENGTH`: Minimum password length (default: 4)

### Rate Limiting
- `RATE_LIMIT_WINDOW_MS`: Rate limit time window in milliseconds (default: 600000 = 10 minutes)
- `RATE_LIMIT_MAX_REQUESTS`: Maximum requests per window (default: 10)

### Content Limits
- `MAX_PASTE_SIZE_KB`: Maximum paste size in KB (default: 100)
- `MAX_TITLE_LENGTH`: Maximum title length in characters (default: 200)

### Cleanup
- `CLEANUP_INTERVAL`: Expired paste cleanup interval in milliseconds (default: 300000 = 5 minutes)

## Contributing

Contributions are welcome! Please read the contribution guidelines before submitting pull requests.

## License

MIT License - see LICENSE file for details

## Acknowledgments

This project was inspired by and references the following excellent open-source projects:

- [Kunniii/simple_pastebin](https://github.com/Kunniii/simple_pastebin) - Simple architecture reference
- [JoeBiellik/paste](https://github.com/JoeBiellik/paste) - Feature set and Docker setup
- [vinc/paste.vinc.cc](https://github.com/vinc/paste.vinc.cc) - Security best practices
- [PrivateBin/PrivateBin](https://github.com/PrivateBin/PrivateBin) - Password protection patterns

See [RESOURCES.md](RESOURCES.md) for a complete list of references.
