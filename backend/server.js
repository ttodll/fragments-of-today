const path = require("path");

require("dotenv").config({ path: path.join(__dirname, ".env") });

console.log("OPENAI:", process.env.OPENAI_API_KEY?.slice(0, 10));

const app = require("./src/app");
const { runMigrations } = require("./src/db/migrate");

const PORT = 4000;

async function startServer() {
  try {
    await runMigrations();

    app.listen(PORT, () => {
      console.log("server running on port", PORT);
    });
  } catch (error) {
    console.error("failed to start server:", error);
    process.exit(1);
  }
}

startServer();
