# Daily Grind — React Coffee Shop with Multi-Device TCP Chatbot

This project extends the existing Daily Grind React/Vite coffee shop website with a chatbot and a multi-device ordering path.

## Architecture

- **React + Vite:** existing website, menu, cart, and chatbot interface.
- **Node.js WebSocket bridge:** browser-compatible connection on port `3001`.
- **C# .NET 8 TCP server:** central order/chat processing server on port `8888`.
- Each browser connection gets its own TCP connection to the C# server. Chatbot carts are isolated per connection.

The browser cannot open a raw TCP socket directly. The WebSocket bridge translates browser WebSocket messages into newline-delimited JSON over TCP. The central order processing remains in the C# TCP server.

## Requirements

- Node.js 18+
- .NET 8 SDK
- All devices on the same Wi-Fi/LAN for local network testing

## Run on the host computer

Open three terminals from the project root.

### 1. Start the C# TCP server

```bash
cd TcpCoffeeServer
dotnet run
```

The server listens on TCP port `8888` on all network interfaces.

### 2. Start the WebSocket bridge

```bash
cd websocket-bridge
npm install
node server.js
```

The bridge listens on port `3001` and forwards each browser connection to `127.0.0.1:8888`.

### 3. Start the React website

In a third terminal, from the project root:

```bash
npm install
npm run dev -- --host 0.0.0.0
```

On the host computer, open the Vite URL shown in the terminal (usually `http://localhost:5173`).

## Open on other devices over Wi-Fi

1. Connect the host computer and all test devices to the same Wi-Fi network.
2. Find the host computer's local IPv4 address:
   - Windows: run `ipconfig` and find the IPv4 Address under the active Wi-Fi adapter.
3. On another device, open `http://HOST-LAN-IP:5173` (replace `HOST-LAN-IP` with the actual address).
4. The React app automatically connects to `ws://HOST-LAN-IP:3001`.
5. If Windows Firewall asks, allow Node.js and the development server on your **Private network**. Allow inbound TCP ports `3001` and `5173`; port `8888` is only needed if another machine connects directly to the C# server.

Do not expose these development ports to the public internet. This setup is for a trusted local Wi-Fi network.

## Chatbot examples

- `hello`
- `menu`
- `2 Cappuccino`
- `one Mocha`
- `cart`
- `remove cappuccino`
- `checkout`
- `clear cart`
- `help`

The chatbot uses the current menu sent by the React website. Each browser session has its own chatbot cart. The normal website cart checkout is also sent to the central C# server and receives a server-generated order ID.

## Notes and limitations

- The payment button remains a frontend demonstration; no real payment is collected.
- This starter keeps orders in server console output and does not use a database or persistent order history.
- Chatbot carts are session-scoped. Closing the browser chat connection ends that in-memory cart.
- The server currently uses a simple rule-based chatbot, not an AI/LLM service.
- For a production deployment, add authentication, validation, persistent storage, TLS/WSS, and proper payment integration.

## Build the React frontend

```bash
npm run build
```
