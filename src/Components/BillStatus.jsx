import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { BASE_URL } from '../../IPConfig';
import { useWebSocket } from './websocketProvider';
import { getAuthHeader } from '../Services/JWTAuth';

export default function BillStatus({ shopId }) {
  const [orders, setOrders] = useState([]);
  const { stompClient, isConnected } = useWebSocket();
const [searchTerm, setSearchTerm] = useState("");
 const [range, setRange] = useState(() => {
   return localStorage.getItem("selectedRange") || "day";
 });


  // Fetch on mount
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await axios.get(`${BASE_URL}/api/print/latest-collectedOrders/${shopId}/${range}`, {
          headers: getAuthHeader(),
        });
        setOrders(res.data);
        console.log('Fetched orders:', res.data);
      } catch (err) {
        console.error('Error fetching orders:', err);
      }
    };
    fetchOrders();
  }, [shopId ,range]);

  // WebSocket subscription
  useEffect(() => {
    if (stompClient && isConnected) {
      const topic = `/topic/pendingOrder/${shopId}`;
      const subscription = stompClient.subscribe(topic, (message) => {
        const newOrder = JSON.parse(message.body);
        setOrders((prev) => [newOrder, ...prev]);
      });

      return () => subscription.unsubscribe();
    }
  }, [stompClient, isConnected, shopId]);



  // Format date helper
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  // Calculate pages for billing (following BillCard logic)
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

  // Calculate rate (following BillCard logic)
  const calculateRate = (item, totalPageCount) => {
    if (item.settings.ColorMode === "Color") {
      return 10;
    } else {
      if (totalPageCount > 10) {
        return item.settings.Sides === "Duplex" ? 1.7 : 1.5;
      } else {
        return item.settings.Sides === "Duplex" ? 2: 1.5;
      }
    }
  };

  // Calculate total page count for an order
  const getTotalPageCount = (printRequests) => {
    return printRequests.reduce((total, item) => {
      const pages = calculatePages(item);
      const copies = item.settings.copies || 1;
      return total + (pages * copies);
    }, 0);
  };

const filteredOrders = orders.filter(order =>
  order.orderId?.toLowerCase().includes(searchTerm.toLowerCase())
);

const totalFilteredAmount = filteredOrders.reduce(
  (sum, order) => sum + (order.totalAmount || 0),
  0
);
const totalSheets = filteredOrders.reduce((sum, order) => {
  const orderSheets = order.printRequests.reduce((orderSum, req) => {
    const pages = calculatePages(req); // order-level sheet count
    const copies = req.settings.copies || 1;
    return orderSum + pages * copies;
  }, 0);
  return sum + orderSheets;
}, 0);

  return (
    <div className="w-[70%] bg-blue-100 p-4 rounded-2xl shadow-lg relative">
      <div className="header absolute top-0 right-0 w-full h-16 bg-white rounded-t-2xl flex items-center px-6">
        <h2 className="text-lg font-bold text-gray-800">Billing</h2>


<div className="flex items-center ml-[350px] space-x-2">
  
    <span className="bg-blue-100 text-blue-500 px-3 py-1 rounded text-sm font-medium whitespace-nowrap">
    {`Total Sheets: ${totalSheets}`}
  </span>
  <span className="bg-blue-100 text-blue-500 px-3 py-1 rounded text-sm font-medium whitespace-nowrap">
    {`Total: ₹${totalFilteredAmount}`}
  </span>

  <select
    value={range}
    onChange={(e) => setRange(e.target.value)}
    className="border border-gray-400 rounded-md px-2 py-1 text-sm text-gray-700"
  >
    <option value="day">Today</option>
    <option value="week">This Week</option>
    <option value="month">This Month</option>
    <option value="year">This Year</option>
  </select>

  <input
    type="text"
    placeholder="Search by Order ID"
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    className="border border-gray-400 rounded-md px-2 py-1 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400 -ml-1"
  />
</div>

      </div>

      {/* Scrollable container */}
      <div className="mt-14 space-y-4 h-[570px] overflow-y-auto pr-1">
        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-6 min-h-[400px]">
            {/* Icon Stack - using simple emoji/text icons */}
            <div className="relative mb-8">
              <div className="w-32 h-32 bg-blue-100 rounded-full flex items-center justify-center relative shadow-lg">
                <div className="text-6xl">🧾</div>
                <div className="absolute -top-3 -right-3 w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-md border-2 border-blue-100">
                  <div className="text-2xl">📄</div>
                </div>
              </div>
              {/* Floating decorative elements */}
              <div className="absolute -top-2 -left-2 w-4 h-4 bg-blue-200 rounded-full animate-pulse"></div>
              <div className="absolute -bottom-3 -right-2 w-3 h-3 bg-blue-300 rounded-full animate-pulse delay-300"></div>
              <div className="absolute top-1/2 -left-4 w-2 h-2 bg-blue-400 rounded-full animate-pulse delay-500"></div>
            </div>

            {/* Main Content */}
            <div className="text-center space-y-4 max-w-lg">
              <h2 className="text-3xl font-bold text-gray-800 mb-2">
                No Billing Records Yet
              </h2>
              <p className="text-gray-600 text-lg leading-relaxed">
                No completed orders available for billing. Approved print orders will appear here for payment processing.
              </p>
              <div className="text-sm text-gray-500 mt-4">
                Billing records will automatically update when orders are completed
              </div>
            </div>

            {/* Status indicators matching your design */}
            <div className="mt-8 flex items-center space-x-6">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm text-gray-600">Waiting for completed orders</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="text-sm text-gray-600">Ready for billing</span>
              </div>
            </div>

            {/* Subtle background pattern matching your blue theme */}
            <div className="absolute inset-0 opacity-5 pointer-events-none overflow-hidden">
              <div className="absolute top-20 left-20 w-40 h-40 border-2 border-blue-300 rounded-full"></div>
              <div className="absolute bottom-20 right-20 w-32 h-32 border-2 border-blue-400 rounded-full"></div>
              <div className="absolute top-1/2 left-1/4 w-24 h-24 border border-blue-200 rounded-full"></div>
              <div className="absolute top-1/3 right-1/3 w-16 h-16 border border-blue-300 rounded-full"></div>
            </div>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const totalPageCount = getTotalPageCount(order.printRequests);
            
            return (
              <div
                key={order.printPayloadId}
                className="bg-white p-3 rounded-md shadow-sm border border-gray-200 text-sm"
              >
                {/* Header row with billing summary */}
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-semibold text-gray-700 text-lg">
                        Order ID : {order.orderId || order.printPayloadId}
                      </p>
                      <div className="text-right">
                        <p className="text-lg font-bold  text-green-600">
                          ₹{order.totalAmount}
                        </p>
                        {/* <p className="text-xs text-gray-500">
                          {order.payments.paymentStatus || 'Pending Payment'}
                        </p> */}
                      </div>
                    </div>
                  </div>
                  
                  <div className="ml-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      order.status === 'COLLECTED' 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-blue-100 text-blue-700'
                    }`}>
                      { order.status === 'COLLECTED'? 'Collected' : 'Pending Approval' }
                    </span>
                  </div>
                </div>

                {/* Billing Details Table */}
                <div className="space-y-2">
                  <div className="overflow-x-auto">
                    <table className="w-full text-[13px] table-fixed border border-gray-200">
                      <thead className="bg-blue-100 text-gray-700">
                        <tr>
                          <th className="px-2 py-1 border w-[140px]">File Name</th>
                                                    <th className="px-2 py-1 border w-[60px]">Pages</th>

                          <th className="px-2 py-1 border w-[80px]">Sheets Used</th>
                          <th className="px-2 py-1 border w-[60px]">Copies</th>
                          <th className="px-2 py-1 border w-[80px]">Rate per Sheet</th>
                          <th className="px-2 py-1 border w-[80px]">Color Mode</th>
                          <th className="px-2 py-1 border w-[80px]">Print Mode</th>
                          <th className="px-2 py-1 border w-[80px]">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {order.printRequests.map((req) => {
                          const pages = calculatePages(req);
                          const rate = calculateRate(req, totalPageCount);
                          const copies = req.settings.copies || 1;
                          const amount = Math.ceil(pages * rate * copies);

                          return (
                            <tr key={req.printRequestId} className="text-gray-700 text-center">
                          
                              <td className="px-2 py-1 border truncate text-left" title={req.attachment.fileName}>
                                <div className="truncate">
                                  {req.attachment.fileName}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {req.attachment.messageType}
                                </div>
                              </td>
                                  <td className="px-2 py-1 border font-medium">
                               
                            {req.attachment.pageCount}
                              </td>
                              <td className="px-2 py-1 border font-medium">
                                {pages}
                              </td>
                              <td className="px-2 py-1 border font-medium">
                                {copies}
                              </td>
                              <td className="px-2 py-1 border">
                                ₹{rate}
                              </td>
                              <td className="px-2 py-1 border">
                                <span className={`px-1 py-0.5 rounded text-xs ${
                                  req.settings.ColorMode === 'Color' 
                                    ? 'bg-red-100 text-red-700' 
                                    : 'bg-gray-100 text-gray-700'
                                }`}>
                                  {req.settings.ColorMode}
                                </span>
                              </td>
                           <td className="px-2 py-1 border">
                                {req.settings?.Sides === "Duplex"
                                  ? "Front-Back"
                                  : "Front Only"}
                              </td>
                              <td className="px-2 py-1 border font-bold text-green-600">
                                ₹{amount}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Additional Billing Info */}
                <div className="mt-2 pt-2 border-t border-gray-200">
                  <div className="flex justify-between items-center text-xs text-gray-600">
                    <div>
                      <span className="font-medium">Bill ID:</span> {order.printPayloadId} • 
                      <span className="font-medium ml-1">User ID:</span> {order.userId} • 
                      <span className="font-medium ml-1">Completed:</span> {formatDate(order.createdAt)}
                    </div>
                    <div className="flex items-center space-x-2">
                      {order.paymentStatus === null && (
                        <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded text-xs">
                          Payment Pending
                        </span>
                      )}
                      <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">
                        {order.printRequests.length} file{order.printRequests.length > 1 ? 's' : ''}
                      </span>
                      <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-medium">
                        Total: ₹{order.totalAmount}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}