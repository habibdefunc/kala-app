package test

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/habibdefunc/kala-app/internal/entity"
	"github.com/habibdefunc/kala-app/internal/model"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func doJSONRequest(t *testing.T, method, path string, body any, bearerToken string) *http.Response {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		require.NoError(t, json.NewEncoder(&buf).Encode(body))
	}
	req := httptest.NewRequest(method, path, &buf)
	req.Header.Set("Content-Type", "application/json")
	if bearerToken != "" {
		req.Header.Set("Authorization", "Bearer "+bearerToken)
	}
	resp, err := app.Test(req, 10_000)
	require.NoError(t, err)
	return resp
}

func cleanupTestUser(t *testing.T, userID string) {
	t.Helper()
	if db == nil || userID == "" {
		return
	}
	_ = db.Unscoped().Where("daily_note_id IN (SELECT id FROM daily_notes WHERE user_id = ?)", userID).Delete(&entity.DailyNoteTag{}).Error
	_ = db.Unscoped().Where("user_id = ?", userID).Delete(&entity.DailyNote{}).Error
	_ = db.Unscoped().Where("user_id = ?", userID).Delete(&entity.Tag{}).Error
	_ = db.Unscoped().Where("user_id = ?", userID).Delete(&entity.RefreshToken{}).Error
	_ = db.Unscoped().Where("id = ?", userID).Delete(&entity.User{}).Error
}

func TestAuthProfileAndNotesIntegrationFlow(t *testing.T) {
	if db == nil {
		t.Skip("database not configured; skipping integration test")
	}

	email := fmt.Sprintf("kala-test-%s@example.com", uuid.NewString()[:8])
	password := "rahasia123"
	newPassword := "rahasiaBaru456"
	var createdUserID string

	t.Cleanup(func() {
		cleanupTestUser(t, createdUserID)
	})

	// 1. Register
	regResp := doJSONRequest(t, http.MethodPost, "/api/auth/register", map[string]any{
		"name":     "Tester Kala",
		"email":    email,
		"password": password,
		"timezone": "Asia/Jakarta",
	}, "")
	defer regResp.Body.Close()
	require.Equal(t, http.StatusCreated, regResp.StatusCode)

	var regBody model.WebResponse[model.AuthResponse]
	require.NoError(t, json.NewDecoder(regResp.Body).Decode(&regBody))
	require.NotNil(t, regBody.Data.User)
	createdUserID = regBody.Data.User.ID
	assert.NotEmpty(t, regBody.Data.AccessToken)
	assert.NotEmpty(t, regBody.Data.RefreshToken)

	// 2. Login without remember_me (default 30 min = 1800s)
	loginShortResp := doJSONRequest(t, http.MethodPost, "/api/auth/login", map[string]any{
		"email":       email,
		"password":    password,
		"remember_me": false,
	}, "")
	defer loginShortResp.Body.Close()
	require.Equal(t, http.StatusOK, loginShortResp.StatusCode)

	var loginShortBody model.WebResponse[model.AuthResponse]
	require.NoError(t, json.NewDecoder(loginShortResp.Body).Decode(&loginShortBody))
	assert.Equal(t, int64(30*60), loginShortBody.Data.ExpiresIn)

	// 3. Login with remember_me: true (extended TTL = 30 days)
	loginLongResp := doJSONRequest(t, http.MethodPost, "/api/auth/login", map[string]any{
		"email":       email,
		"password":    password,
		"remember_me": true,
	}, "")
	defer loginLongResp.Body.Close()
	require.Equal(t, http.StatusOK, loginLongResp.StatusCode)

	var loginLongBody model.WebResponse[model.AuthResponse]
	require.NoError(t, json.NewDecoder(loginLongResp.Body).Decode(&loginLongBody))
	assert.Greater(t, loginLongBody.Data.ExpiresIn, loginShortBody.Data.ExpiresIn)
	token := loginLongBody.Data.AccessToken
	refreshToken := loginLongBody.Data.RefreshToken

	// 4. Upsert daily note with hashtags & checklist
	today := time.Now().Format("2006-01-02")
	upsertResp := doJSONRequest(t, http.MethodPut, "/api/notes/"+today, map[string]any{
		"content":   "[ ] Beli kopi 15k #ngopi",
		"mood":      "happy",
		"is_pinned": true,
	}, token)
	defer upsertResp.Body.Close()
	require.Equal(t, http.StatusOK, upsertResp.StatusCode)

	var upsertBody model.WebResponse[model.UpsertDailyNoteResponse]
	require.NoError(t, json.NewDecoder(upsertResp.Body).Decode(&upsertBody))
	assert.True(t, upsertBody.Data.Note.Exists)
	assert.Equal(t, []string{"ngopi"}, upsertBody.Data.Note.Tags)
	assert.GreaterOrEqual(t, upsertBody.Data.Streak.CurrentStreak, 1)

	// 5. GetMe profile + stats
	meResp := doJSONRequest(t, http.MethodGet, "/api/me", nil, token)
	defer meResp.Body.Close()
	require.Equal(t, http.StatusOK, meResp.StatusCode)

	var meBody model.WebResponse[model.UserProfileResponse]
	require.NoError(t, json.NewDecoder(meResp.Body).Decode(&meBody))
	assert.Equal(t, "Tester Kala", meBody.Data.Name)
	assert.Equal(t, int64(1), meBody.Data.Stats.TotalNotes)
	assert.GreaterOrEqual(t, meBody.Data.Stats.CurrentStreak, 1)

	// 6. UpdateProfile & UpdatePreferences
	updProfResp := doJSONRequest(t, http.MethodPatch, "/api/me", map[string]any{
		"name": "Tester Updated",
		"bio":  "Menulis tiap hari",
	}, token)
	defer updProfResp.Body.Close()
	require.Equal(t, http.StatusOK, updProfResp.StatusCode)

	updPrefResp := doJSONRequest(t, http.MethodPatch, "/api/me/preferences", map[string]any{
		"timezone": "Asia/Makassar",
	}, token)
	defer updPrefResp.Body.Close()
	require.Equal(t, http.StatusOK, updPrefResp.StatusCode)

	// 7. Search notes & List tags & Calendar
	searchResp := doJSONRequest(t, http.MethodGet, "/api/notes?q=kopi&pinned=true", nil, token)
	defer searchResp.Body.Close()
	require.Equal(t, http.StatusOK, searchResp.StatusCode)

	var searchBody model.WebResponse[[]model.DailyNoteSummaryResponse]
	require.NoError(t, json.NewDecoder(searchResp.Body).Decode(&searchBody))
	require.Len(t, searchBody.Data, 1)
	assert.Equal(t, today, searchBody.Data[0].NoteDate)

	tagsResp := doJSONRequest(t, http.MethodGet, "/api/tags", nil, token)
	defer tagsResp.Body.Close()
	require.Equal(t, http.StatusOK, tagsResp.StatusCode)

	calResp := doJSONRequest(t, http.MethodGet, "/api/notes/calendar?month="+today[:7], nil, token)
	defer calResp.Body.Close()
	require.Equal(t, http.StatusOK, calResp.StatusCode)

	// 8. ChangePassword (wrong current password -> 400, valid -> 200)
	badPwResp := doJSONRequest(t, http.MethodPut, "/api/me/password", map[string]any{
		"current_password": "salah-password",
		"new_password":     newPassword,
	}, token)
	defer badPwResp.Body.Close()
	assert.Equal(t, http.StatusBadRequest, badPwResp.StatusCode)

	okPwResp := doJSONRequest(t, http.MethodPut, "/api/me/password", map[string]any{
		"current_password": password,
		"new_password":     newPassword,
	}, token)
	defer okPwResp.Body.Close()
	require.Equal(t, http.StatusOK, okPwResp.StatusCode)

	// 9. Logout
	logoutResp := doJSONRequest(t, http.MethodPost, "/api/auth/logout", map[string]any{
		"refresh_token": refreshToken,
	}, token)
	defer logoutResp.Body.Close()
	require.Equal(t, http.StatusOK, logoutResp.StatusCode)
}
