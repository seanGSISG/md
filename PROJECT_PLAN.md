# MarkdownBin - Project Implementation Plan

## Executive Summary

MarkdownBin is a secure, self-hostable Markdown pastebin application built with Node.js, Express, and SQLite. This plan outlines a comprehensive approach to building a production-ready application with password-protected editing, automatic expiration, and modern security features.

---

## 1. Research Findings & Reference Projects

### Key Open Source Projects Analyzed

#### 1.1 **Kunniii/simple_pastebin**
- **Tech Stack**: Node.js + Express
- **Storage**: File-based (text files)
- **Key Feature**: Content-addressed storage using SHA-256 hashing
- **Lessons**: Simple architecture, good for understanding basic pastebin flow
- **Limitation**: No database, file-based only
- **GitHub**: https://github.com/Kunniii/simple_pastebin

#### 1.2 **JoeBiellik/paste**
- **Tech Stack**: Node.js + Koa + MongoDB
- **Frontend**: Pug templates, Bootstrap
- **Syntax Highlighting**: Prism.js
- **Key Features**:
  - Nanoid for URL generation
  - Docker containerization
  - Expiration support
  - CLI-friendly
- **Limitation**: No authentication/password protection
- **GitHub**: https://github.com/JoeBiellik/paste

#### 1.3 **vinc/paste.vinc.cc**
- **Tech Stack**: Ruby on Rails (not Node.js)
- **Key Features**:
  - Client-side encryption with libsodium.js
  - Markdown support with CommonMark
  - Rate limiting
  - Security-focused design
- **Lessons**: Excellent security patterns to adapt
- **GitHub**: https://github.com/vinc/paste.vinc.cc

#### 1.4 **PrivateBin**
- **Tech Stack**: PHP (not Node.js)
- **Key Features**:
  - Zero-knowledge encryption
  - Password protection
  - Burn-after-reading
  - SQLite support
- **Lessons**: Gold standard for security in pastebins
- **GitHub**: https://github.com/PrivateBin/PrivateBin

### Library & Framework Insights

#### Markdown Processing
- **marked.js**: Current recommended library for Markdown parsing
- **Integration Pattern**: Use with `marked-highlight` extension for syntax highlighting
- **Security**: marked v8.0.0+ removed built-in sanitize, requires external sanitization

#### Security Sanitization
- **DOMPurify**: Industry standard for HTML sanitization
- **Integration**: Use `isomorphic-dompurify` for Node.js + browser compatibility
- **Pattern**: `marked.use({ hooks: { postprocess: (html) => DOMPurify.sanitize(html) } })`
- **Alternative**: `safe-marked` library (combines marked + DOMPurify automatically)
- **Reference**: https://github.com/azu/safe-marked

#### Syntax Highlighting
- **highlight.js**: Most popular, language auto-detection
- **Integration**: Works well with marked through `marked-highlight`
- **Modern API**: `hljs.highlight(code, { language: lang }).value`

#### CSS Framework
- **Pico.css**: Minimal, semantic, class-less CSS framework
- **Size**: ~10KB minified
- **Philosophy**: Styles HTML elements directly, minimal classes
- **Examples**: https://github.com/picocss/examples
- **Perfect for**: Simple, clean pastebin UI

#### Password Hashing
- **bcrypt**: Industry standard (kelektiv/node.bcrypt.js)
- **Best Practice**: 12 salt rounds for production
- **GitHub**: https://github.com/kelektiv/node.bcrypt.js

---

## 2. Technical Architecture

### 2.1 Technology Stack

```
Backend:
├── Runtime: Node.js (v18+ LTS recommended)
├── Framework: Express.js 4.x
├── Database: SQLite3 (better-sqlite3 package)
├── Password Hashing: bcrypt
└── Environment Management: dotenv

Frontend:
├── Templating: EJS (Embedded JavaScript templates)
├── CSS Framework: Pico.css
├── Markdown Rendering: marked.js + marked-highlight
├── Syntax Highlighting: highlight.js
├── HTML Sanitization: DOMPurify (isomorphic-dompurify)
└── Client JavaScript: Vanilla JS (ES6+)

DevOps:
├── Containerization: Docker + Docker Compose
├── Process Management: PM2 (optional, for production)
└── Version Control: Git
```

### 2.2 Database Schema

```sql
-- Pastes Table
CREATE TABLE pastes (
  id TEXT PRIMARY KEY,           -- Short unique ID (e.g., 'aK8sN2fP')
  title TEXT,                    -- Optional paste title
  content TEXT NOT NULL,         -- Raw markdown content
  password_hash TEXT NOT NULL,   -- bcrypt hash of edit password
  created_at INTEGER NOT NULL,   -- Unix timestamp
  expires_at INTEGER,            -- Unix timestamp (NULL = never expires)
  view_count INTEGER DEFAULT 0,  -- Track views
  last_viewed_at INTEGER         -- Last view timestamp
);

-- Indexes for performance
CREATE INDEX idx_expires_at ON pastes(expires_at);
CREATE INDEX idx_created_at ON pastes(created_at);
```

### 2.3 URL Generation Strategy

**Library**: `nanoid` (same as JoeBiellik/paste)
- **Length**: 8 characters (collision-resistant)
- **Character set**: URL-safe (A-Za-z0-9_-)
- **Example URLs**: `/paste/aK8sN2fP`, `/paste/xB9mQ4pL`

### 2.4 Application Structure

```
markdownbin/
├── src/
│   ├── app.js                 # Express app setup
│   ├── server.js              # Server entry point
│   ├── config/
│   │   ├── database.js        # SQLite connection & initialization
│   │   └── config.js          # App configuration
│   ├── routes/
│   │   ├── index.js           # Route aggregator
│   │   ├── paste.js           # Paste CRUD routes
│   │   └── api.js             # API endpoints (optional)
│   ├── controllers/
│   │   └── pasteController.js # Business logic
│   ├── middleware/
│   │   ├── errorHandler.js    # Error handling
│   │   ├── rateLimiter.js     # Rate limiting
│   │   └── sanitize.js        # Input sanitization
│   ├── services/
│   │   ├── pasteService.js    # Paste operations
│   │   ├── passwordService.js # Password hashing/verification
│   │   └── expirationService.js # Expiration cleanup
│   └── utils/
│       ├── idGenerator.js     # nanoid wrapper
│       └── timeUtils.js       # Time/expiration helpers
├── public/
│   ├── css/
│   │   ├── pico.min.css       # Pico.css framework
│   │   └── custom.css         # Custom styles
│   ├── js/
│   │   ├── vendor/
│   │   │   ├── marked.min.js
│   │   │   ├── highlight.min.js
│   │   │   └── purify.min.js
│   │   └── app.js             # Client-side logic
│   └── highlight-themes/
│       └── github-dark.css    # Syntax highlighting theme
├── views/
│   ├── layout.ejs             # Main layout template
│   ├── home.ejs               # Create paste form
│   ├── view.ejs               # View paste (rendered)
│   ├── raw.ejs                # Raw paste view
│   ├── edit.ejs               # Edit paste form
│   └── error.ejs              # Error page
├── data/
│   └── pastes.db              # SQLite database (gitignored)
├── .env.example               # Environment template
├── .env                       # Environment variables (gitignored)
├── .dockerignore
├── Dockerfile
├── docker-compose.yml
├── package.json
├── .gitignore
└── README.md
```

---

## 3. Implementation Phases

### Phase 1: Project Setup & Foundation (Priority: CRITICAL)

**Duration Estimate**: Foundation work

#### Tasks:
1. **Initialize Node.js Project**
   ```bash
   npm init -y
   npm install express sqlite3 better-sqlite3 bcrypt nanoid dotenv ejs
   npm install --save-dev nodemon
   ```

2. **Install Frontend Dependencies**
   ```bash
   npm install marked marked-highlight highlight.js isomorphic-dompurify
   ```

3. **Setup Project Structure**
   - Create directory structure as outlined above
   - Initialize Git repository
   - Create `.gitignore` (exclude `node_modules/`, `data/`, `.env`)

4. **Database Initialization**
   - Create `database.js` with SQLite connection
   - Implement schema creation script
   - Add database migration support (optional: use `node-sqlite3-migrations`)

5. **Environment Configuration**
   - Create `.env.example` with:
     ```
     PORT=3000
     NODE_ENV=development
     DATABASE_PATH=./data/pastes.db
     BCRYPT_ROUNDS=12
     CLEANUP_INTERVAL=300000
     ```

### Phase 2: Core Backend Development (Priority: HIGH)

#### 2.1 Database Layer
- **File**: `src/config/database.js`
- **Implementation**:
  - SQLite connection with `better-sqlite3` (synchronous, faster)
  - Initialize tables on startup
  - Export database instance

#### 2.2 Services Layer

**Password Service** (`src/services/passwordService.js`):
```javascript
const bcrypt = require('bcrypt');

async function hashPassword(password) {
  return bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS));
}

async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}
```

**Paste Service** (`src/services/pasteService.js`):
- `createPaste(title, content, password, expiresIn)`
- `getPasteById(id)`
- `updatePaste(id, content, password)`
- `deletePaste(id, password)`
- `incrementViewCount(id)`

**Expiration Service** (`src/services/expirationService.js`):
- Background job to clean up expired pastes
- Run every 5 minutes (configurable)
- Delete pastes where `expires_at < NOW()`

#### 2.3 Routes & Controllers

**Routes** (`src/routes/paste.js`):
```javascript
GET  /                    -> Home page (create form)
POST /paste               -> Create new paste
GET  /paste/:id           -> View paste (rendered Markdown)
GET  /paste/:id/raw       -> View raw content
POST /paste/:id/edit      -> Show edit form (requires password)
PUT  /paste/:id           -> Update paste (requires password)
DELETE /paste/:id         -> Delete paste (requires password)
```

### Phase 3: Frontend Development (Priority: HIGH)

#### 3.1 Templates (EJS)

**home.ejs** - Create Paste Form:
- Large textarea (autosize.js for UX)
- Optional title field
- Password input (required)
- Expiration dropdown: [10 min, 1 hour, 1 day, 1 week, Never]
- Submit button (Ctrl+Enter shortcut)

**view.ejs** - View Paste:
- Display title and metadata (created date, expires date)
- Rendered Markdown content (client-side with marked.js)
- Tabs: "Rendered" | "Raw"
- Buttons: "Edit" | "Delete" | "Copy URL"
- View counter

**edit.ejs** - Edit Paste:
- Password prompt modal
- Pre-filled textarea with existing content
- Save/Delete buttons

#### 3.2 Client-Side JavaScript (`public/js/app.js`)

**Key Functions**:
```javascript
// Markdown rendering with sanitization
function renderMarkdown(content) {
  const rawHtml = marked.parse(content, {
    highlight: (code, lang) => {
      return hljs.highlight(code, { language: lang }).value;
    }
  });
  return DOMPurify.sanitize(rawHtml);
}

// Tab switching (Rendered/Raw)
function setupTabs() { /* ... */ }

// Password prompt for edit/delete
function promptPassword() { /* ... */ }

// Auto-resize textarea
function setupAutoResize() { /* ... */ }
```

#### 3.3 Styling (Pico.css + Custom)

**custom.css**:
- Paste container styling
- Code block enhancements
- Button styling
- Modal for password prompt
- Responsive design tweaks

### Phase 4: Security Implementation (Priority: CRITICAL)

#### 4.1 Password Protection
- **Edit Password**: Hash with bcrypt (12 rounds) before storage
- **Verification**: Compare submitted password hash before allowing edit/delete
- **No Recovery**: If password is lost, paste cannot be edited (by design)

#### 4.2 XSS Prevention
- **Server-side**: Sanitize inputs with `validator.js` or `sanitize-html`
- **Client-side**: DOMPurify sanitization AFTER Markdown rendering
- **Implementation**:
  ```javascript
  marked.use({
    hooks: {
      postprocess: (html) => DOMPurify.sanitize(html)
    }
  });
  ```

#### 4.3 Rate Limiting
- **Library**: `express-rate-limit`
- **Configuration**:
  ```javascript
  const createLimiter = rateLimit({
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 10, // 10 pastes per IP
    message: 'Too many pastes created, please try again later'
  });
  ```

#### 4.4 Input Validation
- **Library**: `express-validator`
- **Validations**:
  - Content: Max 100KB (configurable)
  - Title: Max 200 characters, optional
  - Password: Min 4 characters (configurable)
  - Expiration: Must be valid option from dropdown

#### 4.5 SQL Injection Prevention
- **Method**: Prepared statements (parameterized queries)
- `better-sqlite3` automatically uses prepared statements

#### 4.6 CSRF Protection (Optional, for production)
- **Library**: `csurf`
- Add CSRF tokens to all forms

### Phase 5: Expiration & Cleanup (Priority: MEDIUM)

#### Implementation Strategy
1. **On-Access Cleanup**: Check expiration when paste is requested
   ```javascript
   if (paste.expires_at && paste.expires_at < Date.now()) {
     deletePaste(paste.id);
     return 404;
   }
   ```

2. **Background Cleanup**: Periodic job
   ```javascript
   setInterval(() => {
     const now = Date.now();
     db.prepare('DELETE FROM pastes WHERE expires_at IS NOT NULL AND expires_at < ?')
       .run(now);
   }, 5 * 60 * 1000); // Every 5 minutes
   ```

#### Expiration Options
```javascript
const EXPIRATION_OPTIONS = {
  '10m': 10 * 60 * 1000,
  '1h': 60 * 60 * 1000,
  '1d': 24 * 60 * 60 * 1000,
  '1w': 7 * 24 * 60 * 60 * 1000,
  'never': null
};
```

### Phase 6: Docker Containerization (Priority: HIGH)

#### 6.1 Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy application
COPY . .

# Create data directory
RUN mkdir -p /app/data

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Run application
CMD ["node", "src/server.js"]
```

#### 6.2 docker-compose.yml

```yaml
version: '3.8'

services:
  markdownbin:
    build: .
    container_name: markdownbin
    restart: unless-stopped
    ports:
      - "3000:3000"
    volumes:
      - ./data:/app/data
    environment:
      - NODE_ENV=production
      - PORT=3000
      - DATABASE_PATH=/app/data/pastes.db
      - BCRYPT_ROUNDS=12
    healthcheck:
      test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost:3000/health"]
      interval: 30s
      timeout: 3s
      retries: 3
```

#### 6.3 Docker Best Practices
- Use `.dockerignore` to exclude `node_modules/`, `data/`, `.env`
- Multi-stage builds (optional, for smaller image)
- Run as non-root user (add `USER node`)
- Volume for persistent data (`./data:/app/data`)

### Phase 7: Documentation (Priority: MEDIUM)

#### 7.1 README.md Structure

```markdown
# MarkdownBin

A secure, self-hostable Markdown pastebin with password-protected editing.

## Features
- Full Markdown support with syntax highlighting
- Password-protected editing and deletion
- Automatic expiration (10m, 1h, 1d, 1w, never)
- SQLite database (no external dependencies)
- Docker support
- Lightweight and fast

## Quick Start

### Local Development
1. Clone repository
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env`
4. Run: `npm run dev`
5. Open: http://localhost:3000

### Docker Deployment
1. Clone repository
2. Run: `docker-compose up -d`
3. Open: http://localhost:3000

## Configuration
[Environment variables explanation]

## Security
[Security features and best practices]

## API Documentation
[Optional: API endpoints for CLI usage]

## License
MIT
```

#### 7.2 Additional Documentation
- **CONTRIBUTING.md**: Contribution guidelines
- **SECURITY.md**: Security policy and vulnerability reporting
- **API.md**: API documentation for CLI usage (curl examples)

### Phase 8: Testing & Quality Assurance (Priority: MEDIUM)

#### 8.1 Testing Strategy

**Unit Tests** (Jest + Supertest):
```bash
npm install --save-dev jest supertest
```

**Test Coverage**:
- Password hashing/verification
- Paste CRUD operations
- Expiration logic
- Input validation
- XSS sanitization

**Integration Tests**:
- Full request/response cycle
- Database operations
- Authentication flow

#### 8.2 Code Quality Tools

```bash
npm install --save-dev eslint prettier
```

**ESLint Config**:
- Use `eslint-config-airbnb-base`
- Enforce consistent code style

**Prettier**:
- Auto-format on save
- Consistent formatting across team

### Phase 9: Production Hardening (Priority: HIGH)

#### 9.1 Security Headers
```javascript
const helmet = require('helmet');
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"], // For marked.js
      styleSrc: ["'self'", "'unsafe-inline'"],
    }
  }
}));
```

#### 9.2 Logging
```javascript
const morgan = require('morgan');
const winston = require('winston');

// HTTP request logging
app.use(morgan('combined'));

// Application logging
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});
```

#### 9.3 Error Handling
- Global error handler middleware
- Graceful shutdown on SIGTERM/SIGINT
- Proper HTTP status codes
- User-friendly error messages (no stack traces in production)

#### 9.4 Performance Optimization
- Gzip compression (`compression` middleware)
- Static asset caching
- Database query optimization (indexes)
- Consider Redis for rate limiting (optional)

---

## 4. Recommended GitHub Projects to Reference

### Direct Inspiration
1. **Kunniii/simple_pastebin** - Simple architecture reference
   - https://github.com/Kunniii/simple_pastebin

2. **JoeBiellik/paste** - Feature set and structure
   - https://github.com/JoeBiellik/paste

### Security Patterns
3. **vinc/paste.vinc.cc** - Security best practices
   - https://github.com/vinc/paste.vinc.cc

4. **PrivateBin/PrivateBin** - Password protection patterns
   - https://github.com/PrivateBin/PrivateBin

### Libraries & Tools
5. **azu/safe-marked** - Secure Markdown rendering
   - https://github.com/azu/safe-marked

6. **picocss/examples** - Pico.css templates
   - https://github.com/picocss/examples

7. **kelektiv/node.bcrypt.js** - Password hashing
   - https://github.com/kelektiv/node.bcrypt.js

### Learning Resources
8. **marked.js documentation** - Markdown parsing
   - https://marked.js.org/using_advanced

9. **highlight.js documentation** - Syntax highlighting
   - https://highlightjs.org/

10. **DOMPurify integration** - XSS prevention
    - https://github.com/markedjs/marked/discussions/1232

---

## 5. Development Workflow

### 5.1 Git Workflow
```bash
# Feature development
git checkout -b feature/paste-creation
# ... make changes ...
git commit -m "feat: implement paste creation endpoint"
git push origin feature/paste-creation
```

### 5.2 Commit Message Convention
Use conventional commits:
- `feat:` - New features
- `fix:` - Bug fixes
- `docs:` - Documentation
- `style:` - Code style changes
- `refactor:` - Code refactoring
- `test:` - Tests
- `chore:` - Build/tooling

### 5.3 Development Scripts (`package.json`)
```json
{
  "scripts": {
    "start": "node src/server.js",
    "dev": "nodemon src/server.js",
    "test": "jest",
    "test:watch": "jest --watch",
    "lint": "eslint src/",
    "format": "prettier --write \"src/**/*.js\"",
    "docker:build": "docker build -t markdownbin .",
    "docker:run": "docker run -p 3000:3000 markdownbin"
  }
}
```

---

## 6. Potential Enhancements (Future Scope)

### 6.1 Nice-to-Have Features
- **Paste History**: Track revisions with timestamps
- **Syntax Detection**: Auto-detect language for code blocks
- **Paste Cloning**: Duplicate existing pastes
- **Custom URLs**: Allow custom slugs (instead of random IDs)
- **API Keys**: For programmatic access
- **Burn After Reading**: Delete after first view
- **Statistics Dashboard**: Admin panel with usage stats

### 6.2 Advanced Features
- **User Accounts**: Optional user registration for paste management
- **Collections**: Group related pastes
- **Encryption**: Client-side encryption (like PrivateBin)
- **Collaboration**: Real-time collaborative editing
- **Comments**: Threaded discussions on pastes
- **Search**: Full-text search across pastes (requires different DB or search engine)

### 6.3 Infrastructure
- **Redis Caching**: Cache frequently accessed pastes
- **CDN Integration**: Serve static assets via CDN
- **Load Balancing**: Horizontal scaling with multiple instances
- **Database Migration**: PostgreSQL for production scale
- **Object Storage**: Store large pastes in S3/MinIO

---

## 7. Security Considerations Summary

### 7.1 OWASP Top 10 Mitigations

| Vulnerability | Mitigation |
|---------------|------------|
| **Injection** | Parameterized queries (better-sqlite3), input validation |
| **Broken Authentication** | bcrypt password hashing, secure session management |
| **XSS** | DOMPurify sanitization, Content Security Policy headers |
| **Insecure Design** | Rate limiting, password requirements, expiration |
| **Security Misconfiguration** | Helmet.js, secure defaults, environment variables |
| **Vulnerable Components** | Regular `npm audit`, dependency updates |
| **Identification/Auth Failures** | Password verification before edit/delete |
| **Software/Data Integrity** | Input validation, CSRF tokens (optional) |
| **Logging Failures** | Winston logging, error tracking |
| **SSRF** | No external URL fetching (not applicable) |

### 7.2 Security Checklist
- [ ] All passwords hashed with bcrypt (12+ rounds)
- [ ] DOMPurify sanitization on all Markdown rendering
- [ ] Rate limiting on paste creation
- [ ] Input validation (length, format)
- [ ] Parameterized database queries
- [ ] Helmet.js security headers
- [ ] HTTPS in production (reverse proxy: nginx/Caddy)
- [ ] No sensitive data in logs
- [ ] Environment variables for secrets
- [ ] Regular security updates (`npm audit`)

---

## 8. Deployment Checklist

### 8.1 Pre-Deployment
- [ ] Set `NODE_ENV=production`
- [ ] Configure proper `BCRYPT_ROUNDS` (12 recommended)
- [ ] Set up SSL/TLS certificate (Let's Encrypt)
- [ ] Configure reverse proxy (nginx/Caddy)
- [ ] Set up firewall rules
- [ ] Configure backup strategy for SQLite database
- [ ] Set up monitoring (Uptime Kuma, Prometheus)
- [ ] Configure log rotation

### 8.2 Docker Deployment
- [ ] Build production image: `docker build -t markdownbin .`
- [ ] Test container locally
- [ ] Set up volume for persistent data
- [ ] Configure restart policy: `unless-stopped`
- [ ] Set up health checks
- [ ] Configure resource limits (optional)

### 8.3 Post-Deployment
- [ ] Verify all endpoints work
- [ ] Test paste creation/viewing/editing
- [ ] Verify password protection
- [ ] Test expiration cleanup
- [ ] Monitor logs for errors
- [ ] Set up automated backups
- [ ] Document any production-specific configuration

---

## 9. Success Metrics

### 9.1 Performance Targets
- **Page Load**: < 500ms (first contentful paint)
- **Paste Creation**: < 200ms (server response)
- **Database Queries**: < 50ms (average)
- **Markdown Rendering**: < 100ms (client-side)

### 9.2 Quality Metrics
- **Test Coverage**: > 80%
- **Lighthouse Score**: > 90 (Performance, Accessibility, Best Practices)
- **Zero Critical Vulnerabilities**: `npm audit`
- **Code Quality**: ESLint with no errors

---

## 10. Timeline & Prioritization

### MVP (Minimum Viable Product)
**Estimated Effort**: ~2-3 days focused development

**Must-Have Features**:
1. ✅ Paste creation with Markdown support
2. ✅ Password-protected editing
3. ✅ View rendered/raw content
4. ✅ Basic expiration (without background cleanup)
5. ✅ SQLite database
6. ✅ Docker deployment

### Version 1.0 (Production-Ready)
**Estimated Effort**: +1-2 days

**Additional Features**:
1. ✅ Rate limiting
2. ✅ Input validation & sanitization
3. ✅ Security headers (Helmet.js)
4. ✅ Error handling & logging
5. ✅ Background expiration cleanup
6. ✅ Comprehensive README
7. ✅ Health check endpoint

### Version 1.1+ (Enhancements)
**Estimated Effort**: Ongoing

**Nice-to-Have**:
1. ⭐ API endpoints for CLI usage
2. ⭐ Paste statistics (view counter)
3. ⭐ Syntax auto-detection
4. ⭐ Custom URL slugs
5. ⭐ Admin dashboard

---

## 11. Risk Assessment

### Technical Risks
| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| SQLite performance at scale | High | Medium | Add indexes, consider PostgreSQL migration path |
| XSS vulnerabilities | Critical | Low | DOMPurify + CSP headers + testing |
| Password brute-force | High | Medium | Rate limiting + strong password requirements |
| Database corruption | High | Low | Regular backups, WAL mode for SQLite |
| npm dependency vulnerabilities | Medium | Medium | Regular `npm audit`, automated updates |

### Operational Risks
| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| Data loss | Critical | Low | Automated backups, volume persistence |
| DDoS attacks | High | Medium | Rate limiting, cloudflare/proxy |
| Storage exhaustion | Medium | Medium | Paste size limits, expiration enforcement |
| GDPR compliance | Medium | Low | Privacy policy, data retention policy |

---

## 12. Conclusion

This plan provides a comprehensive roadmap for building MarkdownBin, a secure and self-hostable Markdown pastebin. The project leverages proven open-source patterns from projects like **simple_pastebin** and **JoeBiellik/paste**, while incorporating security best practices from **PrivateBin** and **paste.vinc.cc**.

### Key Takeaways
1. **Simple Tech Stack**: Node.js + Express + SQLite keeps deployment simple
2. **Security First**: bcrypt + DOMPurify + rate limiting + input validation
3. **Modern Frontend**: Pico.css + marked.js + highlight.js for clean UX
4. **Docker-Ready**: Easy deployment with Docker Compose
5. **Production-Hardened**: Helmet.js, logging, error handling, health checks

### Next Steps
1. Initialize project structure (Phase 1)
2. Implement core backend (Phase 2)
3. Build frontend templates (Phase 3)
4. Add security features (Phase 4)
5. Containerize with Docker (Phase 6)
6. Deploy and test

### Resources
- **GitHub Research**: 10+ analyzed projects
- **Library Documentation**: marked.js, highlight.js, DOMPurify, Pico.css
- **Security References**: OWASP Top 10, bcrypt best practices
- **Deployment Guides**: Docker, docker-compose, nginx reverse proxy

---

**Project Plan Version**: 1.0
**Last Updated**: 2025-11-22
**Status**: Ready for Implementation
