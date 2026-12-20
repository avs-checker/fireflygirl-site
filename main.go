// Command fireflygirl serves the 螢火蟲SUGO Girl site and its application API.
// It is a Go port of cloudflare/worker.mjs + cloudflare/apply.mjs (D1 → SQLite).
//
//	GET  /api/health
//	POST /api/apply
//	GET  everything else → embedded static site
package main

import (
	"bytes"
	"context"
	"database/sql"
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log"
	"math"
	"net/http"
	"os"
	"os/signal"
	"path"
	"path/filepath"
	"strconv"
	"strings"
	"syscall"
	"time"
	"unicode/utf8"

	_ "modernc.org/sqlite"
)

//go:embed index.html terms.html privacy-policy.html child-safety.html community-guidelines.html platform-rules.html assets preview
var siteFS embed.FS

//go:embed cloudflare/migrations/0001_init.sql
var schemaSQL string

const maxBodyBytes = 50_000

var allowedTypes = map[string]bool{
	"語聊師": true, "字聊師": true, "直播": true, "三種都想了解": true,
}

var allowedTimes = map[string]bool{
	"平日上午": true, "平日下午": true, "平日晚上": true,
	"週末上午": true, "週末下午": true, "週末晚上": true,
}

type server struct{ db *sql.DB }

func setCORS(w http.ResponseWriter) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "content-type, accept")
	w.Header().Set("Access-Control-Max-Age", "86400")
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	setCORS(w)
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]any{"ok": false, "error": message})
}

func (s *server) handleHealth(w http.ResponseWriter, r *http.Request) {
	dbOK := s.db != nil
	if dbOK {
		if err := s.db.PingContext(r.Context()); err != nil {
			dbOK = false
		}
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true, "db": dbOK})
}

func (s *server) handleAPI(w http.ResponseWriter, r *http.Request) {
	switch strings.TrimRight(r.URL.Path, "/") {
	case "/api/apply":
		s.handleApply(w, r)
	case "/api/health":
		s.handleHealth(w, r)
	default:
		writeError(w, http.StatusNotFound, "Not found.")
	}
}

// cleanText mirrors the Worker clean(value, max): only strings are accepted,
// whitespace is trimmed, then the value is capped at max characters.
func cleanText(v any, max int) string {
	s, ok := v.(string)
	if !ok {
		return ""
	}
	s = strings.TrimSpace(s)
	if utf8.RuneCountInString(s) > max {
		s = string([]rune(s)[:max])
	}
	return s
}

// numberValue mirrors Number(raw.age): JSON numbers and numeric strings are
// accepted. Booleans/null are deliberately not treated as valid ages.
func numberValue(v any) (float64, bool) {
	switch n := v.(type) {
	case json.Number:
		f, err := strconv.ParseFloat(string(n), 64)
		return f, err == nil
	case string:
		f, err := strconv.ParseFloat(strings.TrimSpace(n), 64)
		return f, err == nil
	case float64:
		return n, true
	default:
		return 0, false
	}
}

func parseTimes(v any) []string {
	arr, ok := v.([]any)
	if !ok {
		return nil
	}
	seen := make(map[string]bool)
	out := make([]string, 0, len(arr))
	for _, item := range arr {
		s, ok := item.(string)
		if !ok || !allowedTimes[s] || seen[s] {
			continue
		}
		seen[s] = true
		out = append(out, s)
	}
	return out
}

func (s *server) handleApply(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodOptions {
		setCORS(w)
		w.WriteHeader(http.StatusNoContent)
		return
	}
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "Method not allowed.")
		return
	}
	if r.ContentLength > maxBodyBytes {
		writeError(w, http.StatusRequestEntityTooLarge, "Payload too large.")
		return
	}
	body, err := io.ReadAll(io.LimitReader(r.Body, maxBodyBytes+1))
	if err != nil {
		writeError(w, http.StatusBadRequest, "Invalid JSON.")
		return
	}
	if len(body) > maxBodyBytes {
		writeError(w, http.StatusRequestEntityTooLarge, "Payload too large.")
		return
	}

	dec := json.NewDecoder(bytes.NewReader(body))
	dec.UseNumber()
	var raw any
	if err := dec.Decode(&raw); err != nil {
		writeError(w, http.StatusBadRequest, "Invalid JSON.")
		return
	}
	var extra any
	if err := dec.Decode(&extra); !errors.Is(err, io.EOF) {
		writeError(w, http.StatusBadRequest, "Invalid JSON.")
		return
	}
	payload, ok := raw.(map[string]any)
	if !ok {
		writeError(w, http.StatusBadRequest, "Invalid payload.")
		return
	}

	name := cleanText(payload["name"], 60)
	if utf8.RuneCountInString(name) < 2 {
		writeError(w, http.StatusBadRequest, "請填寫姓名或稱呼。")
		return
	}
	ageFloat, ageOK := numberValue(payload["age"])
	if !ageOK || math.IsNaN(ageFloat) || math.IsInf(ageFloat, 0) || ageFloat != math.Trunc(ageFloat) || ageFloat < 18 || ageFloat > 80 {
		writeError(w, http.StatusBadRequest, "年齡需介於 18–80 歲。")
		return
	}
	age := int(ageFloat)

	lineID := cleanText(payload["lineId"], 80)
	if lineID == "" {
		writeError(w, http.StatusBadRequest, "請填寫 LINE 帳號或 ID。")
		return
	}

	roleType := cleanText(payload["type"], 20)
	if !allowedTypes[roleType] {
		writeError(w, http.StatusBadRequest, "請選擇應徵類型。")
		return
	}

	times := parseTimes(payload["times"])
	if len(times) == 0 {
		writeError(w, http.StatusBadRequest, "請至少勾選一個可配合的時段。")
		return
	}

	consent, _ := payload["consent"].(bool)
	if !consent {
		writeError(w, http.StatusBadRequest, "請勾選同意，才能送出資料。")
		return
	}

	if s.db == nil {
		writeError(w, http.StatusServiceUnavailable, "系統尚未完成設定，請直接聯絡官方 LINE @178hbbxe。")
		return
	}

	timesJSON, err := json.Marshal(times)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "系統忙碌，請稍後再試。")
		return
	}
	source := cleanText(payload["source"], 40)
	if source == "" {
		source = "website"
	}
	country := strings.TrimSpace(r.Header.Get("CF-IPCountry"))
	createdAt := time.Now().UTC().Format("2006-01-02T15:04:05.000Z")

	result, err := s.db.ExecContext(r.Context(),
		`INSERT INTO applications (created_at, name, age, line_id, line_name, role_type, identity, experience, days, ig, times, why, source, country) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		createdAt, name, age, lineID,
		cleanText(payload["lineName"], 80),
		roleType,
		cleanText(payload["identity"], 40),
		cleanText(payload["experience"], 60),
		cleanText(payload["days"], 20),
		cleanText(payload["ig"], 80),
		string(timesJSON),
		cleanText(payload["why"], 2000),
		source,
		country,
	)
	if err != nil {
		log.Printf("apply insert failed: %v", err)
		writeError(w, http.StatusInternalServerError, "系統忙碌，請稍後再試。")
		return
	}
	id, _ := result.LastInsertId()
	writeJSON(w, http.StatusOK, map[string]any{"ok": true, "id": id})
}

func openDB(dbPath string) (*sql.DB, error) {
	if dir := filepath.Dir(dbPath); dir != "." {
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return nil, fmt.Errorf("create database directory: %w", err)
		}
	}
	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	if _, err := db.Exec(schemaSQL); err != nil {
		db.Close()
		return nil, fmt.Errorf("apply schema: %w", err)
	}
	_, _ = db.Exec("PRAGMA journal_mode=WAL;")
	_, _ = db.Exec("PRAGMA busy_timeout=5000;")
	if err := db.Ping(); err != nil {
		db.Close()
		return nil, err
	}
	return db, nil
}

// siteHandler serves the embedded site. Cloudflare static assets turn
// /terms.html into /terms; this handler serves both the clean path and the
// original .html URL so existing links keep working.
func siteHandler() http.Handler {
	files := http.FileServerFS(siteFS)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			http.Error(w, "Method not allowed.", http.StatusMethodNotAllowed)
			return
		}
		p := path.Clean("/" + r.URL.Path)
		if p == "/" || strings.HasSuffix(p, "/") {
			p += "index.html"
		}
		name := strings.TrimPrefix(p, "/")
		if _, err := fs.Stat(siteFS, name); err != nil && path.Ext(name) == "" {
			if _, err2 := fs.Stat(siteFS, name+".html"); err2 == nil {
				r2 := r.Clone(r.Context())
				r2.URL.Path = "/" + name + ".html"
				files.ServeHTTP(w, r2)
				return
			}
		}
		w.Header().Set("X-Content-Type-Options", "nosniff")
		if path.Ext(p) == ".html" {
			w.Header().Set("Cache-Control", "no-cache")
		}
		files.ServeHTTP(w, r)
	})
}

func newHandler(s *server) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/api/", s.handleAPI)
	mux.Handle("/", siteHandler())
	return mux
}

func main() {
	dbPath := os.Getenv("DB_PATH")
	if dbPath == "" {
		dbPath = filepath.Join("data", "applications.db")
	}
	db, err := openDB(dbPath)
	if err != nil {
		log.Fatalf("open database: %v", err)
	}
	defer db.Close()

	addr := os.Getenv("ADDR")
	if addr == "" {
		port := os.Getenv("PORT")
		if port == "" {
			port = "8080"
		}
		addr = ":" + port
	}
	srv := &http.Server{
		Addr: addr, Handler: newHandler(&server{db: db}),
		ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second,
		WriteTimeout: 30 * time.Second, IdleTimeout: 60 * time.Second,
	}
	go func() {
		log.Printf("螢火蟲SUGO Girl — listening on %s (db: %s)", addr, dbPath)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("server: %v", err)
		}
	}()
	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)
	<-stop
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := srv.Shutdown(ctx); err != nil {
		log.Printf("shutdown: %v", err)
	}
}
