# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in **CyberCritters.net** (`https://www.cybercritters.net`) or its backend APIs, please report it privately rather than opening a public GitHub issue.

- **Contact:** `CyberCrittersCEO@gmail.com`
- **Machine-readable policy:** `https://www.cybercritters.net/.well-known/security.txt`
- **Preferred language:** English

Please include reproduction steps, affected URL or endpoint, and impact assessment.

## Supported Deployment

| Target | Supported |
| --- | --- |
| `https://www.cybercritters.net` (Vercel production, `main` branch) | Yes |
| GitHub Pages mirror (`cybercrittersceo.github.io/CyberCrittersWebsite`) | No (static mirror only; lacks Vercel HTTP security headers and `/api/*` backend) |

## Security Controls

- Strict HTTP security headers in `vercel.json` (strict `Content-Security-Policy` with SHA-256 script hashes and no `'unsafe-inline'`, HSTS preload, `X-Content-Type-Options: nosniff`, `X-Frame-Options`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, `Origin-Agent-Cluster`, `Permissions-Policy`, `Referrer-Policy`).
- All comment writes go through `/api/comments` using Firebase Admin; `firestore.rules` denies all direct client writes.
- Admin sessions in `/api/admin-auth` use salted `scrypt` password hashes, HMAC-signed `HttpOnly; Secure; SameSite=Strict` cookies, same-origin checks, and exponential lockout.
- Automated dependency updates via Dependabot, secret scanning + push protection, CodeQL static analysis, and CI verification on pull requests.
