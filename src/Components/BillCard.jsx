import React from "react";
import axios from "axios";
import { FaRegCreditCard } from "react-icons/fa";
import { BASE_URL } from "../../IPConfig";
import { getAuthHeader } from "../Services/JWTAuth";

const BillCard = ({ printRequest ,shopId ,userId }) => {

  console.log("printRequest in Billcard", printRequest ,shopId ,userId)
  
  // Function to calculate total page count across all items (actual pages to be printed)
  const calculateTotalPageCount = () => {
    return printRequest.reduce((total, item) => {
      let pageCount = item.attachment.messageType === "IMAGE" ? 1 : item.attachment.pageCount || 0;
      
      // Handle different pageRanges cases
      const { pageRanges } = item.settings;
      if (pageRanges === "ALL") {
        // Keep pageCount as is
      } else if (pageRanges === "EVEN" || pageRanges === "ODD") {
        pageCount = Math.ceil(pageCount / 2);
      } else {
        try {
          const parsedRanges = JSON.parse(pageRanges); // Convert "[1,3,5,6,7]" to [1,3,5,6,7]
          if (Array.isArray(parsedRanges)) {
            pageCount = parsedRanges.length; // Count of numbers inside the array
          }
        } catch (error) {
          console.warn("Invalid pageRanges format:", pageRanges);
        }
      }
      
      // For duplex printing, the actual sheets used is half (since both sides are printed)
      if (item.settings.Sides === "Duplex") {
        pageCount = Math.ceil(pageCount / 2);
      }
      
      const copies = item.settings.copies || 1;
      return total + (pageCount * copies);
    }, 0);
  };

  // Function to calculate total amount
  const calculateTotalAmount = () => {
    const totalPageCount = calculateTotalPageCount();
    
    return printRequest.reduce((total, item) => {
      let pageCount = item.attachment.messageType === "IMAGE" ? 1 : item.attachment.pageCount || 0;
      
      // Handle different pageRanges cases first
      const { pageRanges } = item.settings;
      if (pageRanges === "ALL") {
        // Keep pageCount as is
      } else if (pageRanges === "EVEN" || pageRanges === "ODD") {
        pageCount = Math.ceil(pageCount / 2);
      } else {
        try {
          const parsedRanges = JSON.parse(pageRanges); // Convert "[1,3,5,6,7]" to [1,3,5,6,7]
          if (Array.isArray(parsedRanges)) {
            pageCount = parsedRanges.length; // Count of numbers inside the array
          }
        } catch (error) {
          console.warn("Invalid pageRanges format:", pageRanges);
        }
      }

      // For duplex printing, the actual sheets used is half (since both sides are printed)
      if (item.settings.Sides === "Duplex") {
        pageCount = Math.ceil(pageCount / 2);
      }

      let perPageRate;
      
      // If ColorMode is "Color", set perPageRate to 10
      if (item.settings.ColorMode === "Color") {
        perPageRate = 10;
      } else {
        // Determine per page rate based on total page count and printing mode
        if (totalPageCount > 10) {
          perPageRate = item.settings.Sides === "Duplex" ? 1.7 : 1.5; // Duplex = 1.7₹, Simplex = 1.5₹
        } else {
          perPageRate = item.settings.Sides === "Duplex" ? 2 : 1.5; // Duplex = 2₹, Simplex = 1.5₹
        }
      }
      
      const copies = item.settings.copies || 1; // Default to 1 if copies field is missing

      return Math.ceil(total + pageCount * perPageRate * copies);
    }, 0);
  };

  // Function to truncate the fileName if it's too long
  const truncateFileName = (fileName) => {
    const maxLength = 10; // Maximum characters before truncating
    return fileName.length > maxLength ? fileName.slice(0, maxLength) + "..." : fileName;
  };



const handlePrint = async () => {
  try {
    if (!printRequest || printRequest.length === 0) {
      alert("Error: No files selected for printing.");
      return;
    }
const payload = {
  shopId: shopId,  // make sure you pass the actual shopId here
  userId: userId, // or some userId if applicable
  printRequests: printRequest // your existing array
};

console.log("Payload for print request in BillCard:", payload);
    const response = await axios.post(
      `${BASE_URL}/api/print/automate-publish`,
      payload, // 👈 data goes here (no JSON.stringify needed, axios does it automatically)
      {
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeader(),
        },
      }
    );

    console.log("Print job initiated:", response.data);
    alert("Print job initiated successfully!");
  } catch (error) {
    console.error("Error during print:", error);
    if (error.response) {
      console.error("Server response:", error.response.data);
    }
    alert("Error: Failed to initiate print job.");
  }
};


  return (
    <div className="border border-gray-300 rounded-lg p-6 max-w-lg shadow-lg bg-white">
      <h3 className="text-xl font-bold text-center mb-4">Bill Details</h3>
      <div className="overflow-y-auto" style={{ maxHeight: '300px' }}>
        <div className="overflow-x-auto"> {/* Added this div to make the table scrollable horizontally */}
          <table className="w-full border-collapse text-sm table-fixed">
            <thead>
              <tr className="border-b border-gray-300">
                <th className="text-left py-2 text-gray-700" style={{ minWidth: '150px' }}>File Name</th>
                <th className="text-right py-2 text-gray-700" style={{ minWidth: '120px' }}>Sheets Used</th>
                <th className="text-right py-2 text-gray-700" style={{ minWidth: '80px' }}>Rate</th>
                <th className="text-right py-2 text-gray-700" style={{ minWidth: '80px' }}>Copies</th>
                <th className="text-right py-2 text-gray-700">Total</th> {/* Remaining column is scrollable */}
              </tr>
            </thead>
            <tbody>
              {printRequest.map((item, index) => {
                const totalPageCount = calculateTotalPageCount();
                let pageCount = item.attachment.messageType === "IMAGE" ? 1 : item.attachment.pageCount || 0;
                
                // Handle different pageRanges cases first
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

                let perPageRate;
                
                // If ColorMode is "Color", set perPageRate to 10
                if (item.settings.ColorMode === "Color") {
                  perPageRate = 10;
                } else {
                  // Determine per page rate based on total page count and printing mode
                  if (totalPageCount > 10) {
                    perPageRate = item.settings.Sides === "Duplex" ? 1.7 : 1.5; // Duplex = 1.7₹, Simplex = 1.5₹
                  } else {
                    perPageRate = item.settings.Sides === "Duplex" ? 2 : 1.5; // Duplex = 2₹, Simplex = 1.5₹
                  }
                }

                const total = pageCount * perPageRate * (item.settings.copies || 1);

                return (
                  <tr key={index} className="border-b">
                    <td className="py-2 text-gray-600" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {truncateFileName(item.attachment.fileName)}
                    </td>
                    <td className="py-2 text-right text-gray-600">{pageCount}</td>
                    <td className="py-2 text-right text-gray-600">₹{perPageRate}</td>
                    <td className="py-2 text-right text-gray-600">{item.settings.copies}</td>
                    <td className="py-2 text-right text-gray-800 font-semibold">₹{total
                      }</td>
                  </tr>
                );
              })}
              <tr>
                <td className="py-2 font-bold text-gray-800">Total Amount</td>
                <td colSpan="3"></td>
                <td className="py-2 text-right font-bold text-gray-900">₹{calculateTotalAmount()}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <button
          className="bg-blue-500 text-white py-2 px-6 rounded shadow-md flex items-center hover:bg-blue-600"
          onClick={handlePrint}
        >
          <FaRegCreditCard className="mr-2" /> Print
        </button>
      </div>
    </div>
  );
};

export default BillCard;