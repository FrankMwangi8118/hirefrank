---
title: Tokens never reach the browser
date: 2026-11-28T11:00:00Z
kind: adr
summary: A backend-for-frontend signs in, keeps the tokens, and gives the browser only a session cookie.
areas: [devex]
system: masqanni
---

**Status:** Accepted

## Decision

- The browser signs in through the web BFF (authorization code + PKCE).
- The BFF keeps tokens in a JDBC-backed session. The browser holds only an HttpOnly `SESSION` cookie and an XSRF token.
- `/api/{service}/**` is forwarded to that backend with the access token attached and refreshed as needed; browser cookies are stripped.
- One sign-in reaches every backend: a shared client scope names each service in the token's audience. Adding a backend is one more audience mapper and one more BFF route.

## Consequences

A script injected into the page can't steal a token, because there isn't one in the page.
