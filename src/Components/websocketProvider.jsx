import React, { createContext, useContext, useEffect, useState } from "react";
import SockJS from "sockjs-client";
import { Client } from "@stomp/stompjs";
import { BASE_URL } from "../../IPConfig";

// Create a context for WebSocket connection
const WebSocketContext = createContext(null);

export const WebSocketProvider = ({ children }) => {
  const [stompClient, setStompClient] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    let client;

    const connect = () => {
      console.log("🔌 Activating STOMP client...");

      const socket = new SockJS(`${BASE_URL}/ws`);

      client = new Client({
        webSocketFactory: () => socket,
        debug: (str) => console.log("STOMP Debug:", str),

        // ✅ Automatic reconnect
        reconnectDelay: 5000, // retry every 5s if disconnected

        // ✅ Heartbeats (keep-alive)
        heartbeatIncoming: 10000, // expect ping every 10s
        heartbeatOutgoing: 10000, // send ping every 10s

        onConnect: (frame) => {
          console.log("✅ Connected to WebSocket:", frame);
          setStompClient(client);
          setIsConnected(true);
        },

        onDisconnect: () => {
          console.log("❌ Disconnected from WebSocket");
          setIsConnected(false);
        },

        onWebSocketClose: (event) => {
          console.warn("⚠️ WebSocket closed:", event.reason || event);
          setIsConnected(false);
        },

        onWebSocketError: (event) => {
          console.error("🚨 WebSocket error:", event.message || event);
          setIsConnected(false);
        },

        onStompError: (frame) => {
          console.error("🔥 STOMP protocol error:", frame.headers["message"]);
        },
      });

      client.activate();
    };

    connect();

    // ✅ Handle browser tab visibility
    const handleVisibilityChange = () => {
      if (document.hidden) {
        console.log("⏸️ Tab hidden → deactivating WebSocket");
        client?.deactivate();
        setIsConnected(false);
      } else if (!client?.active) {
        console.log("▶️ Tab active → reconnecting WebSocket");
        connect();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      console.log("🛑 Cleaning up WebSocket...");
      client?.deactivate();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      setStompClient(null);
      setIsConnected(false);
    };
  }, []);

  return (
    <WebSocketContext.Provider value={{ stompClient, isConnected }}>
      {children}
    </WebSocketContext.Provider>
  );
};

// Custom Hook to access WebSocket context
export const useWebSocket = () => useContext(WebSocketContext);
