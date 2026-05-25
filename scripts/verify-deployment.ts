import "dotenv/config";

async function main() {
  const baseUrl = process.argv[2];
  if (!baseUrl) throw new Error("Usage: npm run verify:deployment -- https://your-app.vercel.app");

  const health = await fetch(`${baseUrl.replace(/\/$/, "")}/api/health`);
  const payload = await health.json();
  console.log(JSON.stringify(payload, null, 2));
  if (!health.ok) throw new Error(`Health check failed: ${health.status}`);
  if (!payload.ok) throw new Error(`Health check reported missing env: ${payload.missingEnv?.join(", ")}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
