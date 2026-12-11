// Next invokes this once when the production Node server starts, before requests.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.ONION_DESKTOP_DATA_DIR) {
    const { initializeDesktopDatabase } = await import("@/db/desktop-schema");
    await initializeDesktopDatabase();
  }
}
