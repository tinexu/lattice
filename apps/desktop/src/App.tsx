import { useState, useEffect } from "react";

interface Device {
  id: string;
  type: string;
}

function App() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [screenshot, setScreenshot] = useState<string | null>(null);

  useEffect(() => {
    // Listen for messages from Electron
    (window as any).electron.onLatticeMessage((msg: any) => {
      if (msg.type === "DEVICE_LIST") {
        setDevices(msg.devices);
      }
      if (msg.type === "SCREENSHOT_DATA") {
        setScreenshot(msg.data);
      }
    });
  }, []);

  const requestScreenshot = (deviceId: string) => {
    (window as any).electron.requestScreenshot(deviceId);
  };

  return (
    <div style={{ padding: "20px" }}>
      <h1>Lattice Desktop</h1>
      <h2>Connected Devices:</h2>
      {devices.map((d) => (
        <div key={d.id}>
          {d.type}: {d.id.slice(0, 8)}
          {d.type === "mobile" && (
            <button onClick={() => requestScreenshot(d.id)}>
              Get Screenshot
            </button>
          )}
        </div>
      ))}
      {screenshot && <img src={screenshot} alt="screenshot" style={{ maxWidth: "500px" }} />}
    </div>
  );
}

export default App;