// Runs during every Vercel deploy (see "vercel-build" in package.json).
// Refreshes the demo accounts and their data only when DEMO_PASSWORD is set in Vercel's settings,
// so a live demo never needs a terminal. Real users' data is never touched by the seed.
if (!process.env.DEMO_PASSWORD) {
  console.log("Demo data skipped: DEMO_PASSWORD is not set.");
} else {
  console.log("Refreshing demo data...");
  import("./seed");
}
