import React, { useEffect, useState } from "react";
import axios from "axios";
import { BASE_URL } from "../../IPConfig";
import { useWebSocket } from "./websocketProvider";
import { getAuthHeader } from "../Services/JWTAuth";

export default function OrderSection({ shopId }) {
  const [orders, setOrders] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
const [popupImage, setPopupImage] = useState(null);
  const [printers, setPrinters] = useState([]);

  const [range, setRange] = useState(() => {
    return localStorage.getItem("selectedRange") || "year";
  });
  console.log("Rendering OrderSection with range:", range);
  const { stompClient, isConnected } = useWebSocket();

  // Track pickup codes per order
  const [pickupCodes, setPickupCodes] = useState({});

  // Fetch on mount
  useEffect(() => {
    localStorage.setItem("selectedRange", range);

    const fetchOrders = async () => {
      try {
        const res = await axios.get(
          `${BASE_URL}/api/print/orders/${shopId}/${range}`,
          { headers: getAuthHeader() }
        );
        console.log("Fetched orders:", res.data);
        if (res.data) {
          setOrders(
            res.data.map((order, index) => ({
              ...order,
              displayOrderNumber: res.data.length - index,
            }))
          );
        }
      } catch (err) {
        console.error("Error fetching orders:", err);
      }
    };
    fetchOrders();
  }, [shopId, range]); // 👈 include range so it refetches when changed

  // WebSocket subscription
  useEffect(() => {
    if (stompClient && isConnected) {
      const topic = `/topic/todaysOrder/${shopId}`;
      const subscription = stompClient.subscribe(topic, (message) => {
        const newOrder = JSON.parse(message.body);
        setOrders((prev) => [newOrder, ...prev]); // prepend new job
      });

       const audio = new Audio("/OrderNotificationSound.mp3"); // put file in `public/`
        audio.play().catch((err) => {
          console.warn("Autoplay blocked:", err);
        });

      return () => subscription.unsubscribe();
    }
  }, [stompClient, isConnected, shopId]);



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
  // 1️⃣ Fetch once when screen mounts
  fetchPrinters();

  // 2️⃣ Subscribe to WebSocket updates
  if (isConnected && stompClient) {
    const subscription = stompClient.subscribe(
      `/topic/Activeprinters/${shopId}`,
      (message) => {
        if (message.body) {
          const updatedPrinters = JSON.parse(message.body);
          console.log("Realtime printers:", updatedPrinters);
          setPrinters(updatedPrinters);
        }
      }
    );

    // 3️⃣ Cleanup on unmount
    return () => {
      subscription.unsubscribe();
    };
  }
}, [shopId, isConnected, stompClient]);


  // Utility function
const handlePrinterChange = async (order, req, selectedPrinter, setOrders) => {
  try {
    // Update in DB
    await axios.put(
      `${BASE_URL}/api/print/${req.printRequestId}/printer`,
      null,
      { params: { printer: selectedPrinter } ,
       headers: getAuthHeader(), 
    
    }
    );

    // Update local state so UI reflects immediately
    setOrders((prevOrders) =>
      prevOrders.map((o) =>
        o.id === order.id
          ? {
              ...o,
              printRequests: o.printRequests.map((r) =>
                r.printRequestId === req.printRequestId
                  ? { ...r, settings: { ...r.settings, printer: selectedPrinter } }
                  : r
              ),
            }
          : o
      )
    );
  } catch (error) {
    console.error("Failed to update printer:", error);
    alert("Could not update printer, try again.");
  }
};


  // Approve handler
  const handleApprove = async (payloadId) => {
    try {
      const order = orders.find((o) => o.printPayloadId === payloadId);
      if (!order) return;

      // Validation: check for missing printer
      const missingPrinter = order.printRequests.some(
        (req) => !req.settings.printer
      );
      if (missingPrinter) {
        alert("Please select a printer for all files before approving.");
        return;
      }

      await axios.post(`${BASE_URL}/api/print/approve/${payloadId}`, null, {
        headers: getAuthHeader(),
      });

      setOrders((prev) =>
        prev.map((o) =>
          o.printPayloadId === payloadId ? { ...o, status: "APPROVED" } : o
        )
      );
    } catch (err) {
      console.error("Error approving print job:", err);
    }
  };

  // Verify pickup handler
  const handleVerifyPickup = async (payloadId, code) => {
    try {
      const res = await axios.post(
        `${BASE_URL}/api/print/verifyPickup/${payloadId}?code=${code}`,
        null,
        { headers: getAuthHeader() }
      );

      if (res.status === 200) {
        alert(" Order marked as collected");
        setOrders((prev) =>
          prev.map((o) =>
            o.printPayloadId === payloadId ? { ...o, status: "COLLECTED" } : o
          )
        );
      }
    } catch (err) {
      alert("❌ Invalid pickup code");
      console.error("Error verifying pickup:", err);
    }
  };

  // Handle pickup code typing
  const handleCodeChange = (orderId, index, value) => {
    if (!/^[0-9]?$/.test(value)) return; // only digits
    setPickupCodes((prev) => {
      const newCode = [...(prev[orderId] || ["", "", "", ""])];
      newCode[index] = value;
      // auto focus
      if (value && index < 3) {
        document.getElementById(`pickup-${orderId}-${index + 1}`)?.focus();
      }
      // auto-submit if full
      if (newCode.every((d) => d !== "")) {
        handleVerifyPickup(orderId, newCode.join(""));
      }
      return { ...prev, [orderId]: newCode };
    });
  };

  // File icon helper
  const getFileIcon = (fileName) => {
    if (!fileName || typeof fileName !== "string") return "📎";
    const ext = fileName.split(".").pop()?.toLowerCase();
    switch (ext) {
      case "pdf":
        return "📄";
      case "doc":
      case "docx":
        return "📝";
      case "jpg":
      case "jpeg":
      case "png":
        return "🖼️";
      default:
        return "📎";
    }
  };


    const calculatePages = (item) => {
    let pageCount = item.attachment.messageType === "IMAGE" ? 1 : item.attachment.pageCount || 0;
    
    const { pageRanges } = item.settings;
    if (pageRanges === "EVEN" || pageRanges === "ODD") {
      pageCount = Math.ceil(pageCount / 2);
    } else if (pageRanges !== "ALL") {
      try {
        const parsedRanges = JSON.parse(pageRanges);
        if (Array.isArray(parsedRanges)) {
          pageCount = parsedRanges.length;
        }
      } catch (error) {
        console.warn("Invalid pageRanges format:", pageRanges);
      }
    }

    // For duplex printing, the actual sheets used is half
    if (item.settings.Sides === "Duplex") {
      pageCount = Math.ceil(pageCount / 2);
    }

    return pageCount;
  };
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const calculateEstimatedCost = (printRequests) => {
    return printRequests.reduce((total, req) => {
      const pages = req.attachment.pageCount;
      const copies = req.settings.copies;
      const isColor = req.settings.ColorMode === "Color";
      const pageRate = isColor ? 10 : 2;
      return total + pages * copies * pageRate;
    }, 0);
  };
  function truncateText(text, maxLength = 30) {
    if (!text) return "";
    return text.length > maxLength
      ? text.substring(0, maxLength) + "..."
      : text;
  }

  const filteredOrders = orders.filter((order) =>
    order.orderId?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="w-[70%] bg-blue-100 p-4 rounded-2xl shadow-lg relative">
      <div className="header absolute top-0 right-0 w-full h-16 bg-white rounded-t-2xl flex items-center px-6 justify-between">
        <h2 className="text-lg font-bold text-gray-800">Orders</h2>

        <div className="flex items-center space-x-2">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="border  border-gray-400 rounded-md px-2 py-1 text-sm text-gray-700"
          >
            <option value="day">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>

          {/* 🔍 Search input */}
          <input
            type="text"
            placeholder="Search by Order ID"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="border border-gray-400 rounded-md px-2 py-1 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400 -ml-1"
          />
        </div>
      </div>

      <div className="mt-14 space-y-4 h-[570px] overflow-y-auto pr-1">
        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center mt-20">
            <h1 className="text-xl font-bold text-gray-700">
              No Print Orders Yet
            </h1>
            <p className="text-base text-gray-500 mt-1">
              Your order queue is currently empty.
            </p>
          </div>
        ) : (
          filteredOrders.map((order) => (
            <div
              key={order.printPayloadId}
              className="bg-white p-3 rounded-md shadow-sm border border-gray-200 text-sm"
            >
              {/* Header */}
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-semibold text-gray-700 text-lg">
                      Order : {order.orderId}
                    </p>
                    {/* Pickup code input (only when Approved) */}
                    {/* Pickup code input (only when Approved) */}
                    {order.status === "APPROVED" && (
                      <div className="flex space-x-2 mb-3">
                        {[0, 1, 2, 3].map((i) => (
                          <input
                            key={i}
                            id={`pickup-${order.printPayloadId}-${i}`}
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            maxLength={1}
                            className="w-8 h-8 text-center border border-gray-400 rounded-md text-lg font-bold 
                   bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={pickupCodes[order.printPayloadId]?.[i] || ""}
                            onChange={(e) => {
                              const val = e.target.value.replace(/[^0-9]/g, ""); // allow only numbers
                              handleCodeChange(order.printPayloadId, i, val);

                              if (val && i < 3) {
                                const next = document.getElementById(
                                  `pickup-${order.printPayloadId}-${i + 1}`
                                );
                                next?.focus();
                              }
                            }}
                            onKeyDown={(e) => {
                              if (
                                e.key === "Backspace" &&
                                !pickupCodes[order.printPayloadId]?.[i] &&
                                i > 0
                              ) {
                                const prev = document.getElementById(
                                  `pickup-${order.printPayloadId}-${i - 1}`
                                );
                                prev?.focus();
                              }
                            }}
                          />
                        ))}
                      </div>
                    )}

                    <div className="text-right">
                      <p className="text-lg font-bold text-green-600 mr-4">
                        ₹
                        {order.totalAmount ||
                          calculateEstimatedCost(order.printRequests)}
                      </p>
                      <p className="text-xs text-gray-500 mr-4">
                        {order.totalAmount ? "Total" : "Estimated"}
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  className={`${
                    order.status === "PENDING_APPROVAL"
                      ? "bg-blue-600 hover:bg-blue-700"
                      : order.status === "APPROVED"
                      ? "bg-purple-600 hover:bg-purple-700"
                      : order.status === "COLLECTED"
                      ? "bg-green-600 hover:bg-green-700"
                      : "bg-gray-400 cursor-not-allowed"
                  } text-white text-sm px-6 py-2 rounded-md ml-4 font-medium`}
                  onClick={() => handleApprove(order.printPayloadId)}
                >
                  {order.status === "PENDING_APPROVAL"
                    ? "Print All"
                    : order.status === "APPROVED"
                    ? "Approved"
                    : order.status === "COLLECTED"
                    ? "Collected"
                    : "Unknown"}
                </button>
              </div>

              {/* Files table */}
              <div className="overflow-x-auto">
                <table className="w-full text-[13px] border border-gray-200">
                  <thead className="bg-blue-100 text-gray-700">
                    <tr>
                      <th className="px-2 py-1 border">Preview</th>
                      <th className="px-2 py-1 border">File</th>
                      <th className="px-2 py-1 border">Pages</th>
                       <th className="px-2 py-1 border">Sheets</th>

                      <th className="px-2 py-1 border">Color</th>
                                             <th className="px-2 py-1 border">Print Mode</th>

                      <th className="px-2 py-1 border">Copies</th>
                      <th className="px-2 py-1 border">Printer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.printRequests.map((req) => (
                      <tr key={req.printRequestId} className="text-center">
                         {/* Preview Image */}
    <td className="px-2 py-1 border">
  <img
    src={
      req.attachment.messageType === "IMAGE"
        ?      `${BASE_URL}/previews/attachment-${req.attachment.attachmentId}-preview.png`
         // Use actual file path for images
        : `${BASE_URL}/previews/attachment-${req.attachment.attachmentId}-page1.png` // Use preview for PDFs
    }
    alt={req.attachment.fileName}
    className="h-12 w-12 object-contain cursor-pointer mx-auto"
    onClick={() =>
      setPopupImage(
        req.attachment.messageType === "IMAGE"
          ?  `${BASE_URL}/previews/attachment-${req.attachment.attachmentId}-preview.png`
          : `${BASE_URL}/previews/attachment-${req.attachment.attachmentId}-page1.png`
      )
    }
    onError={(e) => {
      e.currentTarget.src = getFileIcon(req.attachment.fileName);
    }}
  />
</td>




                        <td className="px-2 py-1 border truncate">
                          {truncateText(req.attachment.fileName, 30)}
                        </td>

                        <td className="px-2 py-1 border">
                          {req.attachment.pageCount}
                        </td>
                              <td className="px-2 py-1 border">
                          {calculatePages(req) }
                        </td>
                        <td className="px-2 py-1 border">
                          {req.settings.ColorMode}
                        </td>
                         <td className="px-2 py-1 border">
                                {req.settings?.Sides === "Duplex"
                                  ? "Front-Back"
                                  : "Front Only"}
                              </td>
                        <td className="px-2 py-1 border">
                          {req.settings.copies}
                        </td>
<td className="px-2 py-1 border">
  <select
    className="border rounded px-1 py-0.5 text-xs w-full"
    value={req.settings.printer || ""}
    onChange={(e) =>
      handlePrinterChange(order, req, e.target.value, setOrders)
    }
  >
    <option value="">Select Printer</option>
    {printers.map((printer) => (
      <option key={printer.id} value={printer.model}>
        {printer.model || printer.name}
      </option>
    ))}
  </select>
</td>
                      
                      </tr>
                    ))}
                  </tbody>
                </table>

{popupImage && (
  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50">
    <div className="bg-white rounded-lg border border-gray-300 p-4 w-[394px] h-[523px] relative overflow-hidden ">
      {/* Header with close button */}
      <div className="absolute top-2 right-2 flex justify-end items-center z-10">
        <button
          onClick={() => setPopupImage(false)}
          className="text-gray-600 hover:text-gray-800 transition-colors text-2xl p-1 focus:outline-none bg-white rounded-full shadow-md"
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      {/* Image container with fixed dimensions */}
      <div className="w-full h-full flex items-center justify-center ">
        <img
          src={popupImage}
          alt="Preview"
          className="max-w-full max-h-full object-contain rounded"
        />
      </div>
    </div>
  </div>
)}
              </div>

              {/* Footer */}
              <div className="mt-2 text-xs text-gray-600">
                Order ID: {order.printPayloadId} • Uploaded:{" "}
                {formatDate(order.printRequests[0]?.attachment.uploadedAt)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
