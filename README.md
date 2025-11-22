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

## Project Status

This project is currently in the **planning and research phase**.

**Completed:**
- Comprehensive project plan (see [PROJECT_PLAN.md](PROJECT_PLAN.md))
- Resource documentation (see [RESOURCES.md](RESOURCES.md))
- Project structure design
- Technology stack selection

**Next Steps:**
- Phase 1: Project setup and foundation
- Phase 2: Core backend development
- Phase 3: Frontend development
- Phase 4: Security implementation
- Phase 5: Testing and deployment

For detailed implementation phases, see [PROJECT_PLAN.md](PROJECT_PLAN.md).

## Documentation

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

See `.env.example` for all available configuration options:

- `PORT`: Server port (default: 3000)
- `DATABASE_PATH`: SQLite database location
- `BCRYPT_ROUNDS`: Password hashing complexity (default: 12)
- `MAX_PASTE_SIZE_KB`: Maximum paste size in KB (default: 100)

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
