// One shared STOMP connection for the whole page. Used only when REALTIME_MODE is "stomp".
// - Gets a one-time ticket (the login token is in an HTTP-only cookie, so the browser cannot send it itself).
// - Reconnects automatically: waits 1 s, 2 s, 4 s ... up to 30 s, and asks a fresh ticket every time.
// - Subscribes again to every topic after a reconnect and tells the pages so they can reload the latest numbers.
import { WS_URL } from "./mode";

const topics = new Map(); // topic -> { callbacks: Set, sub }
const statusListeners = new Set();
const reconnectListeners = new Set();

let client = null;
let starting = null;
let status = "connecting";
let delay = 1000;
let wasConnected = false;

function setStatus(next) {
  status = next;
  statusListeners.forEach((fn) => fn(next));
}

async function fetchTicket() {
  const res = await fetch("/api/proxy/ws-ticket", { method: "POST" });
  if (!res.ok) throw new Error("Could not get a WebSocket ticket");
  return (await res.json()).ticket;
}

function subscribeTopic(topic, entry) {
  if (!client?.connected || entry.sub) return;
  entry.sub = client.subscribe(topic, (frame) => {
    let data;
    try {
      data = JSON.parse(frame.body);
    } catch {
      return; // ignore a message that is not JSON
    }
    entry.callbacks.forEach((cb) => cb(data));
  });
}

function ensureClient() {
  if (starting) return starting;
  starting = (async () => {
    const { Client } = await import("@stomp/stompjs");
    client = new Client({
      reconnectDelay: delay,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      beforeConnect: async () => {
        setStatus(wasConnected ? "reconnecting" : "connecting");
        try {
          client.brokerURL = `${WS_URL}?ticket=${encodeURIComponent(await fetchTicket())}`;
        } catch {
          client.brokerURL = WS_URL; // the server will refuse it and the retry timer keeps going
        }
      },
      onConnect: () => {
        delay = 1000;
        client.reconnectDelay = delay;
        setStatus("live");
        topics.forEach((entry, topic) => {
          entry.sub = null;
          subscribeTopic(topic, entry);
        });
        if (wasConnected) reconnectListeners.forEach((fn) => fn());
        wasConnected = true;
      },
      onWebSocketClose: () => {
        setStatus("reconnecting");
        delay = Math.min(delay * 2, 30000);
        client.reconnectDelay = delay;
      },
      onStompError: () => setStatus("reconnecting"),
    });
    client.activate();
  })();
  return starting;
}

// Calls cb(data) for every message on the topic. Returns a function that stops listening.
export function subscribe(topic, cb) {
  let entry = topics.get(topic);
  if (!entry) {
    entry = { callbacks: new Set(), sub: null };
    topics.set(topic, entry);
  }
  entry.callbacks.add(cb);
  ensureClient().then(() => subscribeTopic(topic, entry));

  return () => {
    entry.callbacks.delete(cb);
    if (entry.callbacks.size === 0) {
      entry.sub?.unsubscribe();
      topics.delete(topic);
    }
  };
}

// Sends a JSON message to the server (for example a chat message). Fails when the connection is down.
export async function publish(destination, body) {
  await ensureClient();
  if (!client?.connected) throw new Error("Not connected");
  client.publish({ destination, body: JSON.stringify(body) });
}

export function onStatus(fn) {
  statusListeners.add(fn);
  fn(status);
  return () => statusListeners.delete(fn);
}

export function onReconnect(fn) {
  reconnectListeners.add(fn);
  return () => reconnectListeners.delete(fn);
}
