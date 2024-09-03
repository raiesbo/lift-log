import { sql } from "drizzle-orm";
import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const muscleGroups = sqliteTable("muscleGroups", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  name: text("name"),
  description: text("description"),
});

export const exercices = sqliteTable("exercices", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
  name: text("name").notNull(),
  description: text("description"),
  imageURL: text("image_url"),
});

export const exercicesOnMuscleGroups = sqliteTable("exercicesOnMuscleGroups", {
  muscleGroupId: integer("muscle_group_id")
    .notNull()
    .references(() => muscleGroups.id),
  exerciceId: integer("exercice_id")
    .notNull()
    .references(() => exercices.id),
});

export const trainings = sqliteTable("trainings", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(CURRENT_TIMESTAMP)`)
    .$onUpdate(() => sql`(CURRENT_TIMESTAMP)`),
});

export const trainingsOnExercices = sqliteTable("trainingsOnExercices", {
  trainingId: integer("training_id")
    .notNull()
    .references(() => trainings.id),
  exerciceId: integer("exercice_id")
    .notNull()
    .references(() => exercices.id),
});

export const sets = sqliteTable("sets", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(CURRENT_TIMESTAMP)`)
    .$onUpdate(() => sql`(CURRENT_TIMESTAMP)`),
  reps: integer("reps"),
  exerciceId: integer("exercice_id").references(() => exercices.id),
});
