import React, { useState, useEffect } from "react";
import { useWebSocket } from "./websocketProvider";
import PrinterCard from "./Printers";
import XeroxBW from "../Images/Xerox(B&W).webp";
import XeroxCol from "../Images/Xerox(color).png";
import { BASE_URL, BASE_URL2 } from "../../IPConfig";
import axios from "axios";
import { getAuthHeader } from '../Services/JWTAuth';

const PrintersList = ({ shopId }) => {
  const [printers, setPrinters] = useState([]);
  const { stompClient, isConnected } = useWebSocket();
  const [jobdata, setJobdata] = useState([]);
  const [printerDataStatus, setPrinterDataStatus] = useState({});
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("loading");




useEffect(() => {
    if (stompClient && isConnected) {
      // Subscribe dynamically to the systemQueue topic for the given shopId
      const subscription = stompClient.subscribe(
        `/topic/systemQueue/${shopId}`,
        (message) => {
          try {
            const receivedJobs = JSON.parse(message.body); // message.body is a JSON string
            setJobdata(receivedJobs);
            console.log("Received print jobs:", receivedJobs);
          } catch (error) {
            console.error("Failed to parse print job data", error);
          }
        }
      );

      console.log(`Subscribed to /topic/systemQueue/${shopId}`);

      return () => {
        // Clean up subscription on unmount
        subscription.unsubscribe();
        console.log(`Unsubscribed from /topic/systemQueue/${shopId}`);
      };
    }
  }, [stompClient, isConnected, shopId]);

  const fetchStatus = async () => {
    try {
      const res = await fetch(`${BASE_URL2}/api/status`);
      const text = await res.text();
      setStatus(text.trim());
    } catch (err) {
      console.error("Error fetching status:", err);
    }
  };

  const toggleStatus = async () => {
    const endpoint = status === "active" ? "pause" : "resume";
    try {
      await fetch(`${BASE_URL2}/api/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
      });
      setStatus(endpoint === "pause" ? "paused" : "active");
    } catch (err) {
      console.error(`Failed to ${endpoint}:`, err);
    }
  };

  // ✅ Fetch printers from API instead of hardcoding
  const fetchPrinters = async () => {
    try {
      const response = await axios.get(`${BASE_URL}/printers/shop/${shopId}`, {
        headers: getAuthHeader(),
      });

  console.log("Fetched printers:", response.data);

      setPrinters(response.data || []);
    } catch (err) {
      console.error("Error fetching printers:", err);
    }
  };

  useEffect(() => {
    fetchStatus();
    if (shopId) fetchPrinters();
  }, [shopId]);

const handlePrinterDataUpdate = (printerId, ipParts, snmpV) => {
  const ipAddress = ipParts.join(".");
  const data = { printerId, ipAddress, snmpV }; // match backend payload

  const storageKey = `printer_${printerId}`;
  const previousData = JSON.parse(localStorage.getItem(storageKey));

  const isChanged =
    !previousData ||
    previousData.ipAddress !== ipAddress ||
    previousData.snmpV !== snmpV;

  if (isChanged) {
    axios
      .post(`${BASE_URL}/printers/update`, data, { headers: getAuthHeader() })
      .then(() => {
        localStorage.setItem(storageKey, JSON.stringify(data));
        console.log("✅ Printer updated:", data);
      })
      .catch((err) => console.error("❌ Error updating printer:", err));
  }
};

  // SNMP and queue subscriptions remain the same...

  return (
    <div className="w-[70%] bg-blue-100 p-6 rounded-2xl shadow-lg">
      <div className="header absolute top-0 right-[0%] w-[68.3%] h-16 bg-[#ffffff] rounded-t-2xl flex justify-between items-center px-8">
        <h1 className="text-lg font-bold">Connected Printers</h1>
        {/* <div className="flex items-center space-x-4">
          <span
            className={`text-sm font-semibold ${
              status === "active" ? "text-green-600" : "text-red-600"
            }`}
          >
            {status === "active" ? "Printing Active" : "Printing Paused"}
          </span>
          <button
            onClick={toggleStatus}
            className={`px-4 py-2 rounded-xl text-white font-semibold ${
              status === "active"
                ? "bg-red-500 hover:bg-red-600"
                : "bg-green-500 hover:bg-green-600"
            }`}
          >
            {status === "active" ? "Pause" : "Resume"}
          </button>
        </div> */}
      </div>
{console.log("Printers in PrinetrList:", printers)}
      {printers.map((printer, index) => (
        <PrinterCard
          key={index}
          printer={printer}
          printerDataStatus={printerDataStatus}
          jobdata={jobdata}
          loading={loading}
          shopId={shopId}
          onSubmitPrinterData={handlePrinterDataUpdate}
        />
      ))}
    </div>
  );
};

export default PrintersList;
