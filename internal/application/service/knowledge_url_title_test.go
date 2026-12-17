package service

import (
	"context"
	"os"
	"testing"

	"github.com/Tencent/WeKnora/internal/infrastructure/docparser"
	"github.com/Tencent/WeKnora/internal/types"
	"github.com/Tencent/WeKnora/internal/types/interfaces"
)

type titlePreviewReader struct {
	interfaces.DocumentReader
	calls int
}

func (r *titlePreviewReader) Read(_ context.Context, req *types.ReadRequest) (*types.ReadResult, error) {
	r.calls++
	return &types.ReadResult{Metadata: map[string]string{"title": "  招生信息  "}}, nil
}

func TestPreviewURLTitle(t *testing.T) {
	reader := &titlePreviewReader{}
	s := &knowledgeService{documentReader: reader}
	kb := &types.KnowledgeBase{}
	if _, err := s.PreviewURLTitle(t.Context(), kb, "file:///invalid"); err == nil || reader.calls != 0 {
		t.Fatal("invalid scheme reached the reader")
	}
	title, err := s.PreviewURLTitle(t.Context(), kb, "https://example.org/page")
	if err != nil || title != "招生信息" || reader.calls != 1 {
		t.Fatalf("title=%q calls=%d err=%v", title, reader.calls, err)
	}
}

// Opt-in check against a running DocReader. The preview must work without a repository.
func TestPreviewURLTitleLive(t *testing.T) {
	addr, url := os.Getenv("TEST_TITLE_READER"), os.Getenv("TEST_TITLE_URL")
	if addr == "" || url == "" {
		t.Skip("set TEST_TITLE_READER and TEST_TITLE_URL for live preview")
	}
	reader, err := docparser.NewGRPCDocumentReader(addr)
	if err != nil {
		t.Fatal(err)
	}
	defer reader.Close()
	s := &knowledgeService{documentReader: reader}
	title, err := s.PreviewURLTitle(t.Context(), &types.KnowledgeBase{}, url)
	if err != nil || title == "" {
		t.Fatalf("title=%q err=%v", title, err)
	}
	t.Logf("preview: %q", title)
}
