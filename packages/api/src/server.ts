import { MemoryRepository } from "@slotbook/core";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";

const config = loadConfig();
const app = createApp({ repo: new MemoryRepository(), tokenSecret: config.tokenSecret });

app.listen(config.port, "127.0.0.1", () => {
  console.log(`slotbook listening on http://127.0.0.1:${config.port}`);
});
