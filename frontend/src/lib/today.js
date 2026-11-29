// Today's date in Sri Lanka time (YYYY-MM-DD), so "today" is the same for everyone (BR-11).
export function todayColombo() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
}