CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE users (
    id                           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                         VARCHAR(100) NOT NULL,
    email                        VARCHAR(255) NOT NULL,
    password_hash                VARCHAR(255) NOT NULL,
    bio                          VARCHAR(160) NULL,
    theme_preference             VARCHAR(10)  NOT NULL DEFAULT 'light' CHECK (theme_preference IN ('light', 'dark')),
    timezone                     VARCHAR(64)  NOT NULL DEFAULT 'Asia/Jakarta',
    in_app_notifications_enabled BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at                   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at                   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    deleted_at                   TIMESTAMPTZ  NULL
);

CREATE UNIQUE INDEX uq_users_email_active ON users (LOWER(email)) WHERE deleted_at IS NULL;
