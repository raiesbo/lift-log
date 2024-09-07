import db from "./dbClient";
import { exercices } from "./schema";

const defaultExercices = [
  { name: "curlBiceps", description: "" },
  { name: "second exercice", description: "" },
  { name: "second exercice", description: "" },
  { name: "second exercice", description: "" },
  { name: "second exercice", description: "" },
  { name: "second exercice", description: "" },
  { name: "second exercice", description: "" },
  { name: "second exercice", description: "" },
];

async function seed() {
  console.log("Seeding DB");
  for (let { name, description } of defaultExercices) {
    await db.insert(exercices).values({ name, description });
  }

  console.log("Seeding completed");
}

seed()
  .then()
  .catch((e) => {
    console.error(e);
    process.exit(0);
  });
