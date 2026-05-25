import bcrypt from "bcryptjs";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

async function main() {
  const passwordArg = process.argv[2];
  let password = passwordArg;
  if (!password) {
    const rl = createInterface({ input, output });
    password = await rl.question("Admin password to hash: ");
    rl.close();
  }
  if (!password || password.length < 12) {
    throw new Error("Admin password must be at least 12 characters.");
  }
  console.log(await bcrypt.hash(password, 12));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
