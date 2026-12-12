import messages from "@/data/daily-messages.json";
export function dailyMessage(date = new Date()): string {
  const key = `${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return (messages as Record<string, string>)[key === "02-29" ? "02-28" : key] ?? messages["01-01"];
}
