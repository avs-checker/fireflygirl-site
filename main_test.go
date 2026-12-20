package main

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
)

func newTestServer(t *testing.T) (*httptest.Server, *sql.DB) {
	t.Helper()
	db, err := openDB(filepath.Join(t.TempDir(), "applications-test.db"))
	if err != nil {
		t.Fatal(err)
	}
	ts := httptest.NewServer(newHandler(&server{db: db}))
	t.Cleanup(func() { ts.Close(); db.Close() })
	return ts, db
}

func readJSON(t *testing.T, res *http.Response) map[string]any {
	t.Helper()
	body, err := io.ReadAll(res.Body)
	res.Body.Close()
	if err != nil {
		t.Fatal(err)
	}
	var out map[string]any
	if err := json.Unmarshal(body, &out); err != nil {
		t.Fatalf("decode %q: %v", body, err)
	}
	return out
}

func postJSON(t *testing.T, url string, payload any) (*http.Response, map[string]any) {
	t.Helper()
	b, err := json.Marshal(payload)
	if err != nil {
		t.Fatal(err)
	}
	res, err := http.Post(url, "application/json", bytes.NewReader(b))
	if err != nil {
		t.Fatal(err)
	}
	return res, readJSON(t, res)
}

func validPayload() map[string]any {
	return map[string]any{
		"name": "測試者", "age": 25, "lineId": "test_line_id", "lineName": "測試 LINE",
		"type": "語聊師", "identity": "女", "experience": "有", "days": "3-5 天",
		"ig": "@test", "times": []string{"平日晚上", "週末下午"}, "why": "想試試",
		"consent": true, "source": "website",
	}
}

func TestHealth(t *testing.T) {
	ts, db := newTestServer(t)
	defer ts.Close()
	res, err := http.Get(ts.URL + "/api/health")
	if err != nil {
		t.Fatal(err)
	}
	body := readJSON(t, res)
	if res.StatusCode != 200 || body["ok"] != true || body["db"] != true {
		t.Fatalf("health = %d %#v", res.StatusCode, body)
	}
	if err := db.Ping(); err != nil {
		t.Fatal(err)
	}
}

func TestStaticRoutes(t *testing.T) {
	ts, _ := newTestServer(t)
	defer ts.Close()
	for _, path := range []string{"/", "/terms", "/terms.html", "/privacy-policy", "/child-safety", "/community-guidelines", "/platform-rules"} {
		res, err := http.Get(ts.URL + path)
		if err != nil {
			t.Fatal(err)
		}
		body, _ := io.ReadAll(res.Body)
		res.Body.Close()
		if res.StatusCode != 200 || !strings.Contains(string(body), "螢火蟲SUGO Girl") {
			t.Errorf("GET %s = %d (contains name: %v)", path, res.StatusCode, strings.Contains(string(body), "螢火蟲SUGO Girl"))
		}
	}
}

func TestAPIUnknownIsJSON404(t *testing.T) {
	ts, _ := newTestServer(t)
	defer ts.Close()
	res, err := http.Get(ts.URL + "/api/unknown")
	if err != nil {
		t.Fatal(err)
	}
	body := readJSON(t, res)
	if res.StatusCode != 404 || body["ok"] != false || body["error"] != "Not found." {
		t.Fatalf("unknown api = %d %#v", res.StatusCode, body)
	}
}

func TestApplyValid(t *testing.T) {
	ts, db := newTestServer(t)
	defer ts.Close()
	p := validPayload()
	p["times"] = []string{"平日晚上", "週末下午", "平日晚上", "不存在"}
	res, body := postJSON(t, ts.URL+"/api/apply", p)
	if res.StatusCode != 200 || body["ok"] != true {
		t.Fatalf("apply = %d %#v", res.StatusCode, body)
	}
	id := int64(body["id"].(float64))
	var name, lineID, role, times, source, country string
	var age int
	err := db.QueryRow("SELECT name, age, line_id, role_type, times, source, country FROM applications WHERE id = ?", id).Scan(&name, &age, &lineID, &role, &times, &source, &country)
	if err != nil {
		t.Fatal(err)
	}
	if name != "測試者" || age != 25 || lineID != "test_line_id" || role != "語聊師" || source != "website" {
		t.Fatalf("stored: %q %d %q %q %q %q", name, age, lineID, role, source, country)
	}
	if times != `["平日晚上","週末下午"]` {
		t.Fatalf("times = %s", times)
	}
}

func TestApplyValidation(t *testing.T) {
	ts, db := newTestServer(t)
	defer ts.Close()
	cases := []struct {
		name   string
		mutate func(map[string]any)
		want   string
	}{
		{"name too short", func(p map[string]any) { p["name"] = "a" }, "請填寫姓名或稱呼。"},
		{"age under 18", func(p map[string]any) { p["age"] = 17 }, "年齡需介於 18–80 歲。"},
		{"age non-integer", func(p map[string]any) { p["age"] = 25.5 }, "年齡需介於 18–80 歲。"},
		{"missing line ID", func(p map[string]any) { p["lineId"] = "  " }, "請填寫 LINE 帳號或 ID。"},
		{"invalid type", func(p map[string]any) { p["type"] = "直播主播" }, "請選擇應徵類型。"},
		{"invalid times", func(p map[string]any) { p["times"] = []string{"不存在"} }, "請至少勾選一個可配合的時段。"},
		{"no consent", func(p map[string]any) { p["consent"] = false }, "請勾選同意，才能送出資料。"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			p := validPayload()
			tc.mutate(p)
			res, body := postJSON(t, ts.URL+"/api/apply", p)
			if res.StatusCode != 400 || body["ok"] != false || body["error"] != tc.want {
				t.Fatalf("got %d %#v, want 400 %q", res.StatusCode, body, tc.want)
			}
		})
	}
	var count int
	if err := db.QueryRow("SELECT COUNT(*) FROM applications").Scan(&count); err != nil || count != 0 {
		t.Fatalf("invalid payloads inserted %d rows (err %v)", count, err)
	}
}

func TestApplyMethodSizeAndCORS(t *testing.T) {
	ts, _ := newTestServer(t)
	defer ts.Close()

	res, err := http.Get(ts.URL + "/api/apply")
	if err != nil {
		t.Fatal(err)
	}
	_ = readJSON(t, res)
	if res.StatusCode != 405 {
		t.Fatalf("GET apply = %d", res.StatusCode)
	}

	req, _ := http.NewRequest("OPTIONS", ts.URL+"/api/apply", nil)
	res, err = http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	res.Body.Close()
	if res.StatusCode != 204 || res.Header.Get("Access-Control-Allow-Origin") != "*" {
		t.Fatalf("OPTIONS = %d, CORS %q", res.StatusCode, res.Header.Get("Access-Control-Allow-Origin"))
	}

	big := strings.Repeat(" ", maxBodyBytes+1)
	res, err = http.Post(ts.URL+"/api/apply", "application/json", strings.NewReader(big))
	if err != nil {
		t.Fatal(err)
	}
	body := readJSON(t, res)
	if res.StatusCode != 413 || body["error"] != "Payload too large." {
		t.Fatalf("oversize = %d %#v", res.StatusCode, body)
	}

	res, err = http.Post(ts.URL+"/api/apply", "application/json", strings.NewReader("{bad"))
	if err != nil {
		t.Fatal(err)
	}
	body = readJSON(t, res)
	if res.StatusCode != 400 || body["error"] != "Invalid JSON." {
		t.Fatalf("bad json = %d %#v", res.StatusCode, body)
	}
}
