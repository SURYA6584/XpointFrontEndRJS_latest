import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaTimes } from "react-icons/fa";

import PrintPreview from "./PrintPreview";
import BillCard from "./BillCard";

function PrintViewContainer() {
  const location = useLocation();
  const navigate = useNavigate();
  const { attachmentData: initialAttachmentData = [], shopId  ,userId} = location?.state || {};
  const [attachmentData, setAttachmentData] = useState(initialAttachmentData);

  const [printRequest, setPrintRequest] = useState([]);

  const [showBillCard, setShowBillCard] = useState(false);


  useEffect(() => {
    if (!location.state) {
      navigate(-1); // Go back if no state
    }
  }, [location.state, navigate]);

  // Store print configs independently for each attachment
  const [printConfigs, setPrintConfigs] = useState(() =>
    attachmentData.reduce((acc, attachment) => {
      acc[attachment.attachmentId] = {
        copies: 1,
        pageRanges: "ALL",
        Orientation: "Portrait",
        Sides: "Simplex",
        ColorMode: "Black & White",
        printQuality: "Normal",
        Scaling: 100,
        N_up: "1",
      };
      return acc;
    }, {})
  );



  const parsePageRanges = (pageRanges, totalPages) => {
    const specialKeywords = new Set(["ALL", "EVEN", "ODD"]);
    const normalizedRanges = pageRanges
      .split(",")
      .map((range) => range.trim().toUpperCase());
  
    // If input contains a special keyword, return it directly as a string
    for (const keyword of specialKeywords) {
      if (normalizedRanges.includes(keyword)) {
        return keyword; // Remove extra quotes
      }
    }
  
    // Process numeric ranges
    const pages = normalizedRanges
      .flatMap((range) => {
        if (range.includes("-")) {
          const [start, end] = range.split("-").map(Number);
          if (isNaN(start) || isNaN(end) || start > end) return [];
          return Array.from(
            { length: Math.min(end, totalPages) - start + 1 },
            (_, i) => start + i
          );
        } else {
          const page = Number(range);
          return isNaN(page) ? [] : [page];
        }
      })
      .filter((page) => page > 0 && page <= totalPages) // Keep only valid pages
      .filter((page, index, self) => self.indexOf(page) === index) // Remove duplicates
      .sort((a, b) => a - b); // Sort in ascending order
  
    return pages.length > 0 ? `[${pages.join(",")}]` : pageRanges; // No extra quotes
  };
  
  
  
  const handleBillCard = () => {
    showBillCard === true ? setShowBillCard(false) : setShowBillCard(true);
  };

  const handlePayPress = () => {
    const updatedRequest = attachmentData.map((attachment) => {
      const totalPages = attachment.pageCount;
      const updatedPageRanges = parsePageRanges(
        printConfigs[attachment.attachmentId].pageRanges,
        totalPages
      );
  
      return {
        attachment,
        settings: {
          ...printConfigs[attachment.attachmentId],
          pageRanges: updatedPageRanges, // Ensure no extra escaping
        },
      };
    });
  
    setPrintRequest(updatedRequest);
    console.log("Final Print Request:", updatedRequest);
    setShowBillCard(!showBillCard);
  };
 
  // Function to update printConfig for a specific attachment
  const updatePrintConfig = (attachmentId, key, value) => {
    setPrintConfigs((prevConfigs) => ({
      ...prevConfigs,
      [attachmentId]: {
        ...prevConfigs[attachmentId],
        [key]: value,
      },
    }));
  };
// Function to delete an attachment
const handleDeletePdf = (attachmentId) => {
  const updatedAttachments = attachmentData.filter(
    (attachment) => attachment.attachmentId !== attachmentId
  );

  setAttachmentData(updatedAttachments);

  // If no attachments remain, navigate back
  if (updatedAttachments.length === 0) {
    navigate(-1);   // or navigate(-1);
  }
};

  
  return (
    <div className="h-screen overflow-y-auto p-4 bg-[#0088CC] flex flex-col gap-4">
      {attachmentData.length > 0 ? (
        attachmentData.map((attachment, index) => (
          <PrintPreview
            key={attachment.attachmentId || index}
            attachment={attachment}
            printConfig={printConfigs[attachment.attachmentId] || {}}
            updatePrintConfig={updatePrintConfig}
            handleDeletePdf={handleDeletePdf}
          />
        ))
      ) : (
        <p>No attachments available</p>
      )}

{/* BILLCARD AND PRINT */}
{showBillCard && (
  <>
    {/* Overlay to block interactions */}
    <div className="fixed inset-0 bg-black opacity-50 z-20"></div>

    {/* BillCard Modal */}
    <div className="flex justify-center items-center mt-[150px] ml-[430px] absolute z-30">
      <button
        className="absolute top-0 right-0 text-[#0088cc] hover:text-[#005f99] text-2xl p-2"
        onClick={handleBillCard}
      >
        <FaTimes />
      </button>
      <BillCard printRequest={printRequest}   shopId={shopId}  userId={userId}/>
    </div>
  </>
)}


      {!showBillCard && (
        <div className="flex justify-end ml-[1200px] mt-[550px]  absolute">
          <button
            className="bg-green-500 text-white py-2 px-6 rounded shadow-md hover:bg-green-600"
            onClick={handlePayPress}
          >
            Print
          </button>
        </div>
      )}
    </div>
  );
}

export default PrintViewContainer;
