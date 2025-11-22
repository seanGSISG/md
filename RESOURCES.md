# MarkdownBin - Development Resources

This document catalogs all GitHub repositories, libraries, and resources to reference during the development of MarkdownBin.

---

## 1. Reference GitHub Projects

### 1.1 Direct Implementation References (Node.js Pastebins)

#### ⭐ Kunniii/simple_pastebin
- **URL**: https://github.com/Kunniii/simple_pastebin
- **Tech Stack**: Node.js, Express
- **Storage**: File-based (text files)
- **Key Features**:
  - Content-addressed storage using SHA-256 hashing
  - Simple, minimalist architecture
  - Deduplication (same content = same URL)
  - Multiple view formats (HTML, raw, shortened URLs)
- **What to Learn**:
  - Basic Express route structure
  - Simple paste creation/retrieval flow
  - URL generation patterns
- **Limitations**: No database, no authentication, file-based only
- **Use For**: Understanding basic pastebin flow, simple architecture patterns

#### ⭐ JoeBiellik/paste
- **URL**: https://github.com/JoeBiellik/paste
- **Tech Stack**: Node.js, Koa, MongoDB, Pug, Bootstrap, Prism.js
- **Key Features**:
  - Nanoid for URL generation
  - Expiration support
  - Docker containerization
  - CLI-friendly (curl/wget support)
  - Syntax highlighting with Prism.js
  - Auto-expanding textarea
  - Keyboard shortcuts (Ctrl+Enter)
- **What to Learn**:
  - Project structure (controllers, models, routes, views)
  - Expiration implementation
  - Docker setup
  - Client-side UX enhancements
- **Limitations**: No password protection, uses MongoDB (we use SQLite)
- **Use For**: Project structure, Docker setup, expiration logic, UX patterns

#### arcykong/pastebin
- **URL**: https://github.com/arcykong/pastebin
- **Tech Stack**: Node.js, Express, Docker
- **Storage**: In-memory (ephemeral)
- **What to Learn**: Docker setup, lightweight architecture
- **Use For**: Docker configuration reference

#### silvermete0r/pastebin_app_nodejs
- **URL**: https://github.com/silvermete0r/pastebin_app_nodejs
- **Tech Stack**: Node.js, Express, MongoDB, Tailwind CSS
- **What to Learn**: Modern frontend with Tailwind
- **Use For**: Frontend design inspiration (though we use Pico.css)

### 1.2 Security & Encryption Patterns

#### ⭐ vinc/paste.vinc.cc
- **URL**: https://github.com/vinc/paste.vinc.cc
- **Tech Stack**: Ruby on Rails (not Node.js, but excellent security patterns)
- **Key Features**:
  - Client-side encryption with libsodium.js
  - Markdown support (CommonMark + GFM)
  - Rate limiting (sophisticated: n+1 pastes per IP in 10^n seconds)
  - HTML filtering and security
  - 100KB paste size limit
- **What to Learn**:
  - Security-first design philosophy
  - Rate limiting patterns
  - Client-side encryption approach
  - Input sanitization strategies
- **Use For**: Security patterns, rate limiting strategies, encryption concepts

#### ⭐ PrivateBin/PrivateBin
- **URL**: https://github.com/PrivateBin/PrivateBin
- **Tech Stack**: PHP (not Node.js, but gold standard for secure pastebins)
- **Key Features**:
  - Zero-knowledge encryption (server never sees plaintext)
  - 256-bit AES encryption
  - Password protection
  - Burn-after-reading
  - SQLite support
  - Multiple storage backends
- **What to Learn**:
  - Password protection patterns
  - Database schema design
  - Zero-knowledge architecture (for future enhancement)
  - Security best practices
- **Use For**: Password protection flow, SQLite schema, security architecture

#### mdotshell/wastebin
- **URL**: https://github.com/mdotshell/wastebin
- **Tech Stack**: Rust, SQLite
- **Key Features**:
  - Lightweight and fast
  - SQLite backend
  - Minimal dependencies
- **What to Learn**: SQLite usage patterns, minimalist design
- **Use For**: SQLite implementation reference

---

## 2. Core Libraries & Frameworks

### 2.1 Backend Framework

#### Express.js
- **URL**: https://expressjs.com/
- **GitHub**: https://github.com/expressjs/express
- **Version**: 4.x (latest stable)
- **Why**: Industry standard, simple, well-documented
- **Install**: `npm install express`
- **Learn**: https://expressjs.com/en/starter/installing.html

### 2.2 Database

#### better-sqlite3
- **URL**: https://github.com/WiseLibs/better-sqlite3
- **Why**: Synchronous API, faster than async sqlite3, simpler code
- **Install**: `npm install better-sqlite3`
- **Documentation**: https://github.com/WiseLibs/better-sqlite3/wiki/API
- **Alternative**: `sqlite3` (async version)

### 2.3 Password Hashing

#### ⭐ bcrypt (kelektiv/node.bcrypt.js)
- **URL**: https://github.com/kelektiv/node.bcrypt.js
- **Why**: Industry standard, battle-tested, slow by design (resists brute-force)
- **Install**: `npm install bcrypt`
- **Best Practice**: 12 salt rounds for production
- **Example**:
  ```javascript
  const bcrypt = require('bcrypt');
  const hash = await bcrypt.hash(password, 12);
  const match = await bcrypt.compare(password, hash);
  ```
- **Documentation**: https://github.com/kelektiv/node.bcrypt.js#usage

### 2.4 Markdown Rendering

#### ⭐ marked.js
- **URL**: https://marked.js.org/
- **GitHub**: https://github.com/markedjs/marked
- **Why**: Fast, lightweight, extensible, widely used
- **Install**: `npm install marked`
- **Version**: v8.0.0+ (removed built-in sanitize, requires external sanitization)
- **Documentation**: https://marked.js.org/using_advanced
- **Key Pattern**: Use with `marked-highlight` for syntax highlighting

#### marked-highlight
- **URL**: https://github.com/markedjs/marked-highlight
- **Why**: Official extension for syntax highlighting integration
- **Install**: `npm install marked-highlight`
- **Example**:
  ```javascript
  import { marked } from 'marked';
  import markedHighlight from 'marked-highlight';
  import hljs from 'highlight.js';

  marked.use(markedHighlight({
    highlight(code, lang) {
      return hljs.highlight(code, { language: lang }).value;
    }
  }));
  ```

### 2.5 HTML Sanitization (XSS Prevention)

#### ⭐ DOMPurify (isomorphic-dompurify)
- **URL**: https://github.com/cure53/DOMPurify
- **Isomorphic Version**: https://github.com/kkomelin/isomorphic-dompurify
- **Why**: Industry standard, prevents XSS, works client + server
- **Install**: `npm install isomorphic-dompurify`
- **Example**:
  ```javascript
  import DOMPurify from 'isomorphic-dompurify';
  const clean = DOMPurify.sanitize(dirtyHtml);
  ```
- **Integration with marked**:
  ```javascript
  marked.use({
    hooks: {
      postprocess: (html) => DOMPurify.sanitize(html)
    }
  });
  ```
- **Reference Discussion**: https://github.com/markedjs/marked/discussions/1232

#### ⭐ safe-marked (Alternative: All-in-One)
- **URL**: https://github.com/azu/safe-marked
- **Why**: Combines marked + DOMPurify automatically, safe by default
- **Install**: `npm install safe-marked`
- **Example**:
  ```javascript
  import { safeMarked } from 'safe-marked';
  const html = safeMarked(markdown);
  ```
- **When to Use**: Simpler setup, less configuration needed

### 2.6 Syntax Highlighting

#### ⭐ highlight.js
- **URL**: https://highlightjs.org/
- **GitHub**: https://github.com/highlightjs/highlight.js
- **Why**: Auto language detection, 189+ languages, 242+ themes
- **Install**: `npm install highlight.js`
- **Modern API**: `hljs.highlight(code, { language: lang }).value`
- **Themes**: https://highlightjs.org/examples (choose one for `/public/highlight-themes/`)
- **Documentation**: https://highlightjs.readthedocs.io/

### 2.7 CSS Framework

#### ⭐ Pico.css
- **URL**: https://picocss.com/
- **GitHub**: https://github.com/picocss/pico
- **Examples**: https://github.com/picocss/examples
- **Why**: Minimal (10KB), semantic HTML, class-less, modern, responsive
- **Install**: Download minified CSS or use CDN
- **CDN**: `https://cdn.jsdelivr.net/npm/@picocss/pico@2/css/pico.min.css`
- **Philosophy**: Styles HTML elements directly, minimal classes needed
- **Examples to Study**:
  - https://picocss.github.io/examples/ (live examples)
  - https://github.com/picocss/examples (source code)
- **Documentation**: https://picocss.com/docs

### 2.8 URL Generation

#### nanoid
- **URL**: https://github.com/ai/nanoid
- **Why**: Small, fast, secure, URL-friendly IDs
- **Install**: `npm install nanoid`
- **Example**:
  ```javascript
  import { nanoid } from 'nanoid';
  const id = nanoid(8); // 8-character ID: "aK8sN2fP"
  ```
- **Configuration**: 8 characters = 2.1M IDs needed for 1% collision probability
- **Documentation**: https://github.com/ai/nanoid#usage

### 2.9 Security Middleware

#### helmet
- **URL**: https://helmetjs.github.io/
- **GitHub**: https://github.com/helmetjs/helmet
- **Why**: Sets secure HTTP headers (CSP, XSS protection, etc.)
- **Install**: `npm install helmet`
- **Example**:
  ```javascript
  const helmet = require('helmet');
  app.use(helmet());
  ```

#### express-rate-limit
- **URL**: https://github.com/express-rate-limit/express-rate-limit
- **Why**: Prevent brute-force, DoS attacks
- **Install**: `npm install express-rate-limit`
- **Example**:
  ```javascript
  const rateLimit = require('express-rate-limit');
  const limiter = rateLimit({
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 10 // 10 requests per IP
  });
  app.use('/paste', limiter);
  ```

#### express-validator
- **URL**: https://express-validator.github.io/
- **GitHub**: https://github.com/express-validator/express-validator
- **Why**: Input validation and sanitization
- **Install**: `npm install express-validator`
- **Documentation**: https://express-validator.github.io/docs/

### 2.10 Environment Variables

#### dotenv
- **URL**: https://github.com/motdotla/dotenv
- **Why**: Load environment variables from `.env` file
- **Install**: `npm install dotenv`
- **Example**:
  ```javascript
  require('dotenv').config();
  const port = process.env.PORT || 3000;
  ```

### 2.11 Logging

#### winston
- **URL**: https://github.com/winstonjs/winston
- **Why**: Flexible logging library, multiple transports
- **Install**: `npm install winston`
- **Example**:
  ```javascript
  const winston = require('winston');
  const logger = winston.createLogger({
    level: 'info',
    format: winston.format.json(),
    transports: [
      new winston.transports.File({ filename: 'error.log', level: 'error' }),
      new winston.transports.File({ filename: 'combined.log' })
    ]
  });
  ```

#### morgan
- **URL**: https://github.com/expressjs/morgan
- **Why**: HTTP request logger middleware
- **Install**: `npm install morgan`
- **Example**:
  ```javascript
  const morgan = require('morgan');
  app.use(morgan('combined'));
  ```

### 2.12 Templating Engine

#### EJS (Embedded JavaScript)
- **URL**: https://ejs.co/
- **GitHub**: https://github.com/mde/ejs
- **Why**: Simple, familiar syntax (like PHP/ERB), fast
- **Install**: `npm install ejs`
- **Example**:
  ```html
  <h1><%= title %></h1>
  <% if (user) { %>
    <p>Welcome, <%= user.name %>!</p>
  <% } %>
  ```
- **Documentation**: https://ejs.co/#docs

---

## 3. Client-Side Libraries (CDN or Local)

### 3.1 Markdown Rendering (Browser)

#### marked.js (browser version)
- **CDN**: `https://cdn.jsdelivr.net/npm/marked/marked.min.js`
- **Download**: https://github.com/markedjs/marked/releases

### 3.2 HTML Sanitization (Browser)

#### DOMPurify (browser version)
- **CDN**: `https://cdn.jsdelivr.net/npm/dompurify@3/dist/purify.min.js`
- **Download**: https://github.com/cure53/DOMPurify/releases

### 3.3 Syntax Highlighting (Browser)

#### highlight.js (browser version)
- **CDN**:
  - JS: `https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11/build/highlight.min.js`
  - CSS: `https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11/build/styles/github-dark.min.css`
- **Download**: https://highlightjs.org/download/

### 3.4 UX Enhancements (Optional)

#### autosize.js
- **URL**: https://github.com/jackmoore/autosize
- **Why**: Auto-resize textarea as user types
- **CDN**: `https://cdn.jsdelivr.net/npm/autosize@6/dist/autosize.min.js`
- **Example**:
  ```javascript
  autosize(document.querySelector('textarea'));
  ```

---

## 4. Development Tools

### 4.1 Testing

#### Jest
- **URL**: https://jestjs.io/
- **GitHub**: https://github.com/jestjs/jest
- **Why**: Popular, full-featured testing framework
- **Install**: `npm install --save-dev jest`

#### Supertest
- **URL**: https://github.com/ladjs/supertest
- **Why**: HTTP assertion library for testing Express apps
- **Install**: `npm install --save-dev supertest`
- **Example**:
  ```javascript
  const request = require('supertest');
  const app = require('./app');

  test('GET /', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toBe(200);
  });
  ```

### 4.2 Code Quality

#### ESLint
- **URL**: https://eslint.org/
- **GitHub**: https://github.com/eslint/eslint
- **Install**: `npm install --save-dev eslint`
- **Config**: `eslint-config-airbnb-base`

#### Prettier
- **URL**: https://prettier.io/
- **GitHub**: https://github.com/prettier/prettier
- **Install**: `npm install --save-dev prettier`

### 4.3 Development Server

#### nodemon
- **URL**: https://nodemon.io/
- **GitHub**: https://github.com/remy/nodemon
- **Why**: Auto-restart server on file changes
- **Install**: `npm install --save-dev nodemon`
- **Usage**: `nodemon src/server.js`

---

## 5. Learning Resources & Tutorials

### 5.1 Markdown & Sanitization

#### Marked.js Advanced Usage
- **URL**: https://marked.js.org/using_advanced
- **Topics**: Custom renderers, extensions, hooks

#### Marked + DOMPurify Integration
- **URL**: https://github.com/markedjs/marked/discussions/1232
- **Topics**: Security best practices, sanitization patterns

#### How to Use marked with highlight.js
- **Stack Overflow**: https://stackoverflow.com/questions/48843806/how-to-use-npm-marked-with-highlightjs
- **Topics**: Syntax highlighting integration

### 5.2 Password Hashing

#### bcrypt Best Practices
- **Honeybadger**: https://www.honeybadger.io/blog/node-password-hashing/
- **DigitalOcean**: https://www.digitalocean.com/community/tutorials/how-to-handle-passwords-safely-with-bcryptsjs-in-javascript
- **Topics**: Salt rounds, hashing, verification

### 5.3 Pico.css

#### Official Examples
- **URL**: https://picocss.github.io/examples/
- **Source**: https://github.com/picocss/examples
- **Templates**: Basic, sidebar, company layout, AMP, React examples

#### Documentation
- **URL**: https://picocss.com/docs
- **Topics**: Typography, forms, buttons, modals, grid

### 5.4 SQLite

#### better-sqlite3 Wiki
- **URL**: https://github.com/WiseLibs/better-sqlite3/wiki
- **Topics**: API reference, performance tips, transactions

### 5.5 Security

#### OWASP Top 10
- **URL**: https://owasp.org/www-project-top-ten/
- **Topics**: Injection, XSS, authentication, security misconfiguration

#### Express Security Best Practices
- **URL**: https://expressjs.com/en/advanced/best-practice-security.html
- **Topics**: Helmet, rate limiting, input validation

---

## 6. Design & Inspiration

### 6.1 Pastebin UIs to Study

1. **paste.vinc.cc** (Ruby): https://paste.vinc.cc/
   - Clean, minimalist design
   - Good typography
   - Clear action buttons

2. **PrivateBin Demo**: https://privatebin.info/
   - Excellent security UX
   - Password prompts
   - Expiration UI

3. **Hastebin**: https://hastebin.com/
   - Simple, fast interface
   - Good keyboard shortcuts
   - Raw/rendered toggle

### 6.2 Code Themes

#### highlight.js Themes to Consider
- **github-dark**: Modern GitHub dark theme
- **atom-one-dark**: Popular dark theme
- **monokai**: Classic developer favorite
- **vs2015**: Visual Studio dark
- **Preview**: https://highlightjs.org/examples

---

## 7. Deployment Resources

### 7.1 Docker

#### Official Docker Docs
- **Node.js Best Practices**: https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md
- **Multi-Stage Builds**: https://docs.docker.com/build/building/multi-stage/

#### Docker Compose
- **Documentation**: https://docs.docker.com/compose/
- **Best Practices**: https://docs.docker.com/compose/production/

### 7.2 Reverse Proxy

#### nginx
- **Config Generator**: https://www.digitalocean.com/community/tools/nginx
- **SSL/TLS Setup**: https://letsencrypt.org/

#### Caddy
- **URL**: https://caddyserver.com/
- **Why**: Automatic HTTPS, simpler config than nginx
- **Docs**: https://caddyserver.com/docs/

---

## 8. Monitoring & Observability

### 8.1 Uptime Monitoring

#### Uptime Kuma
- **URL**: https://github.com/louislam/uptime-kuma
- **Why**: Self-hosted, beautiful UI, Docker support

### 8.2 Application Monitoring

#### Prometheus + Grafana
- **Prometheus**: https://prometheus.io/
- **Grafana**: https://grafana.com/
- **Node.js Exporter**: https://github.com/siimon/prom-client

---

## 9. Quick Reference: Essential npm Packages

### Production Dependencies
```bash
npm install express \
  better-sqlite3 \
  bcrypt \
  nanoid \
  dotenv \
  ejs \
  marked \
  marked-highlight \
  highlight.js \
  isomorphic-dompurify \
  helmet \
  express-rate-limit \
  express-validator \
  winston \
  morgan \
  compression
```

### Development Dependencies
```bash
npm install --save-dev \
  nodemon \
  jest \
  supertest \
  eslint \
  eslint-config-airbnb-base \
  prettier
```

---

## 10. GitHub Search Queries for Future Reference

### Finding Similar Projects
```
pastebin Node.js Express
self-hosted pastebin SQLite
markdown pastebin open source
password protected pastebin
pastebin expiration feature
```

### Finding Libraries
```
markdown renderer Node.js
HTML sanitization XSS prevention
syntax highlighting JavaScript
minimalist CSS framework
secure password hashing Node.js
```

---

## 11. Community & Support

### Stack Overflow Tags
- `node.js`
- `express`
- `sqlite`
- `markdown`
- `bcrypt`
- `xss-prevention`

### Reddit Communities
- r/node
- r/javascript
- r/webdev
- r/selfhosted

### Discord Servers
- Nodeiflux (Node.js)
- The Programmer's Hangout

---

**Last Updated**: 2025-11-22
**Status**: Comprehensive resource list for MarkdownBin development
