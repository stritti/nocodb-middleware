# NocoDB Tabellen-Schema

## Zweck

Diese Middleware benötigt ein kleines Set an NocoDB-Tabellen für Benutzer, Rollen und Tabellenrechte.
Ohne diese Tabellen funktionieren RBAC, Rollen-Zuweisungen und der Bootstrap-Prozess nicht.

Die Tabellen und ihre Felder legt `DatabaseInitializationService` beim Start vollständig über die NocoDB v3 Meta API an. Manuelle Schritte in NocoDB sind nicht nötig. Die Initialisierung ist idempotent: Bei jedem Start werden fehlende Tabellen und Felder ergänzt, vorhandene bleiben unverändert.

Geprüft gegen **NocoDB 0.301.3** (siehe `docker-compose.yml` und den CI-Job „Integration").

## Überblick

1. `users`
2. `roles`
3. `user_roles`
4. `table_permissions`

## Feldnamen

Die NocoDB v3 Data API schlüsselt Datensätze nach dem **Feldtitel**. Die Felder heißen deshalb genau so wie im Code (`username`, `role_name`, …). Wer Felder in der NocoDB-Oberfläche umbenennt, bricht die Middleware: Der nächste Start legt das Feld unter dem erwarteten Namen neu an, die Daten im umbenannten Feld werden nicht mehr gelesen.

## Beziehungen über ID-Felder

Zuordnungen werden als **Zahlenfelder** (`user_id`, `role_id`) gespeichert, nicht als NocoDB-Link-Felder. Grund: In NocoDB v3 lassen sich Link-Felder nicht nach der ID des verknüpften Datensatzes filtern (`(role.id,eq,1)` ist ungültig, `(role,eq,1)` vergleicht die *Anzahl* der Links). Die Rechteprüfung braucht genau diese Filter.

```text
users.Id      ←── user_roles.user_id
roles.Id      ←── user_roles.role_id
roles.Id      ←── table_permissions.role_id
```

- Ein Benutzer kann mehrere Rollen haben, eine Rolle mehreren Benutzern zugewiesen sein.
- Eine Rolle hat pro Tabelle ein eigenes CRUD-Rechteset.

## Tabellen im Detail

### `users`

| Feld | Typ | Zweck |
|---|---|---|
| `username` | SingleLineText | Benutzername |
| `email` | Email | E-Mail |
| `password_hash` | LongText | Hash aus Bootstrap/Provisionierung; die Middleware bietet keinen Passwort-Login |
| `is_active` | Checkbox | Inaktive Benutzer werden bei der JWT-Prüfung abgelehnt |
| `auth_provider` | SingleLineText | `local` oder externer IdP |
| `external_subject` | SingleLineText | `sub` des externen IdP |

Die JWT-Strategie liest den Benutzer über die numerische `Id` aus `sub`.

### `roles`

| Feld | Typ | Zweck |
|---|---|---|
| `role_name` | SingleLineText | eindeutiger Rollenname |
| `description` | LongText | Beschreibung |
| `is_system_role` | Checkbox | Systemrolle |

Beim Start wird die Rolle `admin` sichergestellt.

### `user_roles`

| Feld | Typ | Zweck |
|---|---|---|
| `user_id` | Number | `Id` des Benutzers |
| `role_id` | Number | `Id` der Rolle |
| `assigned_at` | DateTime | Zeitpunkt der Zuweisung |

### `table_permissions`

| Feld | Typ | Zweck |
|---|---|---|
| `role_id` | Number | `Id` der Rolle |
| `table_name` | SingleLineText | Exakter Titel der Fachtabelle; bei internen Tabellen der logische Systemname |
| `can_create` | Checkbox | CREATE erlaubt |
| `can_read` | Checkbox | READ erlaubt |
| `can_update` | Checkbox | UPDATE erlaubt |
| `can_delete` | Checkbox | DELETE erlaubt |

Nicht gesetzte Rechte gelten als verweigert. Hat ein Benutzer mehrere Rollen, gilt die Vereinigung ihrer Rechte.

## Verhalten beim Start

1. Fehlende Systemtabellen mit allen Feldern anlegen
2. In vorhandenen Systemtabellen fehlende Felder ergänzen
3. Rolle `admin` sicherstellen
4. Für `admin` volle Rechte auf die vier Systemtabellen sicherstellen

Schlägt das Anlegen einer Tabelle fehl, wird der Seed übersprungen und der Fehler geloggt.

Den ersten Admin-Benutzer legt `POST /api/bootstrap/admin` an (siehe [API](./api.md)).

## Beispiel-Datensätze

`table_permissions` nach dem ersten Start (Rolle `admin` hat die `Id` 1):

| role_id | table_name | can_create | can_read | can_update | can_delete |
|---:|---|---:|---:|---:|---:|
| 1 | `users` | true | true | true | true |
| 1 | `roles` | true | true | true | true |
| 1 | `user_roles` | true | true | true | true |
| 1 | `table_permissions` | true | true | true | true |

## Table Prefix

`NOCODB_TABLE_PREFIX` gilt ausschließlich für die sieben Middleware-Systemtabellen:
`users`, `roles`, `user_roles`, `table_permissions`, `api_resources`,
`api_resource_fields` und `api_resource_filters`. Interne Lookups und
Systemrechte verwenden weiterhin deren logische Namen.

- Konfiguration: `NOCODB_TABLE_PREFIX=app_`
- Systemtabellen in NocoDB: `app_users`, `app_roles`, `app_user_roles`, `app_table_permissions`, `app_api_resources`, `app_api_resource_fields`, `app_api_resource_filters`
- Eine Fachtabelle `TREE_INFO` bleibt `TREE_INFO`; sie muss nicht `app_TREE_INFO` heißen.
- Ressourcen, Rechte und Daten-API referenzieren Fachtabellen über ihren exakten Titel, z. B. `table_name=TREE_INFO` und `/api/data/TREE_INFO`.
- Der Tabellenkatalog liefert Fachtabellennamen unverändert. Systemtabellen bleiben unter ihren logischen und präfixierten Namen verborgen.

Es gibt keinen stillen Fallback zwischen `TREE_INFO` und `app_TREE_INFO`.
Falls eine Fachtabelle bereits einen präfixierten Titel wie `app_customers`
besitzt, bleibt dieser unverändert; Ressourcen, Tabellenrechte und API-Aufrufe
müssen dann ausdrücklich `app_customers` verwenden. Frühere Versionen haben
das Präfix fälschlich auf alle Tabellen angewendet. Beim Upgrade werden weder
Tabellen umbenannt noch Berechtigungen automatisch erweitert. Bestehende
Referenzen auf solche Fachtabellen gegebenenfalls auf den vollen Titel anpassen.

## Umstieg von früheren Versionen

Versionen bis 0.7.x haben Tabellen mit menschenlesbaren Titeln (`Users`, `Table Permissions`) und Link-Felder (`user`, `role`) angelegt. Gegen NocoDB v3 waren diese Daten über die Middleware ohnehin nicht nutzbar. Beim ersten Start einer neueren Version entstehen die Tabellen unter den neuen Titeln neu. Alte Tabellen mit diesen Titeln können nach Prüfung in NocoDB gelöscht werden.

Das alte Schema wird **nicht unterstützt und nicht migriert**. Wird eine alte Tabelle trotzdem als Systemtabelle erkannt (z. B. weil ihr physischer Name `user_roles` bzw. `table_permissions` lautet und die NocoDB-Version `table_name` liefert), **bricht der Start mit einer Fehlermeldung ab**. Die Middleware ergänzt die Tabelle bewusst nicht um leere Zahlenfelder, denn dann hätten alle Benutzer, auch Administratoren, still ihre Rechte verloren.

Abhilfe: Die alten Systemtabellen in NocoDB umbenennen oder löschen und neu starten. Sie entstehen leer neu; der erste Admin wird per `POST /api/bootstrap/admin` angelegt, Rollen und Rechte werden neu vergeben.
