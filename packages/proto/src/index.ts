// Core message types
export type LatticeMessage =
  | { type: "REGISTER"; deviceId: string; deviceType: "desktop" | "mobile" }
  | { type: "GET_SCREENSHOT"; requestId: string; fromDevice: string }
  | { type: "SCREENSHOT_DATA"; requestId: string; data: string; mimeType: string }
  | { type: "ERROR"; requestId: string; error: string };

export interface Device {
  id: string;
  type: "desktop" | "mobile";
  connected: boolean;
  lastSeen: number;
}

// export type LatticeMessage = any;
// export type Device = any;