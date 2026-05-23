CREATE TABLE IF NOT EXISTS exercise_types (
    id         SERIAL PRIMARY KEY,
    name       VARCHAR(255) NOT NULL,
    picture    VARCHAR(255),
    -- 0=Chest, 1=Back, 2=Legs, 3=Shoulders, 4=Arms, 5=Core, 6=FullBody
    group_id   INT NOT NULL CHECK (group_id BETWEEN 0 AND 6)
);

CREATE TABLE IF NOT EXISTS workouts (
    id         SERIAL PRIMARY KEY,
    user_id    INT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS exercises (
    id               SERIAL PRIMARY KEY,
    workout_id       INT       REFERENCES workouts (id) ON DELETE CASCADE,
    exercise_type_id INT       NOT NULL REFERENCES exercise_types (id),
    created_at       TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sets (
    id          SERIAL PRIMARY KEY,
    exercise_id INT NOT NULL REFERENCES exercises (id) ON DELETE CASCADE,
    num         INT NOT NULL,
    weight      INT NOT NULL
);
