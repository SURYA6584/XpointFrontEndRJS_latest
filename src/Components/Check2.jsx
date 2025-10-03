import React, { useState, useEffect } from "react";
import { Worker } from "@react-pdf-viewer/core";
import { pdfjs } from "react-pdf";
import { 
  
 } from "../../IPConfig";
import { getAuthHeader } from "../Services/JWTAuth";

pdfjs.GlobalWorkerOptions.workerSrc = "https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js";

function Check({ data }) {
  const [pdfUrl, setPdfUrl] = useState(null);
  const [firstPageData, setFirstPageData] = useState(null);

  // Fetch the PDF from the API endpoint
  useEffect(() => {
    const fetchPdf = async () => {
      try {
        const response = await fetch(`${BASE_URL}/api/chat/download/${data}`, {
          method: "GET",
          headers: {
            "Content-Type": "application/pdf", ...getAuthHeader()
          },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch PDF");
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob); // Create a Blob URL
        setPdfUrl(url); // Set the Blob URL to the state

        // Extract the first page
        const pdf = await pdfjs.getDocument(url).promise;
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: 1 });

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({ canvasContext: context, viewport }).promise;
        setFirstPageData(canvas.toDataURL()); // Set the first page as a data URL
      } catch (error) {
        console.error("Error fetching the PDF:", error);
      }
    };

    fetchPdf();
  }, [data]); // Trigger the effect when 'data' changes

  if (!firstPageData) {
    return <div>Loading...</div>; // Show a loading message until the PDF is processed
  }

  return (
    <div className="container">
      <div
        className="pdf-container"
        style={{
          width: "100%",
          height: "150px", // Adjust the height as needed
          overflow: "hidden", // Hide overflow
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {/* Display the extracted first page */}
        <img
          src={firstPageData}
          alt="First Page"
          style={{ width: "auto", height: "100%" }}
        />
      </div>
    </div>
  );
}

export default Check;
