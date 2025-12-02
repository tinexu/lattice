import { app, BrowserWindow, ipcMain } from "electron";
import { WebSocket } from "ws";
import path from "path";
import { v4 as uuid } from "uuid";
import type { LatticeMessage } from "@lattice/proto";

let mainWindow: BrowserWindow;
let ws: WebSocket;
const deviceId = uuid();

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }
}

// Connect to signaling server
function connectToServer() {
  ws = new WebSocket("ws://localhost:3001/ws");

  ws.on("open", () => {
    console.log("Connected to signaling server");
    const msg: LatticeMessage = {
      type: "REGISTER",
      deviceId,
      deviceType: "desktop",
    };
    ws.send(JSON.stringify(msg));
  });

  ws.on("message", (data) => {
    const msg: LatticeMessage = JSON.parse(data.toString());
    console.log("Received:", msg);

    // Forward to renderer
    mainWindow?.webContents.send("lattice-message", msg);
  });
}

// IPC: Request screenshot from mobile
ipcMain.handle("request-screenshot", async (_, mobileDeviceId: string) => {
  const msg: LatticeMessage = {
    type: "GET_SCREENSHOT",
    requestId: uuid(),
    fromDevice: mobileDeviceId,
  };
  ws.send(JSON.stringify(msg));
  return msg.requestId;
});

app.whenReady().then(() => {
  createWindow();
  connectToServer();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});