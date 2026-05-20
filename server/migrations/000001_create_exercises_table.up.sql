CREATE TABLE IF NOT EXISTS exercises (
    id SERIAL PRIMARY KEY,
    created_at timestamp NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS exercise_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    picture VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS sets (
    id SERIAL PRIMARY KEY,
    exercise_id INT REFERENCES exercises(id)
);

CREATE TABLE IF NOT EXISTS workouts (
    id SERIAL PRIMARY KEY,
    created_at timestamp NOT NULL DEFAULT NOW()
)
