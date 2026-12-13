const BRIDGE_PORT = 3001;

export function getBridgeUrl() {
  const host = window.location.hostname || "localhost";
  return `ws://${host}:${BRIDGE_PORT}`;
}

export function sendOrderToServer(order) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(getBridgeUrl());
    const timeout = setTimeout(() => {
      socket.close();
      reject(new Error("The server did not respond in time"));
    }, 7000);

    socket.onopen = () => {
      socket.send(JSON.stringify({ type: "place_order", ...order }));
    };
    socket.onmessage = (event) => {
      clearTimeout(timeout);
      try {
        const response = JSON.parse(event.data);
        socket.close();
        if (response.ok) resolve(response);
        else reject(new Error(response.message || "Order rejected"));
      } catch {
        socket.close();
        reject(new Error("Invalid response from server"));
      }
    };
    socket.onerror = () => {
      clearTimeout(timeout);
      reject(new Error("Cannot connect to the ordering bridge"));
    };
  });
}
