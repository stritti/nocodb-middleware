# API

Diese Seite beschreibt den aktuellen API-Stand der Middleware inklusive Auth-Modi und Beispiel-Requests.

## Basis-URLs

- API Prefix: `http://localhost:3000/api`
- Swagger UI: `http://localhost:3000/api/docs`
- Statische Spezifikation: `openapi.yaml` im Repository Root

## Authentifizierung

### 1. JWT für geschützte Endpunkte

```http
Authorization: Bearer <jwt>
```

Minimal erwartete JWT Claims (aus `JwtStrategy`):

```json
{
  "sub": 123,
  "username": "alice",
  "scope": "customers:read"
}
```

Rollen werden **nicht** aus dem Token gelesen. Ein `roles`- oder `role`-Claim wird ignoriert. Die Middleware lädt die Rollen des Benutzers bei jeder Anfrage aus `user_roles` in NocoDB (mit kurzem Cache). Endpunkte mit Rollenprüfung (`/api/users`, `/api/meta/tables`) verlangen also, dass dem Benutzer die Rolle `admin` in der Datenbank zugewiesen ist, z. B. über den Bootstrap-Endpoint oder `POST /api/admin/permissions/user-roles/assign`. Eine IdP-Rolle mit dem Namen `admin` gewährt keine Rechte.

### 2. Bootstrap-Token für Initial-Admin

Der Endpoint `POST /api/bootstrap/admin` nutzt **kein JWT**, sondern den Header:

```http
x-bootstrap-token: <BOOTSTRAP_ADMIN_TOKEN>
```

## Kernendpunkte

### Konfigurierbare öffentliche Ressourcen

`GET /api/public/:resource` und `GET /api/public/:resource/:id` veröffentlichen
nur ausdrücklich konfigurierte Lesezugriffe. Ressourcennamen, Zieltabelle,
Feldmapping und Filter werden in NocoDB gepflegt, nicht im Middleware-Code oder
in anwendungsspezifischen Umgebungsvariablen. Der NocoDB-Token bleibt serverseitig.

Beim Start werden drei **leere interne Tabellen** und die Rolle `anonymous`
ohne Tabellenrechte angelegt. Es wird nichts automatisch öffentlich. Die
Tabellen tragen gegebenenfalls `NOCODB_TABLE_PREFIX`; ihre Pflege erfolgt mit
administrativen Rechten direkt in NocoDB, nicht über die generische Daten-API.

| Tabelle                | Felder                                                                                                |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| `api_resources`        | `resource_name`, `table_name`, `enabled`, `field_mappings` und `filters` (Rückverknüpfungen)          |
| `api_resource_fields`  | `resource` (Verknüpfung), `source_field`, `response_field`, `normalization`, `default_json`           |
| `api_resource_filters` | `resource` (Verknüpfung), `query_param`, `source_field`, `required` (Checkbox), `allowed_values_json` |

In `resource` genau einen Datensatz aus `api_resources` auswählen. NocoDB zeigt
dessen `resource_name` an; eine ID muss nicht mehr abgeschrieben werden. Die
Rückverknüpfungen `field_mappings` und `filters` zeigen die zugehörigen Zeilen
direkt an der Ressource. Diese Beziehungen sind echte 1:n-Verknüpfungen:
Eine Ressource kann mehrere Mappings und Filter besitzen, jede Konfigurationszeile
gehört genau einer Ressource. Fehlende oder ungültige Zuordnungen sperren die
öffentliche Konfiguration (503), statt Felder oder Filter still wegzulassen.

Vorhandene numerische `resource_id`-Zuordnungen werden beim Start automatisch
übernommen. Details zu Backup, Konflikten und Wiederanlauf stehen im
[Tabellen-Schema](./database-schema.md#upgrade-der-öffentlichen-ressourcen).

`resource_name` muss `[a-z][a-z0-9-]{0,62}` entsprechen und eindeutig sein.
`table_name` ist der exakte Titel der Fachtabelle in NocoDB, derselbe Name
wie in `table_permissions`. `NOCODB_TABLE_PREFIX` gilt nur für die internen
Middleware-Tabellen, nicht für das Ressourcenziel. Bei Präfix `MW` bleibt
eine Ressource auf `TREE_INFO` daher auf `TREE_INFO` gerichtet.
Interne Tabellen sind auch unter anderen
Ressourcennamen verboten. Quellfelder müssen existieren; ihre Titel dürfen
wie Tabellennamen Buchstaben, Ziffern, Leerzeichen, `_` und `-` enthalten.

Feldzeilen geben nur die expliziten Antwortfelder frei. `id` ist automatisch
vorhanden und darf nicht überschrieben werden. Antwortnamen entsprechen
`[A-Za-z][A-Za-z0-9_]{0,63}`; Prototype-Schlüssel und doppelte Antwortnamen sind
verboten. `normalization` muss `none` oder `lowerFirstDeep` sein; letzteres
normalisiert rekursiv die Anfangsbuchstaben von Objektschlüsseln, etwa bei
Attachments. Dabei wird der gesamte ausgewählte Feldwert freigegeben.
`default_json` ist optionaler JSON-Text (maximal 16 KiB), z. B. `[]`, und gilt
bei fehlendem oder nullwertigem Quellwert. Ohne Feldzeilen keine Freigabe.

Filterzeilen erlauben feste Stringwerte mit Gleichheit und AND-Verknüpfung.
Die dekodierten Werte bleiben bis zur festen Enum-Prüfung unverändert; eine
HTML-Umwandlung darf etwa `Tools & Plants` nicht in einen anderen Wert ändern.
`allowed_values_json` enthält eine nichtleere JSON-Stringliste, z. B.
`["Tools","Plants"]`. Filterfeldtitel sind auf Buchstaben des ASCII-Alphabets,
Ziffern, `_` und `-` begrenzt; Werte dürfen keine doppelten Anführungszeichen,
Steuerzeichen oder äußeren Leerzeichen enthalten. Filterparameter verwenden
dieselbe Namensregel wie Antwortfelder; `page` und `take` sind reserviert.
Kein beliebiges `where`, `sort`, `fields`, Tabellenname oder Operator ist erlaubt.

Beispiel einer zusätzlichen Ressource, ausschließlich als Dateneingabe:

1. `api_resources`: `resource_name=inventory`, `table_name=inventory`,
   `enabled=false`.
2. `api_resource_fields`: in `resource` die Ressource `inventory` auswählen, `source_field=Name`,
   `response_field=label`, `normalization=none`; `default_json` leer lassen.
3. Optional `api_resource_filters`: in `resource` ebenfalls `inventory` auswählen, `query_param=category`,
   `source_field=Category`, `required=false`, `allowed_values_json=["Tools","Plants"]`.
4. ID der Rolle `anonymous` ermitteln. In `table_permissions` genau eine Zeile
   für diese `role_id` und `table_name=inventory` anlegen: `can_read=true`,
   `can_create=false`, `can_update=false`, `can_delete=false`.
5. Erst nach Prüfung der freigegebenen Daten `enabled=true` setzen.

```bash
curl 'http://localhost:3000/api/public/inventory?category=Tools&page=1&take=25'
curl 'http://localhost:3000/api/public/inventory/1'
```

Listen liefern `{ "data": [{ "id": 1, "label": "Spade" }], "meta": {
"page": 1, "take": 25, "total": 1, "pageCount": 1 } }`, Details direkt das
Objekt. `page` beginnt bei 1; `take` ist 1 bis 50, Standardwerte sind 1 und 25.
Erforderliche konfigurierte Filter gelten nur für Listen. Detailabrufe
akzeptieren keine Query-Parameter. IDs sind positive sichere Ganzzahlen.

Die aktivierte Ressourcenkonfiguration wird höchstens **30 Sekunden** verwendet;
Änderungen werden danach beim nächsten Request ohne Neustart geladen.
Konfigurationsseiten werden vollständig gelesen, begrenzt auf weniger als
10.000 Zeilen je Tabelle. Ungültige, doppelte oder verwaiste Datensätze und
nicht auflösbare Felder/Tabellen sperren den Snapshot. Bei größeren Änderungen
zuerst deaktivieren und zuletzt aktivieren; Mehrtabellenänderungen sind nicht
atomar. Ein fehlgeschlagenes Neuladen verwendet keinen abgelaufenen Snapshot.

Die Berechtigung der existierenden, eindeutigen Rolle `anonymous` wird dagegen
**vor jeder Anfrage frisch geprüft, auch vor Antwort-Cache-Treffern**.
Fehlende Rolle oder nicht angehaktes `can_read` bedeutet keine Freigabe.
Checkbox-Felder (`enabled`, `required`, `can_*`) gelten nur als gesetzt, wenn
NocoDB `true` oder – je nach Datenbank-Backend, z. B. SQLite/MySQL – `1` liefert;
andere Werte wie Strings werden nicht als Freigabe gewertet.
Doppelte Rollen oder Berechtigungseinträge werden nicht zusammengeführt, sondern
abgewiesen. Ein Rechteentzug wirkt auf nachfolgende erfolgreich geprüfte
Anfragen; bereits laufende Anfragen werden nicht nachträglich abgebrochen.
Ein mitgesendetes JWT erweitert die öffentlichen Rechte nicht. Das sind von der
Middleware ausgewertete Tabellenrechte, nicht die native NocoDB-Benutzerverwaltung.

Erfolgreiche Antworten werden bis zu 60 Sekunden gecacht; Snapshot-Version,
Ressource, Tabelle, Seite und Filter trennen die Cache-Einträge. Eine neue
Feldfreigabe verwendet keine alte projizierte Antwort. Bei Fehlern der Rechte-
oder Konfigurationsquelle werden keine gecachten Daten ausgeliefert.

Der gesamte öffentliche Pfad sendet zusätzlich `Cache-Control: no-store`, auch
bei Fehlerantworten. Reverse-Proxys/CDNs müssen diesen Header respektieren und
dürfen für `/api/public/*` keinen eigenen Response-Cache erzwingen. Nur der
autorisierungsabhängige Server-Cache darf die Nutzdaten wiederverwenden.

- 400: ungültige Pagination, ID, Filter oder zusätzliche Query-Parameter.
- 403: keine anonyme Lesefreigabe.
- 404: unbekannte/deaktivierte Ressource oder fehlender Datensatz.
- 503: ungültige/nicht verfügbare Ressourcen- oder Berechtigungsdaten.
- 502: ungültige NocoDB-Zaehlauskunft; fehlende, negative oder nicht ganzzahlige
  Gesamtzahlen werden nicht als leere Tabelle ausgegeben.

Die globale Rate-Begrenzung gilt weiterhin. `CORS_ORIGINS` auf die tatsächliche
Frontend-Origin setzen; CORS ist keine Zugriffskontrolle für andere HTTP-Clients.
Es gibt keine öffentlichen Schreiboperationen. Bestehende JWT-/Scope-geschützte
`/api/data/:table`- und Admin-Routen bleiben unverändert autorisiert. Neue
Ressourcen benötigen weder Codeänderung noch neues Deployment.

### Health

- `GET /api/health`
- Auth: nein

```bash
curl http://localhost:3000/api/health
```

Beispielantwort:

```json
{
  "status": "ok",
  "timestamp": "2026-04-13T12:00:00.000Z",
  "uptime": 123.456
}
```

### Bootstrap Admin

- `POST /api/bootstrap/admin`
- Auth: `x-bootstrap-token`
- Legt den ersten Admin an oder macht einen bestehenden Benutzer zum Admin.
- **Sperrt sich selbst**, sobald ein Benutzer die Rolle `admin` hat: Weitere Aufrufe liefern `403`. Ein erneuter Aufruf für einen Benutzer, der bereits Admin ist, bleibt idempotent (`created: false`). Weitere Admins werden über `POST /api/admin/permissions/user-roles/assign` vergeben.
- Gleichzeitige Aufrufe gewinnen nicht beide: Auf einer Instanz laufen sie nacheinander. Über mehrere Instanzen prüft der Dienst nach dem Schreiben erneut. Existieren dann mehrere Admin-Zuweisungen, bleibt nur die mit der kleinsten ID; die anderen Aufrufe nehmen ihre Zuweisung (und einen neu angelegten Benutzer) zurück und erhalten `403` (`reason: concurrent_bootstrap`).
- Höchstens 5 Versuche pro 15 Minuten und Client-Netz, danach `429`.
- Jeder Aufruf wird als `event: bootstrap_admin` mit Ergebnis (`created`, `promoted`, `unchanged`, `denied`, `rate_limited`) geloggt.

```bash
curl -X POST http://localhost:3000/api/bootstrap/admin \
  -H "Content-Type: application/json" \
  -H "x-bootstrap-token: <BOOTSTRAP_ADMIN_TOKEN>" \
  -d '{
    "username": "admin",
    "email": "admin@example.com",
    "password": "StrongP@ssword123!"
  }'
```

Beispielantwort:

```json
{
  "success": true,
  "userId": 1,
  "username": "admin",
  "created": true
}
```

### RBAC: Rollen und Berechtigungen

Basispfad: `/api/admin/permissions`

Die Admin-Endpunkte prüfen Rechte auf die Systemtabellen `roles`, `user_roles` und `table_permissions` (z. B. `POST /user-roles/assign` verlangt `create` auf `user_roles`). Erlaubt ist ein Request, wenn eine Rolle des Benutzers dieses Recht in `table_permissions` hat oder der JWT einen Scope enthält, der die Systemtabelle **ausdrücklich** nennt (z. B. `user_roles:create` oder `roles:*`). Wildcard-Scopes wie `*:*` oder `*:create` gelten nur für Datentabellen, nie für Systemtabellen. So kann ein Token mit breitem Datenzugriff sich nicht selbst Admin-Rechte geben.

Wer Rechte auf `table_permissions` oder `user_roles` hat, kann damit weitere Rechte vergeben, auch auf Systemtabellen. Diese Rechte entsprechen daher Admin-Rechten und sollten nur Admin-Rollen erhalten.

- `POST /roles`
- `GET /roles`
- `DELETE /roles/:roleId`
- `POST /table-permissions`
- `POST /table-permissions/batch`
- `GET /roles/:roleId/permissions`
- `DELETE /roles/:roleId/permissions`
- `POST /roles/:sourceRoleId/copy-to/:targetRoleId`
- `POST /user-roles/assign`
- `POST /user-roles/assign-multiple`
- `DELETE /user-roles/users/:userId/roles/:roleId`
- `GET /users/:userId/roles`

Hinweis: Neben JWT greift auf diesen Endpunkten zusätzlich der `PermissionsGuard` mit `@Require*`-Decorators.

Beispiel: Rollen abrufen

```bash
curl http://localhost:3000/api/admin/permissions/roles \
  -H "Authorization: Bearer <jwt>"
```

Beispiel: Tabellenberechtigung setzen

```bash
curl -X POST http://localhost:3000/api/admin/permissions/table-permissions \
  -H "Authorization: Bearer <jwt>" \
  -H "Content-Type: application/json" \
  -d '{
    "roleId": 1,
    "tableName": "users",
    "canCreate": true,
    "canRead": true,
    "canUpdate": true,
    "canDelete": false
  }'
```

Beispiel: Rolle einem User zuweisen

```bash
curl -X POST http://localhost:3000/api/admin/permissions/user-roles/assign \
  -H "Authorization: Bearer <jwt>" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 42,
    "roleId": 1
  }'
```

### Tabellenkatalog (Admin)

- `GET /api/meta/tables`
- Auth: JWT + Rolle `admin` (in `user_roles` zugewiesen)

```bash
curl http://localhost:3000/api/meta/tables \
  -H "Authorization: Bearer <jwt>"
```

Antwort: `[{ "id": "m1a2b3", "tableName": "customers", "title": "customers" }]`

- `tableName` ist der **exakte Titel der Fachtabelle** in NocoDB. Diesen Namen verwenden Tabellenrechte (`tableName` in `/admin/permissions/table-permissions`). Das Systempräfix wird weder ergänzt noch entfernt.
- Erlaubt sind Tabellennamen aus Buchstaben, Ziffern, Leerzeichen, `_` und `-` (1–255 Zeichen, ohne Leerzeichen am Anfang oder Ende), z. B. `Customer Orders`. Dieselbe Regel gilt für Tabellenrechte. Tabellen mit anderen Zeichen im Namen (etwa `"` oder `/`) erscheinen nicht im Katalog, weil sich für sie keine Rechte vergeben lassen.
- `title` ist der Tabellentitel in NocoDB.
- Systemtabellen (`users`, `roles`, `user_roles`, `table_permissions`, `api_resources`, `api_resource_fields`, `api_resource_filters`) werden weder unter ihrem logischen noch unter ihrem präfixierten Namen gelistet. Fachtabellen benötigen kein Präfix.

### Daten-API (Records)

Generischer CRUD-Zugriff auf eigene NocoDB-Tabellen. `:table` ist der exakte
Tabellentitel in NocoDB, unabhängig von `NOCODB_TABLE_PREFIX`. Physische
Aliasnamen werden hier nicht auf andere Tabellen umgeleitet. Die aufgelösten
Titel und physischen Namen werden zusätzlich auf Systemtabellen geprüft.

| Methode  | Pfad                   | Aktion   | Antwort              |
| -------- | ---------------------- | -------- | -------------------- |
| `GET`    | `/api/data/:table`     | `read`   | `{ list, pageInfo }` |
| `GET`    | `/api/data/:table/:id` | `read`   | Datensatz            |
| `POST`   | `/api/data/:table`     | `create` | `201` + Datensatz    |
| `PATCH`  | `/api/data/:table/:id` | `update` | Datensatz            |
| `DELETE` | `/api/data/:table/:id` | `delete` | `204`                |

Query-Parameter für die Liste: `where` (NocoDB-Filter, z. B. `(Name,eq,Alice)`), `sort` (z. B. `-CreatedAt`), `limit` (1–100, Default 25), `offset` (Default 0). `pageInfo.totalRows` ist die Anzahl aller Treffer des Filters, unabhängig von `limit`/`offset`.

**Autorisierung pro Tabelle und Aktion**, sonst `403`. Erlaubt ist ein Request, wenn eins von beiden zutrifft:

- Der JWT enthält einen passenden Scope: `customers:read`, `customers:*`, `*:read` oder `*:*`. Wildcards gelten nie für Systemtabellen (siehe RBAC oben).
- Eine Rolle des Benutzers hat das Recht in `table_permissions` (siehe RBAC oben).

Alle oben genannten Systemtabellen einschließlich der drei Ressourcenkonfigurationstabellen sind über diese API nicht erreichbar und liefern `404`, ebenso unbekannte Tabellen und ungültige Namen. Auch Wildcard-Scopes umgehen diese Sperre nicht. Ein fehlender Datensatz liefert bei `GET`, `PATCH` und `DELETE` ebenfalls `404`.

**Validierung des Bodys** (`POST`/`PATCH`), sonst `400`:

- Der Body muss ein nicht-leeres JSON-Objekt sein. Schlüssel sind die Feldtitel der Tabelle.
- Felder, die es in der Tabelle nicht gibt, werden abgelehnt (`Unknown fields: …`).
- Von NocoDB verwaltete Felder sind schreibgeschützt (`Read-only fields: …`): `id`, ID, AutoNumber, Formula, Rollup, Lookup, Links, CreatedTime/LastModifiedTime, CreatedBy/LastModifiedBy, Barcode, QrCode, Button. Verknüpfungen werden nicht über diese API gepflegt.
- Lehnt NocoDB einen Wert ab (z. B. ungültige E-Mail), antwortet die API mit `400`.

Nicht-numerische IDs liefern ebenfalls `400`, ebenso `where`- oder `sort`-Ausdrücke, die NocoDB nicht verarbeiten kann. Für `:table` gilt dieselbe Namensregel wie im Tabellenkatalog (Leerzeichen URL-kodiert, z. B. `/api/data/Customer%20Orders`).

Tabellen-ID und Felder werden pro Tabelle 60 Sekunden gecacht: Neu angelegte Tabellen sind sofort erreichbar, neue Felder einer bereits genutzten Tabelle spätestens nach 60 Sekunden.

```bash
curl "http://localhost:3000/api/data/customers?where=(Name,eq,Alice)&limit=10" \
  -H "Authorization: Bearer <jwt>"

curl -X POST http://localhost:3000/api/data/customers \
  -H "Authorization: Bearer <jwt>" \
  -H "Content-Type: application/json" \
  -d '{"Name": "Bob"}'
```

## Validierung und Fehlerformat

Globale `ValidationPipe` ist aktiv:

- `whitelist: true`
- `forbidNonWhitelisted: true`
- `transform: true`

Fehler werden über den globalen `NocoDBExceptionFilter` vereinheitlicht.
Details: `docs/error-handling.md`.
