package persistence

import (
	"context"
	"database/sql"
	"errors"

	"github.com/raiesbo/lift-log/internal/domain"
	"github.com/raiesbo/lift-log/internal/usecases"
)

type BackupsRepo struct {
	db *sql.DB
}

func NewBackupsRepo(db *sql.DB) *BackupsRepo {
	return &BackupsRepo{db: db}
}

// Create inserts a snapshot and prunes the user's history to usecases.MaxRetained in the same
// transaction, so a crash between the two can't leave history growing without bound.
func (br BackupsRepo) Create(ctx context.Context, backup *domain.Backup) (*domain.Backup, error) {
	tx, err := br.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback() }()

	insert := `
INSERT INTO backups (user_id, format_version, payload, size_bytes, device_label)
VALUES ($1, $2, $3, $4, $5)
RETURNING id, format_version, size_bytes, device_label, created_at
`

	var created domain.Backup
	err = tx.QueryRowContext(ctx, insert,
		backup.UserId, backup.FormatVersion, []byte(backup.Payload), backup.SizeBytes, backup.DeviceLabel,
	).Scan(&created.Id, &created.FormatVersion, &created.SizeBytes, &created.DeviceLabel, &created.CreatedAt)
	if err != nil {
		if isInvalidUUID(err) {
			return nil, usecases.ErrNotFound
		}
		return nil, err
	}

	prune := `
DELETE FROM backups
WHERE user_id = $1
  AND id NOT IN (
      SELECT id FROM backups
      WHERE user_id = $1
      ORDER BY created_at DESC, id DESC
      LIMIT $2
  )
`
	if _, err := tx.ExecContext(ctx, prune, backup.UserId, usecases.MaxRetained); err != nil {
		return nil, err
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}

	created.UserId = backup.UserId
	return &created, nil
}

func (br BackupsRepo) FindLatest(ctx context.Context, userId string) (*domain.Backup, error) {
	query := `
SELECT id, format_version, size_bytes, device_label, created_at, payload
FROM backups
WHERE user_id = $1
ORDER BY created_at DESC, id DESC
LIMIT 1
`
	return br.queryOne(ctx, query, userId)
}

func (br BackupsRepo) FindById(ctx context.Context, userId, backupId string) (*domain.Backup, error) {
	query := `
SELECT id, format_version, size_bytes, device_label, created_at, payload
FROM backups
WHERE user_id = $1 AND id = $2
`
	return br.queryOne(ctx, query, userId, backupId)
}

func (br BackupsRepo) List(ctx context.Context, userId string) ([]domain.Backup, error) {
	query := `
SELECT id, format_version, size_bytes, device_label, created_at
FROM backups
WHERE user_id = $1
ORDER BY created_at DESC, id DESC
`

	rows, err := br.db.QueryContext(ctx, query, userId)
	if err != nil {
		if isInvalidUUID(err) {
			return nil, usecases.ErrNotFound
		}
		return nil, err
	}
	defer func() { _ = rows.Close() }()

	backups := []domain.Backup{}
	for rows.Next() {
		var backup domain.Backup
		if err := rows.Scan(
			&backup.Id, &backup.FormatVersion, &backup.SizeBytes, &backup.DeviceLabel, &backup.CreatedAt,
		); err != nil {
			return nil, err
		}
		backup.UserId = userId
		backups = append(backups, backup)
	}

	return backups, rows.Err()
}

func (br BackupsRepo) DeleteAll(ctx context.Context, userId string) error {
	_, err := br.db.ExecContext(ctx, `DELETE FROM backups WHERE user_id = $1`, userId)
	if err != nil && isInvalidUUID(err) {
		return usecases.ErrNotFound
	}
	return err
}

func (br BackupsRepo) queryOne(ctx context.Context, query string, args ...any) (*domain.Backup, error) {
	var backup domain.Backup
	var payload []byte

	err := br.db.QueryRowContext(ctx, query, args...).Scan(
		&backup.Id, &backup.FormatVersion, &backup.SizeBytes, &backup.DeviceLabel, &backup.CreatedAt, &payload,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) || isInvalidUUID(err) {
			return nil, usecases.ErrNotFound
		}
		return nil, err
	}

	backup.Payload = payload
	return &backup, nil
}
