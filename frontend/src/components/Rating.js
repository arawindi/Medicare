// Read-only stars, for example "★★★★☆".
export default function Rating({ value }) {
  return (
    <span role="img" aria-label={`${value} out of 5`}>
      {"★".repeat(value)}{"☆".repeat(5 - value)}
    </span>
  );
}
