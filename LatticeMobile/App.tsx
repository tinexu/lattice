import { useState, useEffect } from 'react';
import { Button, Image, View, Text, StyleSheet } from 'react-native';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';

const WS_URL = 'ws://YOUR_LOCAL_IP:3001/ws'; // Replace with your computer's IP

export default function App() {
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [deviceId] = useState('mobile-' + Math.random().toString(36).slice(2, 9));

  useEffect(() => {
    // Request permissions
    (async () => {
      await MediaLibrary.requestPermissionsAsync();
    })();

    // Connect to signaling server
    const socket = new WebSocket(WS_URL);
    
    socket.onopen = () => {
      console.log('Connected!');
      setConnected(true);
      socket.send(JSON.stringify({
        type: 'REGISTER',
        deviceId: deviceId,
        deviceType: 'mobile',
      }));
    };

    socket.onmessage = async (e) => {
      const msg = JSON.parse(e.data);
      console.log('Received:', msg.type);
      
      if (msg.type === 'GET_SCREENSHOT') {
        try {
          // Get latest photo
          const { assets } = await MediaLibrary.getAssetsAsync({
            first: 1,
            mediaType: 'photo',
            sortBy: ['creationTime'],
          });
          
          if (assets.length > 0) {
            const asset = assets[0];
            // Read as base64
            const base64 = await FileSystem.readAsStringAsync(asset.uri, {
              encoding: "utf8",
            });
            
            socket.send(JSON.stringify({
              type: 'SCREENSHOT_DATA',
              requestId: msg.requestId,
              data: `data:image/jpeg;base64,${base64}`,
              mimeType: 'image/jpeg',
            }));
            console.log('✅ Sent screenshot!');
          }
        } catch (err) {
          console.error('Error getting photo:', err);
          socket.send(JSON.stringify({
            type: 'ERROR',
            requestId: msg.requestId,
            error: String(err),
          }));
        }
      }
    };

    socket.onerror = (e: any) => {
      console.error('WebSocket error:', e.message);
    };

    socket.onclose = () => {
      console.log('Disconnected');
      setConnected(false);
    };

    setWs(socket);

    return () => socket?.close();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Lattice Mobile</Text>
      <Text style={styles.status}>
        {connected ? '✅ Connected' : '❌ Disconnected'}
      </Text>
      <Text style={styles.id}>Device: {deviceId.slice(0, 8)}</Text>
      <Text style={styles.info}>
        Waiting for screenshot requests from desktop...
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
  },
  status: {
    fontSize: 18,
    color: '#4ade80',
    marginBottom: 10,
  },
  id: {
    fontSize: 14,
    color: '#888',
    marginBottom: 20,
  },
  info: {
    fontSize: 16,
    color: '#ccc',
    textAlign: 'center',
  },
});