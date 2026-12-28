package test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/habibdefunc/kala-app/internal/model"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestCreateExample(t *testing.T) {
	if db == nil {
		t.Skip("skipping integration test: database not configured in .env")
	}
	ClearExamples()

	reqBody, err := json.Marshal(model.CreateExampleRequest{
		Name:        "Sample Item",
		Description: "Integration test item",
	})
	require.NoError(t, err)

	req := httptest.NewRequest(http.MethodPost, "/api/examples", bytes.NewReader(reqBody))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")

	resp, err := app.Test(req)
	require.NoError(t, err)
	defer resp.Body.Close()

	assert.Equal(t, http.StatusCreated, resp.StatusCode)

	var body model.WebResponse[model.ExampleResponse]
	err = json.NewDecoder(resp.Body).Decode(&body)
	require.NoError(t, err)
	assert.NotEmpty(t, body.Data.ID)
	assert.Equal(t, "Sample Item", body.Data.Name)
	assert.Equal(t, "Integration test item", body.Data.Description)
}

func TestCreateExampleFailed(t *testing.T) {
	if db == nil {
		t.Skip("skipping integration test: database not configured in .env")
	}
	ClearExamples()

	reqBody, err := json.Marshal(model.CreateExampleRequest{
		Name:        "",
		Description: "Missing required name",
	})
	require.NoError(t, err)

	req := httptest.NewRequest(http.MethodPost, "/api/examples", bytes.NewReader(reqBody))
	req.Header.Set("Content-Type", "application/json")

	resp, err := app.Test(req)
	require.NoError(t, err)
	defer resp.Body.Close()

	assert.Equal(t, http.StatusBadRequest, resp.StatusCode)
}

func TestGetExample(t *testing.T) {
	if db == nil {
		t.Skip("skipping integration test: database not configured in .env")
	}
	ClearExamples()

	// Create first
	createBody, _ := json.Marshal(model.CreateExampleRequest{Name: "Find Me", Description: "Desc"})
	createReq := httptest.NewRequest(http.MethodPost, "/api/examples", bytes.NewReader(createBody))
	createReq.Header.Set("Content-Type", "application/json")
	createResp, err := app.Test(createReq)
	require.NoError(t, err)
	defer createResp.Body.Close()

	var created model.WebResponse[model.ExampleResponse]
	require.NoError(t, json.NewDecoder(createResp.Body).Decode(&created))

	// Get by ID
	req := httptest.NewRequest(http.MethodGet, "/api/examples/"+created.Data.ID, nil)
	resp, err := app.Test(req)
	require.NoError(t, err)
	defer resp.Body.Close()

	assert.Equal(t, http.StatusOK, resp.StatusCode)

	var body model.WebResponse[model.ExampleResponse]
	require.NoError(t, json.NewDecoder(resp.Body).Decode(&body))
	assert.Equal(t, created.Data.ID, body.Data.ID)
	assert.Equal(t, "Find Me", body.Data.Name)
}

func TestGetExampleNotFound(t *testing.T) {
	if db == nil {
		t.Skip("skipping integration test: database not configured in .env")
	}
	ClearExamples()

	req := httptest.NewRequest(http.MethodGet, "/api/examples/non-existent-id", nil)
	resp, err := app.Test(req)
	require.NoError(t, err)
	defer resp.Body.Close()

	assert.Equal(t, http.StatusNotFound, resp.StatusCode)
}

func TestUpdateExample(t *testing.T) {
	if db == nil {
		t.Skip("skipping integration test: database not configured in .env")
	}
	ClearExamples()

	createBody, _ := json.Marshal(model.CreateExampleRequest{Name: "Old Name", Description: "Old"})
	createReq := httptest.NewRequest(http.MethodPost, "/api/examples", bytes.NewReader(createBody))
	createReq.Header.Set("Content-Type", "application/json")
	createResp, err := app.Test(createReq)
	require.NoError(t, err)
	defer createResp.Body.Close()

	var created model.WebResponse[model.ExampleResponse]
	require.NoError(t, json.NewDecoder(createResp.Body).Decode(&created))

	updateBody, _ := json.Marshal(model.UpdateExampleRequest{Name: "New Name", Description: "Updated"})
	updateReq := httptest.NewRequest(http.MethodPut, "/api/examples/"+created.Data.ID, bytes.NewReader(updateBody))
	updateReq.Header.Set("Content-Type", "application/json")
	resp, err := app.Test(updateReq)
	require.NoError(t, err)
	defer resp.Body.Close()

	assert.Equal(t, http.StatusOK, resp.StatusCode)

	var body model.WebResponse[model.ExampleResponse]
	require.NoError(t, json.NewDecoder(resp.Body).Decode(&body))
	assert.Equal(t, "New Name", body.Data.Name)
	assert.Equal(t, "Updated", body.Data.Description)
}

func TestDeleteExample(t *testing.T) {
	if db == nil {
		t.Skip("skipping integration test: database not configured in .env")
	}
	ClearExamples()

	createBody, _ := json.Marshal(model.CreateExampleRequest{Name: "To Delete"})
	createReq := httptest.NewRequest(http.MethodPost, "/api/examples", bytes.NewReader(createBody))
	createReq.Header.Set("Content-Type", "application/json")
	createResp, err := app.Test(createReq)
	require.NoError(t, err)
	defer createResp.Body.Close()

	var created model.WebResponse[model.ExampleResponse]
	require.NoError(t, json.NewDecoder(createResp.Body).Decode(&created))

	delReq := httptest.NewRequest(http.MethodDelete, "/api/examples/"+created.Data.ID, nil)
	resp, err := app.Test(delReq)
	require.NoError(t, err)
	defer resp.Body.Close()

	assert.Equal(t, http.StatusOK, resp.StatusCode)
}

func TestListExamples(t *testing.T) {
	if db == nil {
		t.Skip("skipping integration test: database not configured in .env")
	}
	ClearExamples()

	for _, name := range []string{"Alpha", "Beta"} {
		body, _ := json.Marshal(model.CreateExampleRequest{Name: name})
		req := httptest.NewRequest(http.MethodPost, "/api/examples", bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		resp, err := app.Test(req)
		require.NoError(t, err)
		resp.Body.Close()
	}

	req := httptest.NewRequest(http.MethodGet, "/api/examples?page=1&size=10", nil)
	resp, err := app.Test(req)
	require.NoError(t, err)
	defer resp.Body.Close()

	assert.Equal(t, http.StatusOK, resp.StatusCode)

	var body model.WebResponse[[]model.ExampleResponse]
	require.NoError(t, json.NewDecoder(resp.Body).Decode(&body))
	assert.Len(t, body.Data, 2)
	require.NotNil(t, body.Paging)
	assert.Equal(t, int64(2), body.Paging.TotalItem)
}
