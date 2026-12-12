// Real deployments must use the authenticated Spring STOMP endpoint.
// Mock realtime is restricted to development unless explicitly selected.
const configuredMode = process.env.NEXT_PUBLIC_REALTIME;
export const REALTIME_MODE = configuredMode === "mock"
  ? "mock"
  : (configuredMode === "stomp" || process.env.NODE_ENV === "production" ? "stomp" : "mock");
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? (process.env.NODE_ENV === "production" ? "" : "ws://localhost:8080/ws");
