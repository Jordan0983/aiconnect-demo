import { createApp } from "./app.js";
import { loadProfile } from "./profile.js";

const port = Number(process.env.PORT ?? 8787);
const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const app = createApp({ profile: loadProfile(), allowedOrigins });
app.listen(port, () => {
  console.log(`aiconnect-demo MCP server on :${port} (origins: ${allowedOrigins.join(", ") || "localhost only"})`);
});
