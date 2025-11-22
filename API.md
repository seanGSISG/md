# MarkdownBin API Documentation

This document provides comprehensive API documentation for MarkdownBin, including all endpoints, request/response formats, and curl examples for CLI usage.

## Table of Contents

- [Base URL](#base-url)
- [Response Formats](#response-formats)
- [Error Handling](#error-handling)
- [Endpoints](#endpoints)
  - [Health Check](#health-check)
  - [Create Paste](#create-paste)
  - [View Paste](#view-paste)
  - [View Raw Paste](#view-raw-paste)
  - [Update Paste](#update-paste)
  - [Delete Paste](#delete-paste)
- [CLI Usage Examples](#cli-usage-examples)

---

## Base URL

```
http://localhost:3000
```

For production deployments, replace with your actual domain.

---

## Response Formats

### Success Response
```json
{
  "success": true,
  "id": "aK8sN2fP",
  "url": "/paste/aK8sN2fP"
}
```

### Error Response
```json
{
  "success": false,
  "error": "Error message describing what went wrong"
}
```

---

## Error Handling

### HTTP Status Codes

| Status Code | Meaning |
|------------|---------|
| `200` | OK - Request successful |
| `201` | Created - Resource created successfully |
| `400` | Bad Request - Invalid input or missing required fields |
| `403` | Forbidden - Invalid password or unauthorized access |
| `404` | Not Found - Paste not found or expired |
| `429` | Too Many Requests - Rate limit exceeded |
| `500` | Internal Server Error - Server-side error |

---

## Endpoints

### Health Check

Check if the API is running and healthy.

**Endpoint:** `GET /health`

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-11-22T08:00:00.000Z",
  "uptime": 3600.5
}
```

**curl Example:**
```bash
curl http://localhost:3000/health
```

---

### Create Paste

Create a new paste with Markdown content and password protection.

**Endpoint:** `POST /paste`

**Request Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "title": "My Paste Title",
  "content": "# Hello World\n\nThis is **Markdown** content.",
  "password": "mySecurePassword",
  "expiration": "1h"
}
```

**Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `title` | string | No | Optional paste title (max 200 characters) |
| `content` | string | Yes | Markdown content (max 100KB by default) |
| `password` | string | Yes | Password for editing/deleting (min 4 characters) |
| `expiration` | string | Yes | Expiration time: `10m`, `1h`, `1d`, `1w`, or `never` |

**Expiration Options:**
- `10m` - 10 minutes
- `1h` - 1 hour
- `1d` - 1 day
- `1w` - 1 week
- `never` - No expiration

**Success Response (201):**
```json
{
  "success": true,
  "id": "aK8sN2fP",
  "url": "/paste/aK8sN2fP"
}
```

**Error Response (400):**
```json
{
  "success": false,
  "error": "Content is required"
}
```

**curl Example:**
```bash
curl -X POST http://localhost:3000/paste \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Example Paste",
    "content": "# Hello World\n\nThis is a **test** paste.",
    "password": "myPassword123",
    "expiration": "1h"
  }'
```

**curl Example (Minimal):**
```bash
curl -X POST http://localhost:3000/paste \
  -H "Content-Type: application/json" \
  -d '{
    "content": "Simple paste content",
    "password": "pass123",
    "expiration": "never"
  }'
```

---

### View Paste

View a paste with rendered Markdown (HTML page).

**Endpoint:** `GET /paste/:id`

**Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Unique paste identifier (in URL path) |

**Response:** HTML page with rendered Markdown

**curl Example:**
```bash
curl http://localhost:3000/paste/aK8sN2fP
```

**curl Example (Save to file):**
```bash
curl http://localhost:3000/paste/aK8sN2fP -o paste.html
```

---

### View Raw Paste

Get the raw Markdown content as plain text.

**Endpoint:** `GET /paste/:id/raw`

**Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Unique paste identifier (in URL path) |

**Response:** Plain text content (Content-Type: text/plain)

```
# Hello World

This is **Markdown** content.
```

**curl Example:**
```bash
curl http://localhost:3000/paste/aK8sN2fP/raw
```

**curl Example (Save to file):**
```bash
curl http://localhost:3000/paste/aK8sN2fP/raw -o paste.md
```

---

### Update Paste

Update the content of an existing paste (requires password).

**Endpoint:** `PUT /paste/:id`

**Request Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "content": "# Updated Content\n\nThis has been modified.",
  "password": "mySecurePassword"
}
```

**Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Unique paste identifier (in URL path) |
| `content` | string | Yes | New Markdown content |
| `password` | string | Yes | Edit password (must match original) |

**Success Response (200):**
```json
{
  "success": true,
  "id": "aK8sN2fP"
}
```

**Error Response (403):**
```json
{
  "success": false,
  "error": "Invalid password"
}
```

**curl Example:**
```bash
curl -X PUT http://localhost:3000/paste/aK8sN2fP \
  -H "Content-Type: application/json" \
  -d '{
    "content": "# Updated Title\n\nThis content has been updated.",
    "password": "myPassword123"
  }'
```

---

### Delete Paste

Permanently delete a paste (requires password).

**Endpoint:** `DELETE /paste/:id`

**Request Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "password": "mySecurePassword"
}
```

**Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Unique paste identifier (in URL path) |
| `password` | string | Yes | Edit password (must match original) |

**Success Response (200):**
```json
{
  "success": true
}
```

**Error Response (403):**
```json
{
  "success": false,
  "error": "Invalid password"
}
```

**curl Example:**
```bash
curl -X DELETE http://localhost:3000/paste/aK8sN2fP \
  -H "Content-Type: application/json" \
  -d '{
    "password": "myPassword123"
  }'
```

---

## CLI Usage Examples

### Complete Workflow Example

```bash
# 1. Create a new paste
RESPONSE=$(curl -s -X POST http://localhost:3000/paste \
  -H "Content-Type: application/json" \
  -d '{
    "title": "CLI Example",
    "content": "# Hello from CLI\n\nThis paste was created using curl.",
    "password": "cliPassword123",
    "expiration": "1d"
  }')

# 2. Extract the paste ID
PASTE_ID=$(echo $RESPONSE | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
echo "Created paste: $PASTE_ID"

# 3. View the raw content
curl http://localhost:3000/paste/$PASTE_ID/raw

# 4. Update the paste
curl -X PUT http://localhost:3000/paste/$PASTE_ID \
  -H "Content-Type: application/json" \
  -d '{
    "content": "# Updated from CLI\n\nThis has been modified.",
    "password": "cliPassword123"
  }'

# 5. Delete the paste
curl -X DELETE http://localhost:3000/paste/$PASTE_ID \
  -H "Content-Type: application/json" \
  -d '{
    "password": "cliPassword123"
  }'
```

### Create Paste from File

```bash
# Create paste from a Markdown file
CONTENT=$(cat myfile.md)
curl -X POST http://localhost:3000/paste \
  -H "Content-Type: application/json" \
  -d "{
    \"title\": \"My File\",
    \"content\": $(echo "$CONTENT" | jq -Rs .),
    \"password\": \"filePassword\",
    \"expiration\": \"1w\"
  }"
```

### Download Raw Paste to File

```bash
# Download raw paste content
curl http://localhost:3000/paste/aK8sN2fP/raw -o downloaded.md
```

### Create Paste with Heredoc

```bash
# Create paste using heredoc
curl -X POST http://localhost:3000/paste \
  -H "Content-Type: application/json" \
  -d @- <<EOF
{
  "title": "Heredoc Example",
  "content": "# Multi-line Content\n\nLine 1\nLine 2\nLine 3",
  "password": "heredocPass",
  "expiration": "1d"
}
EOF
```

### Check API Health

```bash
# Check if the API is running
curl -s http://localhost:3000/health | jq .

# Expected output:
# {
#   "status": "ok",
#   "timestamp": "2025-11-22T08:00:00.000Z",
#   "uptime": 3600.5
# }
```

---

## Rate Limiting

MarkdownBin implements rate limiting to prevent abuse:

- **General Rate Limit**: Configurable via environment variables
- **Default**: 10 requests per 10 minutes per IP address
- **Response on Limit Exceeded (429)**:
  ```json
  {
    "error": "Too many requests, please try again later."
  }
  ```

To configure rate limits, see the Configuration section in [README.md](README.md).

---

## Security Considerations

### Password Security
- Passwords are hashed using bcrypt with 12 salt rounds
- Passwords are never returned in API responses
- Minimum password length: 4 characters (configurable)

### XSS Prevention
- All Markdown content is sanitized with DOMPurify before rendering
- Content Security Policy headers are enforced

### Input Validation
- Maximum paste size: 100KB (configurable)
- Maximum title length: 200 characters (configurable)
- Content length validation on all endpoints

### HTTPS Recommendation
For production deployments, always use HTTPS to protect passwords and content in transit.

---

## Additional Resources

- [README.md](README.md) - General documentation and quick start guide
- [PROJECT_PLAN.md](PROJECT_PLAN.md) - Comprehensive implementation plan
- [RESOURCES.md](RESOURCES.md) - Learning resources and references

---

## Support

For issues, questions, or contributions, please visit the GitHub repository.

**License:** MIT
