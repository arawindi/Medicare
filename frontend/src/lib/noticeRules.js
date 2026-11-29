// Notice rules used on the client and again on the server.
export function validateNotice(values) {
  const errors = {};
  const title = String(values?.title ?? "").trim();
  const message = String(values?.message ?? "").trim();
  if (title.length < 3 || title.length > 120) errors.title = "Enter a title (3 to 120 characters).";
  if (message.length < 5 || message.length > 2000) errors.message = "Enter the notice text (5 to 2000 characters).";
  return { errors, clean: { title, message } };
}