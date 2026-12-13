import { WebSocketServer } from "ws";
import net from "node:net";

const WS_PORT = Number(process.env.WS_PORT || 3001);
const TCP_HOST = process.env.TCP_HOST || "127.0.0.1";
const TCP_PORT = Number(process.env.TCP_PORT || 8888);

const wss = new WebSocketServer({ host: "0.0.0.0", port: WS_PORT });
wss.on("listening", () => {
  console.log(`WebSocket bridge listening on ws://0.0.0.0:${WS_PORT}`);
  console.log(`Forwarding each browser connection to TCP ${TCP_HOST}:${TCP_PORT}`);
});

wss.on("connection", (webSocket, request) => {
  const remote = request.socket.remoteAddress;
  const tcp = net.createConnection({ host: TCP_HOST, port: TCP_PORT });
  let buffer = "";
  tcp.setNoDelay(true);

  tcp.on("connect", () => console.log(`[BRIDGE CONNECTED] ${remote}`));
  tcp.on("data", (chunk) => {
    buffer += chunk.toString("utf8");
    let newline;
    while ((newline = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line && webSocket.readyState === webSocket.OPEN) webSocket.send(line);
    }
  });
  tcp.on("error", (error) => {
    console.error(`[TCP ERROR] ${error.message}`);
    if (webSocket.readyState === webSocket.OPEN) {
      webSocket.send(JSON.stringify({ ok: false, message: "Coffee shop server is unavailable. Please try again shortly." }));
      webSocket.close();
    }
  });
  tcp.on("close", () => {
    if (webSocket.readyState === webSocket.OPEN) webSocket.close();
  });

  webSocket.on("message", (message) => {
    if (tcp.writable) tcp.write(message.toString() + "\n");
  });
  webSocket.on("close", () => tcp.destroy());
  webSocket.on("error", () => tcp.destroy());
});
