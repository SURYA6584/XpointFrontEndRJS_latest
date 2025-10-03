import React, { useEffect, useState } from "react";
import { useWebSocket } from "./websocketProvider"; // Import the useWebSocket hook
import { useLocation } from "react-router-dom";
import { FaSpinner } from "react-icons/fa"; // Import spinner icon

const PrintStatus = () => {
  const { stompClient, isConnected } = useWebSocket(); // Access WebSocket client and connection status from context
  const [status, setStatus] = useState('');
  const [isLoading, setIsLoading] = useState(false); // Track loading status
  const [progress, setProgress] = useState(0); // Track loading progress
  const [loadingStarted, setLoadingStarted] = useState(false); // Track if loading has started
  const location = useLocation();

  useEffect(() => {
    if (stompClient && isConnected) {
      // Subscribe to the status topic only if stompClient is available and connected
      stompClient.subscribe("/topic/status", (message) => {
        const receivedStatus = message.body;
        setStatus(receivedStatus);
        setIsLoading(receivedStatus !== "Completed");
        if (receivedStatus === "Completed") {
          setProgress(100); // Set progress to 100% if completed
        }
      });
      console.log("Subscribed to status topic");

      return () => {
        // Unsubscribe or clean up on component unmount
        stompClient.unsubscribe("/topic/status");
      };
    }
  }, [stompClient, isConnected]); // Re-run if stompClient or connection status changes

  useEffect(() => {
    if (isLoading) {
      setLoadingStarted(true); // Start showing the spinner after loading starts
      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            return 100;
          }
          return prev + 5; // Increment progress gradually
        });
      }, 500); // Adjust interval for desired speed
      return () => clearInterval(interval);
    }
  }, [isLoading]);

  return (
    <div className="bg-[#0088CC] min-h-screen p-5 flex flex-col items-center justify-center">
      <h1 className="text-white text-2xl font-bold mb-5">Print Status</h1>

      {/* Show Spinner while buffering/loading */}
      {!loadingStarted ? (
        <div className="text-white">
          <FaSpinner className="animate-spin text-4xl" /> {/* Spinner Icon */}
        </div>
      ) : (
        <>
          {/* Loading Bar */}
          <div className="w-full bg-gray-300 rounded-full h-5 mb-2">
            <div
              className="bg-green-500 h-5 rounded-full"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          {/* Status Text */}
          <p className="text-white mt-2">{status || "Processing..."}</p>
        </>
      )}
    </div>
  );
};

export default PrintStatus;
