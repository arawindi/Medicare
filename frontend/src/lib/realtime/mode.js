<<<<<<< Updated upstream
// "mock": the page simulates live updates itself, so it works without the backend (default).
// "stomp": the page connects to the Spring Boot WebSocket server (see API_CONTRACT_REALTIME.md).
// Set NEXT_PUBLIC_REALTIME=stomp and NEXT_PUBLIC_WS_URL in .env.local when the backend is ready.
export const REALTIME_MODE = process.env.NEXT_PUBLIC_REALTIME === "stomp" ? "stomp" : "mock";
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8080/ws";
=======
// Real deployments must use the authenticated Spring STOMP endpoint.
// Mock realtime is restricted to development unless explicitly selected.
const configuredMode = process.env.NEXT_PUBLIC_REALTIME;
export const REALTIME_MODE = configuredMode === "mock"
  ? "mock"
  : (configuredMode === "stomp" || process.env.NODE_ENV === "production" ? "stomp" : "mock");
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? (process.env.NODE_ENV === "production" ? "" : "ws://localhost:8080/ws");
>>>>>>> Stashed changes
