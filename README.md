# LLM Translator Web Service

A Jakarta EE RESTful translation service powered by the Google Gemini API (focused on English to Moroccan Darija, with configurable source/target languages), along with Python, PHP, Chrome extension, and React Native clients.

## Project Structure

- `translator-restfull-webservice/` — Jakarta EE 11 REST API (Java 21, Maven)
- `clients/python/` — Python CLI client
- `clients/php/` — PHP CLI & web form client
- `clients/darija-extension/darija-extension/` — Chrome side-panel extension
- `clients/react-native/translator-mobile/` — Expo / React Native mobile app

## Prerequisites

- **Java 21** and **Maven** (or use the included `./mvnw` wrapper)
- A Jakarta EE application server (e.g., **WildFly** / JBoss)
- A **Google Gemini API key**

## Getting Started (Backend)

1. Set the required environment variables before starting your application server:

   ```bash
   export GEMINI_API_KEY="your-api-key"
   # Optional: defaults to gemini-3.5-flash
   export GEMINI_MODEL="gemini-3.5-flash"
   ```

2. Configure a user with the `USER` role in your server's `ApplicationRealm` (HTTP Basic Auth is required for `/api/*`).

3. Build the WAR file:

   ```bash
   cd translator-restfull-webservice
   ./mvnw clean package
   ```

4. Deploy `translator-restfull-webservice/target/translator-restfull-webservice-1.0-SNAPSHOT.war` to your application server.

## API Endpoints

Base URL (default local WildFly deployment):

```text
http://localhost:8080/translator-restfull-webservice-1.0-SNAPSHOT/api/translator
```

### Health Check

```http
GET /health
```

Returns `Translator API is running!`.

### Translate Text

```http
POST /translate
Content-Type: application/json
Authorization: Basic <base64(username:password)>
```

Request body (`sourceLanguage` defaults to `"English"`, `targetLanguage` defaults to `"Moroccan Darija"`):

```json
{
  "text": "How are you doing today?",
  "sourceLanguage": "English",
  "targetLanguage": "Moroccan Darija"
}
```

Response:

```json
{
  "originalText": "How are you doing today?",
  "translatedText": "...",
  "sourceLanguage": "English",
  "targetLanguage": "Moroccan Darija"
}
```

## Clients

- **Python (`clients/python/client.py`)**: Install `requests` and `python-dotenv`, optionally set `TR_URL` in `.env`, and run `python client.py`.
- **PHP (`clients/php/client.php`)**: Configure `TR_URL`, `TR_USER`, and `TR_PASS` in `clients/.env`, then run via `php client.php` or a PHP web server.
- **Chrome Extension (`clients/darija-extension/darija-extension/`)**: Load unpacked in `chrome://extensions` with Developer mode enabled. See [its README](clients/darija-extension/darija-extension/README.md) for details.
- **Mobile App (`clients/react-native/translator-mobile/`)**: Run `npm install` and `npm start` inside the directory to launch with Expo.
