// Runs before every build. Broken content stops the deploy here, so the
// previous version of the site stays online.
import fs from "node:fs";
import { validate } from "../src/js/validate.js";
import { FILES } from "../src/admin/files.js";

const content = Object.fromEntries(
  Object.entries(FILES).map(([key, path]) => [key, JSON.parse(fs.readFileSync(path, "utf8"))]),
);
const errors = validate(content, (path) => fs.existsSync(`public${path}`));

if (errors.length) {
  console.error(`Помилки у вмісті сайту:\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
console.log("Вміст сайту перевірено.");
