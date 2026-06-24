import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 4174);

createApp().listen(port, "0.0.0.0", () => {
  console.log(`Invoice Sprint listening on ${port}`);
});
