package main

import (
	"database/sql"
	"fmt"
	"log"
	"os"
	"strings"
)

// A schema change. Migrations are forward-only: once released, a migration
// never changes; a fix is a new migration with the next version. Each runs
// in its own transaction together with the row that records it, and works
// on SQLite and PostgreSQL alike.
type migration struct {
	version int
	name    string
	sql     string
}

// migrations, in order. Version 1 is the schema as it was before versioned
// migrations: every statement is idempotent, so a database made by an older
// build is adopted as it is.
var migrations = []migration{
	{1, "baseline", `CREATE TABLE IF NOT EXISTS feedback (id TEXT PRIMARY KEY, payload TEXT NOT NULL, block TEXT NOT NULL, lesson TEXT NOT NULL, category TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', tags TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', dedup TEXT NOT NULL, received TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS feedback_place ON feedback(block,lesson,status);
 CREATE INDEX IF NOT EXISTS feedback_dedup ON feedback(dedup);
 CREATE TABLE IF NOT EXISTS feedback_votes(place TEXT PRIMARY KEY,total INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS threads (id TEXT PRIMARY KEY, secret TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'report', parent TEXT NOT NULL DEFAULT '', fixed_build TEXT NOT NULL DEFAULT '', fixed_at TEXT NOT NULL DEFAULT '');
 CREATE TABLE IF NOT EXISTS replies (id TEXT PRIMARY KEY, thread TEXT NOT NULL, owner TEXT NOT NULL, author TEXT NOT NULL, message TEXT NOT NULL, time TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS replies_thread ON replies(thread);
 INSERT INTO threads(id,secret) SELECT id,'' FROM feedback WHERE 1=1 ON CONFLICT(id) DO NOTHING;
 CREATE TABLE IF NOT EXISTS transfers (id TEXT PRIMARY KEY, blob TEXT NOT NULL, expires TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS transfers_expires ON transfers(expires);`},
	// The review page and the export list reports newest first.
	{2, "feedback_received_index", `CREATE INDEX IF NOT EXISTS feedback_received ON feedback(received);`},
	// Certificates of completion (cert.go) and the key that signs them.
	{3, "certificates", `CREATE TABLE IF NOT EXISTS certificates (id TEXT PRIMARY KEY, payload TEXT NOT NULL, signature TEXT NOT NULL, issued TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS cert_keys (id INTEGER PRIMARY KEY, private TEXT NOT NULL);`},
}

// schemaVersion is the version this build brings a database to.
func schemaVersion() int { return migrations[len(migrations)-1].version }

// currentVersion reads the version a database is at; 0 for a new one.
func currentVersion(db *sql.DB) (int, error) {
	if _, e := db.Exec(`CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied TEXT NOT NULL)`); e != nil {
		return 0, e
	}
	var v sql.NullInt64
	if e := db.QueryRow(`SELECT MAX(version) FROM schema_migrations`).Scan(&v); e != nil {
		return 0, e
	}
	return int(v.Int64), nil
}

// migrate brings the database to schemaVersion. A database written by a
// newer build is refused rather than used: this build does not know its
// tables, and migrations do not go backwards. Before changing a SQLite
// database that already has data, it keeps a copy next to it
// (<file>.before-v<N>), so a failed upgrade can be undone by hand.
func migrate(db *sql.DB, sqlitePath string) error {
	have, e := currentVersion(db)
	if e != nil {
		return e
	}
	want := schemaVersion()
	if have > want {
		return fmt.Errorf("the database is at schema version %d, newer than this build's %d: run a build of the service that knows it", have, want)
	}
	if have == want {
		return nil
	}
	if sqlitePath != "" && hasData(db) {
		copyPath := fmt.Sprintf("%s.before-v%d", sqlitePath, want)
		os.Remove(copyPath)
		if _, e := db.Exec(`VACUUM INTO ` + quoteSQL(copyPath)); e != nil {
			return fmt.Errorf("copy before migration: %w", e)
		}
		log.Printf("kept a copy of the database at schema %d in %s", have, copyPath)
	}
	for _, m := range migrations {
		if m.version <= have {
			continue
		}
		if e := apply(db, m); e != nil {
			return fmt.Errorf("migration %d (%s): %w", m.version, m.name, e)
		}
		log.Printf("database migrated to schema %d (%s)", m.version, m.name)
	}
	return nil
}

func apply(db *sql.DB, m migration) error {
	tx, e := db.Begin()
	if e != nil {
		return e
	}
	defer tx.Rollback()
	for _, stmt := range strings.Split(m.sql, ";") {
		if strings.TrimSpace(stmt) == "" {
			continue
		}
		if _, e := tx.Exec(stmt); e != nil {
			return e
		}
	}
	if _, e := tx.Exec(`INSERT INTO schema_migrations(version,name,applied) VALUES($1,$2,CURRENT_TIMESTAMP)`, m.version, m.name); e != nil {
		return e
	}
	return tx.Commit()
}

// hasData tells whether a database holds any table besides schema_migrations.
func hasData(db *sql.DB) bool {
	var n int
	if db.QueryRow(`SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name<>'schema_migrations'`).Scan(&n) != nil {
		return false
	}
	return n > 0
}

func quoteSQL(s string) string { return "'" + strings.ReplaceAll(s, "'", "''") + "'" }
