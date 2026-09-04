CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email         TEXT        NOT NULL,
    -- lower(trim(email)). The address is stored as typed for display; this is the uniqueness key.
    email_norm    TEXT        NOT NULL UNIQUE,
    password_hash TEXT        NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE backups (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    -- The client's backup format version, kept out of the payload so a snapshot can be
    -- rejected as too new without parsing megabytes of JSONB.
    format_version INT         NOT NULL,
    payload        JSONB       NOT NULL,
    size_bytes     INT         NOT NULL,
    device_label   TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX backups_user_created_idx ON backups (user_id, created_at DESC);
