import Fastify from "fastify";
import websocket from "@fastify/websocket";
import type { LatticeMessage, Device } from "@lattice/proto";

const fastify = Fastify({ logger: true });
fastify.register(websocket);

// In-memory device registry (for MVP)
const devices = new Map<string, { socket: any; info: Device }>();

fastify.register(async (app) => {
  app.get("/ws", { websocket: true }, (socket, req) => {
    let deviceId: string | null = null;

    socket.on("message", (raw: LatticeMessage) => {
      const msg: LatticeMessage = JSON.parse(raw.toString());

      if (msg.type === "REGISTER") {
        if (!msg.deviceId) {
            console.error("REGISTER message missing deviceId");
            return;
        }

        const id = msg.deviceId;
        deviceId = id;
        devices.set(id, {
          socket,
          info: {
            id: deviceId,
            type: msg.deviceType,
            connected: true,
            lastSeen: Date.now(),
          },
        });
        console.log(`Device registered: ${deviceId} (${msg.deviceType})`);
        
        // Send list of other devices
        const others = Array.from(devices.values())
          .map((d) => d.info)
          .filter((d) => d.id !== deviceId);
        socket.send(JSON.stringify({ type: "DEVICE_LIST", devices: others }));
        return;
      }

      // Route messages to target device
      if (msg.type === "GET_SCREENSHOT") {
        const target = devices.get(msg.fromDevice);
        if (target) {
          target.socket.send(JSON.stringify(msg));
        }
      }

      if (msg.type === "SCREENSHOT_DATA" || msg.type === "ERROR") {
        // Forward response back to requesting device
        devices.forEach((dev) => {
          if (dev.info.id !== deviceId) {
            dev.socket.send(JSON.stringify(msg));
          }
        });
      }
    });

    socket.on("close", () => {
      if (deviceId) {
        devices.delete(deviceId);
        console.log(`Device disconnected: ${deviceId}`);
      }
    });
  });
});

fastify.listen({ port: 3001, host: "0.0.0.0" }, (err) => {
  if (err) throw err;
  console.log("Signaling server running on ws://localhost:3001/ws");
});