# Deployment

## Überblick

Das Repository bringt bereits `Dockerfile`, `docker-compose.yml`, Health Check, Logging, Swagger und optionale OpenTelemetry-Konfiguration mit.
Damit ist ein lokales Setup schnell möglich.
Für produktive Umgebungen solltest du aber einige Punkte bewusst entscheiden.

## Lokaler Start mit Docker Compose

### Voraussetzungen

- Docker
- Docker Compose
- gültige `.env`

### Beispiel

```bash
cp .env.example .env
docker compose up --build
```

Danach:

- Middleware auf `http://localhost:3000`
- NocoDB auf `http://localhost:8080` (nur vom Docker-Host aus, siehe unten)
- Swagger UI auf `http://localhost:3000/api/docs`
- Health Probe auf `http://localhost:3000/api/health`

### NocoDB nie direkt exponieren

Die Middleware schützt NocoDB nur, wenn sie der **einzige** Weg zu NocoDB ist.
Ist NocoDB direkt erreichbar, lassen sich Login-Seite und API von NocoDB nutzen und alle Rechteprüfungen der Middleware umgehen.

- `docker-compose.yml` bindet Port `8080` deshalb nur an `127.0.0.1`. So kannst du NocoDB für die Ersteinrichtung (Base anlegen, API-Token erzeugen) vom Docker-Host aus öffnen, aber nicht über das Netzwerk.
- Nach der Einrichtung den `ports`-Eintrag von `nocodb` entfernen. Die Middleware erreicht NocoDB über das interne Netz `nocodb-network`.
- Auf Servern ohne lokalen Browser die Einrichtung per SSH-Tunnel erledigen (`ssh -L 8080:127.0.0.1:8080 <host>`), statt den Port zu öffnen.
- `NOCODB_API_TOKEN` sollte ein dedizierter Token mit minimalen Rechten sein, der nur auf die verwendete Base zugreift.

## Wichtige Umgebungsvariablen

| Variable                      | Zweck                          |
| ----------------------------- | ------------------------------ |
| `NOCODB_API_URL`              | URL der NocoDB-Instanz         |
| `NOCODB_API_TOKEN`            | Backend-Secret für NocoDB      |
| `NOCODB_BASE_ID`              | Base ID für Meta API v3        |
| `JWT_SECRET`                  | Secret zur JWT-Validierung, mindestens 32 Byte |
| `JWT_ISSUER` / `JWT_AUDIENCE` | optional: erwarteter `iss`/`aud` lokaler Tokens |
| `AUTH_PROVIDER`               | `local` oder `external`        |
| `EXTERNAL_JWT_SECRET`         | PEM Public Key des IdP oder HMAC-Secret (mind. 32 Byte) |
| `EXTERNAL_JWT_ALGORITHMS`     | optional: erlaubte Algorithmen, Default aus dem Schlüsseltyp |
| `EXTERNAL_JWT_ISSUER`         | erwarteter JWT Issuer          |
| `EXTERNAL_JWT_AUDIENCE`       | erwartete JWT Audience         |
| `BOOTSTRAP_ADMIN_PASSWORD`    | Initialpasswort für Seed-Admin |
| `CORS_ORIGINS`                | erlaubte Browser-Origin-Liste  |
| `PORT`                        | Port der Middleware            |
| `TRUST_PROXY`                 | Proxy-Hops oder vertrauenswürdige Netze für `req.ip` |
| `RATE_LIMIT_*`                | Rate Limits, siehe unten       |
| `NOCODB_MAX_REQUESTS_PER_SECOND` | Durchsatz zur NocoDB Data API (Default 5) |
| `LOG_DIR`                     | Ziel für Log-Dateien           |
| `OTEL_ENABLED`                | Tracing an oder aus            |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | OTLP-Ziel für Spans            |

### CORS-Konfiguration in Production

Die Middleware validiert beim Startup die `CORS_ORIGINS` Umgebungsvariable und gibt Warnungen aus bei:

- **Fehlender Konfiguration**: CORS wird deaktiviert (keine Cross-Origin Requests möglich)
- **Wildcard `*`**: Nicht in Production verwenden
- **Localhost-Origins in Production**: Entfernen oder durch echte Domains ersetzen

Empfohlene Konfiguration für Production:

```bash
CORS_ORIGINS=https://app.example.com,https://admin.example.com
```

Siehe auch `src/config/cors.config.ts` für die vollständige Validierungslogik.

### IdP-Switch Rollout (`local` <-> `external`)

1. Secrets für Zielprovider bereitstellen (`JWT_SECRET` oder `EXTERNAL_JWT_SECRET`).
2. In Staging `AUTH_PROVIDER` umstellen und Health + Auth-Endpunkte testen.
3. Token-Claims (`sub`, `scope`) und die Rollenzuweisungen in `user_roles` gegen RBAC-Guard-Entscheidungen verifizieren. Ein `roles`-Claim des IdP wird ignoriert.
4. Bei Problemen auf vorherigen Provider zurückschalten und Deployment neu starten.

## Rate Limiting

Die Middleware begrenzt Anfragen in drei Stufen:

1. **Vor der Authentifizierung pro Client-Netz** (IPv4-Adresse oder IPv6-/56-Netz): Gezählt werden nur fehlgeschlagene Anfragen (Status ab 400), Default 100 pro 15 Minuten (`RATE_LIMIT_IP_MAX`). Das bremst Token-Raten und Scans, ohne dass sich viele Nutzer hinter einem NAT ein Kontingent teilen.
2. **Nach der Authentifizierung pro Benutzer**: Default 200 Anfragen pro 15 Minuten, für Benutzer mit der Rolle `admin` 1000 (`RATE_LIMIT_USER_MAX`, `RATE_LIMIT_ADMIN_MAX`).
3. **Öffentliche Ressourcen (`/api/public`) pro Client-Netz**: Hier zählen alle Anfragen inklusive erfolgreicher Antworten, Default 300 pro 15 Minuten (`RATE_LIMIT_PUBLIC_MAX`). Anonyme Anfragen haben keinen Benutzer, für den Stufe 2 greifen würde; ohne diese Stufe wären erfolgreiche öffentliche Lesezugriffe unbegrenzt.

Das Zeitfenster setzt `RATE_LIMIT_WINDOW_MS`. Bei Überschreitung antwortet die API mit `429`.

## Reverse Proxy

Hinter einem Reverse Proxy oder Load Balancer muss `TRUST_PROXY` gesetzt sein, sonst ist `req.ip` die Adresse des Proxys und alle Clients teilen sich ein Rate-Limit-Kontingent. Am sichersten ist die Anzahl der Proxy-Hops (z. B. `TRUST_PROXY=1`) oder eine Liste vertrauenswürdiger Netze (`TRUST_PROXY=loopback,10.0.0.0/8`). `TRUST_PROXY=true` vertraut jedem `X-Forwarded-For`-Header, damit können Clients ihre Adresse fälschen.

Für produktive Deployments ist ein Reverse Proxy vor der Middleware sinnvoll.

Ziele:

- TLS-Terminierung
- HTTP nach HTTPS
- Host-Routing
- optional Auth-Gateway oder BFF davor
- Logging und Request-IDs konsistent durchreichen

## Produktionscheckliste

### Netzwerk und Exposure

- [ ] NocoDB ist **nicht** öffentlich erreichbar (kein veröffentlichter Port, nur internes Netz)
- [ ] `NOCODB_API_TOKEN` ist ein dedizierter Token mit minimalen Rechten
- [ ] Middleware nicht unnötig direkt öffentlich exponieren
- [ ] `/api` nur bewusst öffentlich oder intern bereitstellen
- [ ] Admin-Endpunkte separat absichern
- [ ] `CORS_ORIGINS` auf konkrete Domains beschränken

### Container und Runtime

- [ ] `.env` nicht ins Image kopieren
- [ ] Secrets über Runtime oder Secret Store injizieren
- [ ] Neustartstrategie definieren
- [ ] Volumes für Logs und NocoDB-Daten sauber planen

### Beobachtbarkeit

- [ ] `/api/health` in Monitoring integrieren
- [ ] Logs zentral auswerten
- [ ] OpenTelemetry aktivieren, wenn Tracing benötigt wird
- [ ] Alerts für 5xx, 401/403-Spitzen und Upstream-Fehler definieren

### Skalierung

Der aktuelle Cache ist In-Memory.
Für mehrere Instanzen gilt:

- Cache ist nicht geteilt
- Rate Limits sind pro Instanz
- Rechte werden pro Instanz bis zu `PERMISSIONS_CACHE_TTL_SECONDS` (Default 60 Sekunden) gecacht. Änderungen über die Admin-API leeren nur den Cache der eigenen Instanz; Änderungen direkt in NocoDB oder über eine andere Instanz greifen spätestens nach dieser Zeit. `0` schaltet den Cache ab (mehr Last auf NocoDB).
- Sticky Sessions lösen das Grundproblem nicht

Für horizontale Skalierung ist mittelfristig Redis oder ein vergleichbarer zentraler Cache sinnvoll.

## Dockerfile-Einordnung

Das vorhandene `Dockerfile` nutzt einen Multi-Stage-Build.
Build und Laufzeit arbeiten als unprivilegierter Benutzer `nodejs`; das
Arbeitsverzeichnis und das Log-Verzeichnis sind für diesen Benutzer schreibbar.
Die `.dockerignore` schließt lokale Env-Dateien und inkrementelle TypeScript-
Metadaten aus. Secrets werden ausschließlich zur Laufzeit übergeben.
Das Produkt-Dockerfile kann auch von Anwendungen über einen festen Git-Release-
Build-Kontext unverändert verwendet werden; ein eigenes Dockerfile pro Anwendung
ist nicht erforderlich.
Für härtere Produktionsanforderungen kannst du zusätzlich prüfen:

- read-only filesystem
- minimale Laufzeitrechte
- Image Scanning in CI

## VPS-Deployment

Ein typisches Setup:

1. Reverse Proxy mit TLS
2. Middleware-Container
3. NocoDB separat
4. Secret-Verwaltung außerhalb des Repos
5. Backup-Strategie für NocoDB-Daten
6. Monitoring für Middleware und NocoDB

## CI/CD

Im Repository sind GitHub Actions für CI und Release vorhanden.
Vor produktiver Nutzung sollte CI mindestens prüfen:

- Build
- Unit Tests
- E2E Tests
- Linting
- OpenAPI-Generierung
- Container- oder Dependency-Scanning

## Empfehlung

Für den Start:

- Docker Compose lokal
- danach Reverse Proxy plus Container auf VPS

Für ernsthaften Produktivbetrieb:

- BFF oder Auth-Gateway vor der Middleware
- zentrale Secret-Verwaltung
- Monitoring und Alerting
- Plan für Multi-Instance-Betrieb
