package main

import (
	"database/sql"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
)

// The schema as builds before versioned migrations made it (up to 0.1.0's predecessors).
const legacySchema = `CREATE TABLE feedback (id TEXT PRIMARY KEY, payload TEXT NOT NULL, block TEXT NOT NULL, lesson TEXT NOT NULL, category TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', tags TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', dedup TEXT NOT NULL, received TEXT NOT NULL);
CREATE INDEX feedback_place ON feedback(block,lesson,status);
CREATE INDEX feedback_dedup ON feedback(dedup);
INSERT INTO feedback(id,payload,block,lesson,category,dedup,received) VALUES('old-report-1','{"schema":"dt.feedback/v1","id":"old-report-1","message":"kept"}','linux','linux.terminal','text','d','2026-11-01T00:00:00Z');`

func rawDB(t *testing.T, file string) *sql.DB {
	t.Helper()
	db, e := sql.Open("sqlite", file)
	if e != nil {
		t.Fatal(e)
	}
	t.Cleanup(func() { db.Close() })
	return db
}

func schemaOf(t *testing.T, db *sql.DB) int {
	t.Helper()
	v, e := currentVersion(db)
	if e != nil {
		t.Fatal(e)
	}
	return v
}

func indexExists(db *sql.DB, name string) bool {
	var n int
	db.QueryRow(`SELECT COUNT(*) FROM sqlite_master WHERE type='index' AND name=$1`, name).Scan(&n)
	return n == 1
}

func TestMigrationsAreOrdered(t *testing.T) {
	for i, m := range migrations {
		if m.version != i+1 || m.name == "" || strings.TrimSpace(m.sql) == "" {
			t.Fatalf("migration %d: versions must run 1, 2, 3… without gaps and have a name and SQL", i)
		}
	}
}

func TestFreshDatabaseIsAtTheLatestSchema(t *testing.T) {
	file := filepath.Join(t.TempDir(), "f.sqlite")
	db, e := openDB(file)
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	if v := schemaOf(t, db); v != schemaVersion() {
		t.Fatalf("schema %d, want %d", v, schemaVersion())
	}
	if _, e := os.Stat(file + ".before-v" + itoa(schemaVersion())); e == nil {
		t.Fatal("a new database needs no copy before migration")
	}
}

func TestLegacyDatabaseIsAdoptedWithItsData(t *testing.T) {
	file := filepath.Join(t.TempDir(), "f.sqlite")
	if _, e := rawDB(t, file).Exec(legacySchema); e != nil {
		t.Fatal(e)
	}
	db, e := openDB(file)
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	if v := schemaOf(t, db); v != schemaVersion() {
		t.Fatalf("schema %d, want %d", v, schemaVersion())
	}
	var secret string
	if e := db.QueryRow(`SELECT secret FROM threads WHERE id='old-report-1'`).Scan(&secret); e != nil {
		t.Fatalf("the old report has no thread: %v", e)
	}
	s := &server{db: db}
	items, e := s.list(nil)
	if e != nil || len(items) != 1 || items[0].Report.Message != "kept" {
		t.Fatalf("old report lost: %v %+v", e, items)
	}
	if e := checkSQLite(file + ".before-v" + itoa(schemaVersion())); e != nil {
		t.Fatalf("no copy of the database before the migration: %v", e)
	}
}

func TestUpgradeAppliesOnlyNewMigrations(t *testing.T) {
	file := filepath.Join(t.TempDir(), "f.sqlite")
	// A database left by a build that knew only migration 1.
	db := rawDB(t, file)
	if _, e := currentVersion(db); e != nil {
		t.Fatal(e)
	}
	if e := apply(db, migrations[0]); e != nil {
		t.Fatal(e)
	}
	if _, e := db.Exec(`INSERT INTO feedback(id,payload,block,lesson,category,dedup,received) VALUES('r-12345678','{"message":"still here"}','b','l','text','d','2026-11-02T00:00:00Z')`); e != nil {
		t.Fatal(e)
	}
	if indexExists(db, "feedback_received") {
		t.Fatal("migration 2 ran too early")
	}
	db.Close()
	db2, e := openDB(file)
	if e != nil {
		t.Fatal(e)
	}
	defer db2.Close()
	if !indexExists(db2, "feedback_received") {
		t.Fatal("migration 2 did not run")
	}
	var n int
	db2.QueryRow(`SELECT COUNT(*) FROM schema_migrations`).Scan(&n)
	if n != len(migrations) {
		t.Fatalf("%d migrations recorded, want %d", n, len(migrations))
	}
	var msg string
	if e := db2.QueryRow(`SELECT payload FROM feedback WHERE id='r-12345678'`).Scan(&msg); e != nil || !strings.Contains(msg, "still here") {
		t.Fatalf("data lost: %v", e)
	}
	// Opening again changes nothing.
	db2.Close()
	db3, e := openDB(file)
	if e != nil {
		t.Fatal(e)
	}
	db3.Close()
}

func TestNewerDatabaseIsRefused(t *testing.T) {
	file := filepath.Join(t.TempDir(), "f.sqlite")
	db, e := openDB(file)
	if e != nil {
		t.Fatal(e)
	}
	db.Exec(`INSERT INTO schema_migrations(version,name,applied) VALUES(999,'future','now')`)
	db.Close()
	if _, e := openDB(file); e == nil || !strings.Contains(e.Error(), "newer than this build") {
		t.Fatalf("a database from a newer build was opened: %v", e)
	}
}

func TestBackupAndRestore(t *testing.T) {
	s := testServer(t)
	s.sqlite = true
	if _, e := s.save(sample()); e != nil {
		t.Fatal(e)
	}
	srv := httptest.NewServer(s.handler())
	defer srv.Close()
	t.Setenv("ADMIN_TOKEN", "test-token")
	dir := t.TempDir()
	for i := 0; i < 3; i++ {
		if e := backupCmd([]string{"--source", srv.URL, "--to", dir, "--keep", "2"}); e != nil {
			t.Fatal(e)
		}
	}
	names, _ := dirTarget(dir).list()
	if len(names) < 1 || len(names) > 2 {
		t.Fatalf("kept %d backups, want at most 2", len(names))
	}
	target := filepath.Join(t.TempDir(), "restored.sqlite")
	if e := restoreCmd([]string{"--from", dir, "--to", target}); e != nil {
		t.Fatal(e)
	}
	db, e := openDB(target)
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	items, e := (&server{db: db}).list(nil)
	if e != nil || len(items) != 1 || items[0].Report.ID != sample().ID {
		t.Fatalf("restored database: %v %+v", e, items)
	}
	// --if-empty leaves an existing database alone; without it restore refuses.
	if e := restoreCmd([]string{"--from", dir, "--to", target, "--if-empty"}); e != nil {
		t.Fatal(e)
	}
	if e := restoreCmd([]string{"--from", dir, "--to", target}); e == nil {
		t.Fatal("restore overwrote a live database")
	}
	if e := restoreCmd([]string{"--from", dir, "--to", target, "--force"}); e != nil {
		t.Fatal(e)
	}
	if aside, _ := filepath.Glob(target + ".replaced-*"); len(aside) != 1 {
		t.Fatalf("the replaced database was not kept: %v", aside)
	}
	// Nothing to restore from an empty place with --if-empty: a fresh start.
	if e := restoreCmd([]string{"--from", t.TempDir(), "--to", filepath.Join(t.TempDir(), "x.sqlite"), "--if-empty"}); e != nil {
		t.Fatal(e)
	}
}

func TestBackupNeedsTheToken(t *testing.T) {
	s := testServer(t)
	s.sqlite = true
	srv := httptest.NewServer(s.handler())
	defer srv.Close()
	t.Setenv("ADMIN_TOKEN", "wrong")
	if e := backupCmd([]string{"--source", srv.URL, "--to", t.TempDir()}); e == nil || !strings.Contains(e.Error(), "401") {
		t.Fatalf("backup without the token: %v", e)
	}
}

func itoa(n int) string { return strconv.Itoa(n) }
