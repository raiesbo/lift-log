package usecases

import (
	"context"
	"encoding/json"
	"strings"
	"unicode/utf8"

	"github.com/raiesbo/lift-log/internal/domain"
)

// The envelope the client's lib/backup.ts writes. Matched so obvious mistakes (uploading the
// wrong file, an empty body) fail at the door rather than being stored as a valid snapshot.
const backupFormat = "lift-log-backup"

// MaxRetained snapshots per user. History exists because this is a last-write-wins model:
// without it, one upload from a stale device would be an unrecoverable loss.
const MaxRetained = 5

// A sanity range, not a compatibility gate. The server never parses the payload, so a client
// shipping a new format version must not require a server deploy; refusing a snapshot as
// *too new* is the downloading client's job (parseBackup already does it).
const maxFormatVersion = 99

// The label is provenance for a list, and it arrives in a header the client controls.
const maxDeviceLabelRunes = 60

type BackupRepository interface {
	Create(ctx context.Context, backup *domain.Backup) (*domain.Backup, error)
	FindLatest(ctx context.Context, userId string) (*domain.Backup, error)
	FindById(ctx context.Context, userId, backupId string) (*domain.Backup, error)
	List(ctx context.Context, userId string) ([]domain.Backup, error)
	DeleteAll(ctx context.Context, userId string) error
}

type BackupsService struct {
	backupRepo BackupRepository
}

func NewBackupsService(repo BackupRepository) *BackupsService {
	return &BackupsService{backupRepo: repo}
}

// Store validates only the envelope. Workouts, sets and routines are deliberately not checked:
// that validation lives in the client's parseBackup, and duplicating it here would couple the
// server to every future client schema change and give the two places to disagree.
func (bs *BackupsService) Store(ctx context.Context, userId string, payload []byte, deviceLabel *string) (*domain.Backup, error) {
	var envelope struct {
		Format  *string  `json:"format"`
		Version *float64 `json:"version"`
	}

	if err := json.Unmarshal(payload, &envelope); err != nil {
		return nil, invalid("that isn't valid JSON")
	}
	if envelope.Format == nil || *envelope.Format != backupFormat {
		return nil, invalid("that doesn't look like a Lift Log backup")
	}
	if envelope.Version == nil || *envelope.Version < 1 || *envelope.Version > maxFormatVersion ||
		*envelope.Version != float64(int(*envelope.Version)) {
		return nil, invalid("that backup has no usable format version")
	}

	return bs.backupRepo.Create(ctx, &domain.Backup{
		UserId:        userId,
		FormatVersion: int(*envelope.Version),
		SizeBytes:     len(payload),
		DeviceLabel:   capDeviceLabel(deviceLabel),
		Payload:       json.RawMessage(payload),
	})
}

func (bs *BackupsService) Latest(ctx context.Context, userId string) (*domain.Backup, error) {
	return bs.backupRepo.FindLatest(ctx, userId)
}

func (bs *BackupsService) Get(ctx context.Context, userId, backupId string) (*domain.Backup, error) {
	if backupId == "" {
		return nil, invalid("backup id is required")
	}
	return bs.backupRepo.FindById(ctx, userId, backupId)
}

func (bs *BackupsService) List(ctx context.Context, userId string) ([]domain.Backup, error) {
	return bs.backupRepo.List(ctx, userId)
}

func (bs *BackupsService) DeleteAll(ctx context.Context, userId string) error {
	return bs.backupRepo.DeleteAll(ctx, userId)
}

func capDeviceLabel(label *string) *string {
	if label == nil {
		return nil
	}

	trimmed := strings.TrimSpace(*label)
	if trimmed == "" || !utf8.ValidString(trimmed) {
		return nil
	}
	if runes := []rune(trimmed); len(runes) > maxDeviceLabelRunes {
		trimmed = string(runes[:maxDeviceLabelRunes])
	}
	return &trimmed
}
