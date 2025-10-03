import React, { useEffect, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import { useNavigate } from "react-router-dom";
import BillCard from "./BillCard";
import { FaTimes } from "react-icons/fa";
import { getAuthHeader } from "../Services/JWTAuth";

pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.js";

const PdfGridView = ({ attachment }) => {


  //showing Billcard using usestate
  const [showBillCard, setShowBillCard] = useState(false);
  //duplex front and back page toggle
  const [duplexFront, setDuplexFront] = useState(true);
  const [selectedPagesInfo, setSelectedPagesInfo] = useState([]); // To store attachmentId and selectedPageCount

  //stores attachment and printConfig

  const [pdf, setPdf] = useState(null); // Only one PDF instead of an array


  const navigate = useNavigate();
  console.log("attachment in pdfGrid", attachment);

  const [printConfig, setPrintConfig] = useState({
    Orientation: "Portrait", // Default value for Orientation
    ColorMode: "Color", // Default value for ColorMode
    printQuality: "High", // Default value for printQuality
    Sides: "Simplex", // Default value for Sides
    copies: 1, // Default value for copies
    Scaling: "", // Default value for Scaling (empty)
    N_up: "1", // Default value for N_up
    pageRanges: "ALL", // Default value for pageRanges
  });


  
  const fetchPdf = async () => {
    try {
      console.log("Fetching PDF for attachment:", attachment);
      const response = await fetch(
        `${BASE_URL}/api/chat/download/588`,
    { headers: getAuthHeader() }
      );
  
      if (!response.ok) throw new Error("Failed to fetch PDF");
  
      const blob = await response.blob();
      const pdfUrl = URL.createObjectURL(blob);
      
      setPdf({
        attachment,
        pdfUrl,
        thumbnails: [],
        showOnlySelected: false,
      });
      console.log("PDF successfully fetched:", pdfUrl);
    } catch (error) {
      console.error("Error fetching PDF:", error);
    }
  };
  useEffect(() => {
   
      fetchPdf();
    
  }, []);
  



  const renderPdf = async (pdfUrl, setThumbnails, sidesConfig) => {
    try {
      const pdf = await pdfjsLib.getDocument(pdfUrl).promise;
      const numPages = pdf.numPages;
      const pageThumbnails = [];

      // Determine whether to show all pages or alternate pages based on "sidesConfig"
      const pagesToRender = [];
      if (sidesConfig === "Duplex") {
        for (let pageNum = 1; pageNum <= numPages; pageNum++) {
          if (pageNum % 2 === 1) {
            // Collect only odd pages for Duplex
            pagesToRender.push(pageNum);
          }
        }
      } else {
        // If not Duplex, render all pages
        for (let pageNum = 1; pageNum <= numPages; pageNum++) {
          pagesToRender.push(pageNum);
        }
      }

      for (const pageNum of pagesToRender) {
        const page = await pdf.getPage(pageNum);
        const scale = 0.5; // Reduce size of thumbnails
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        const renderContext = { canvasContext: context, viewport };
        await page.render(renderContext).promise;

        pageThumbnails.push(canvas.toDataURL());
      }
      setThumbnails(pageThumbnails);
    } catch (error) {
      console.error("Error rendering PDF:", error.message);
    }
  };

  useEffect(() => {
    if (pdf && !pdf.thumbnails.length) {
      renderPdf(pdf.pdfUrl, pdf.thumbnails, printConfig.Sides);
    } 
  }, [pdf]);

  const toggleSelectedPagesView = () => {
    setPdf((prevPdf) => ({
      ...prevPdf,
      showOnlySelected: !prevPdf.showOnlySelected,
      filteredPages: !prevPdf.showOnlySelected ? prevPdf.selectedPages : [],
      selectedPages: !prevPdf.showOnlySelected ? prevPdf.selectedPages : [],
    }));
  };

  const handlePageSelection = (pageIndex) => {
    setPdf((prevPdf) => ({
      ...prevPdf,
      selectedPages: prevPdf.selectedPages.includes(pageIndex)
        ? prevPdf.selectedPages.filter((i) => i !== pageIndex)
        : [...prevPdf.selectedPages, pageIndex],
    }));
  };

  // const mergeAttachmentData = (pdfs, selectedPagesInfo) => {
  //   // Log data for debugging
  //   console.log("selectedPagesInfo data is", selectedPagesInfo);
  //   console.log("pdfs data is", pdfs);

  //   // Create a map from selectedPagesInfo for quick lookup
  //   const selectedPagesMap = new Map(
  //     selectedPagesInfo.map(info => [info.attachmentId, info])
  //   );

  //   // Create a new array of objects with merged data
  //   const LocalmergedData = pdfs.map(pdf => {
  //     // Check if the current attachment exists in selectedPagesInfo
  //     if (selectedPagesMap.has(pdf.attachment.attachmentId)) {
  //       const selectedInfo = selectedPagesMap.get(pdf.attachment.attachmentId);
  //       // Update pageCount only for matching attachmentId
  //       return {
  //         attachmentId: pdf.attachment.attachmentId,
  //         fileName: pdf.attachment.fileName,
  //         pageCount: selectedInfo.pageCount || pdf.attachment.pageCount, // Use selected pageCount if available
  //       };
  //     } else {
  //       // Retain the original data if no match is found
  //       return {
  //         attachmentId: pdf.attachment.attachmentId,
  //         fileName: pdf.attachment.fileName,
  //         pageCount: pdf.attachment.pageCount,
  //       };
  //     }
  //   });

  //   return LocalmergedData;
  // };
  // Updated handleConfigChange
  const handleConfigChange = (config, value) => {
    setPrintConfig((prevConfig) => ({
      ...prevConfig,
      [config]: value,
    }));
  };

  const toggleFrontandBackside = () => {
    setPdf((prevPdf) => ({
      ...prevPdf,
      printConfig: {
        ...prevPdf.printConfig,
        sides: prevPdf.printConfig.sides === "Simplex" ? "Duplex" : "Simplex",
      },
    }));
  };

  const getPagesToDisplay = (pdf) => {
    if (pdf.showOnlySelected) {
      if (pdf.printConfig.Sides === "Duplex") {
        // Apply Duplex logic to filtered pages
        return duplexFront
          ? pdf.filteredPages.filter((_, idx) => idx % 2 === 0) // Front side: Even indices
          : pdf.filteredPages.filter((_, idx) => idx % 2 !== 0); // Back side: Odd indices
      } else {
        // Show all filtered pages if not in Duplex mode
        return pdf.filteredPages;
      }
    } else {
      if (pdf.printConfig.Sides === "Duplex") {
        // Apply Duplex logic to all pages
        return duplexFront
          ? pdf.thumbnails
              .map((_, idx) => idx)
              .filter((index) => index % 2 === 0) // Front side: Even indices
          : pdf.thumbnails
              .map((_, idx) => idx)
              .filter((index) => index % 2 !== 0); // Back side: Odd indices
      } else {
        // Show all pages if not in Duplex mode
        return pdf.thumbnails.map((_, idx) => idx);
      }
    }
  };

  const handleBillCard = () => {
    setShowBillCard(true);
    showBillCard === true ? setShowBillCard(false) : setShowBillCard(true);
  };

  const handlePrint = async () => {
    try {
      // Collecting selected pages and print configurations for each PDF
      const printRequestData = pdfs.map((pdf) => ({
        attachment: pdf.attachment,

        selectedPages:
          pdf.selectedPages.length > 0
            ? pdf.selectedPages.sort((a, b) => a - b)
            : null, // Sort selected pages if available

        printConfig: pdf.printConfig, // Print configurations (orientation, duplex, etc.)
      }));

      console.log("This is printRequestData", printRequestData);

      // Sending the print request to the backend
      const response = await fetch(`${BASE_URL}/publish`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json", ...getAuthHeader(),
        },
        body: JSON.stringify(printRequestData),
      });

      if (response.ok) {
        console.log("Print job initiated.");

        // Navigate to the print status page and pass the data
        navigate("/Print_status", { state: { attachmentData } });
      } else {
        alert("Failed to initiate print job.");
      }
    } catch (error) {
      console.error("Error during print:", error);
      alert("Error during print.");
    }
  };

  // const handleDeletePdf = (attachmentId) => {
  //   setPdfs((prevPdfs) => prevPdfs.filter((pdf) => pdf.attachment.attachmentId !== attachmentId));
  // };

  return (
    <div className="h-screen overflow-y-auto p-2 bg-[#0088CC] flex flex-col gap-4">
      <div
        key={pdf.id}
        className={`relative flex flex-row bg-white p-4 rounded shadow-md gap-4`}
      >
        {/* Delete Icon */}
        <div
          className="absolute top-2 right-2 cursor-pointer text-red-500 hover:text-red-700"
          // onClick={() => handleDeletePdf(attachment.attachmentId)}
        >
          ✖
        </div>

        {/* Content Section */}
        <div
          className={`w-full sm:w-3/4 ${
            printConfig.Orientation === "Landscape" ? "landscape-content" : ""
          }`}
        >
          <h2 className="text-lg font-bold mb-4">{pdf.attachment.fileName }</h2>

          {/* Adjust grid for landscape to fit better */}
          <div
            className={`grid grid-cols-5 gap-3 ${
              printConfig.Orientation === "Landscape" ? "landscape-grid" : ""
            }`}
          >
            {pdf.thumbnails.length === 0 && <p>Loading PDF...</p>}
            {getPagesToDisplay(pdf).map((index) => (
              <div
                key={index}
                className={`relative border rounded overflow-hidden shadow-md bg-white ${
                  printConfig.Orientation === "Landscape"
                    ? "w-[180px] h-[100px]"
                    : "w-[120px] h-[160px]"
                } ${
                  pdf.selectedPages.includes(index) ? "border-blue-500" : ""
                }`}
              >
                <img
                  src={pdf.thumbnails[index]}
                  alt={`Page ${index + 1}`}
                  className="w-full h-full object-cover p-1"
                />
                <div className="absolute top-2 left-2 z-10">
                  <input
                    type="checkbox"
                    checked={pdf.selectedPages.includes(index)}
                    onChange={() =>
                      handlePageSelection(pdf.attachment.attachmentId, index)
                    }
                    className="w-5 h-5"
                  />
                </div>
                <div className="absolute bottom-1 left-2 z-10 p-1 text-center text-[10px] font-bold bg-white opacity-75">
                  Page {index + 1}
                </div>
              </div>
            ))}
          </div>

          {/* Button for selecting pages */}
          <div>
            <button
              className="mt-4 bg-blue-500 text-white py-2 px-4 rounded shadow hover:bg-blue-600"
              onClick={() =>
                toggleSelectedPagesView(pdf.attachment.attachmentId)
              }
            >
              {pdf.showOnlySelected ? "Back" : "Filter"}
            </button>
            {printConfig.Sides === "Duplex" && (
              <button
                className="mt-4 ml-4 bg-blue-500 text-white py-2 px-4 rounded shadow hover:bg-blue-600"
                onClick={toggleFrontandBackside}
              >
                {duplexFront ? "Backside" : "FrontSide"}
              </button>
            )}
          </div>
        </div>

        {/* Print Config Section */}
        <div className="w-full sm:w-1/5 bg-gray-100 px-4 py-1 rounded shadow-md">
          <h3 className="font-bold mb-2">Print Config</h3>
          {[
            ["copies"],
            ["pageRanges"],
            ["Orientation", "Sides"],
            ["ColorMode", "printQuality"],
            ["Scaling", "N_up"],
          ].map((configPair, index) => (
            <div key={index} className="flex mb-3 space-x-4 w-full">
              {configPair.map((config) => (
                <div key={config} className="flex-1">
                  <label className="block text-sm font-semibold mb-1">
                    {config}
                  </label>
                  {config === "copies" ? (
                    <input
                      type="number"
                      name={config}
                      value={printConfig[config] || 1}
                      onChange={(e) =>
                        handleConfigChange(config, e.target.value)
                      }
                      className="w-full border rounded p-2"
                      min="1"
                    />
                  ) : config === "pageRanges" ? (
                    <div className="w-full border rounded p-2">
                      {/* First Row - ALL, EVEN, ODD */}
                      <div className="flex space-x-4">
                        {["ALL", "EVEN", "ODD"].map((option) => (
                          <label
                            key={option}
                            className="flex items-center space-x-1"
                          >
                            <input
                              type="radio"
                              name="pageRanges"
                              value={option}
                              checked={printConfig[config] === option}
                              onChange={() =>
                                handleConfigChange(config, option)
                              }
                            />
                            <span>{option}</span>
                          </label>
                        ))}
                      </div>

                      {/* Second Row - Custom Range */}
                      <div className="flex items-center mt-2 space-x-2">
                        <input
                          type="radio"
                          name="pageRanges"
                          value="CUSTOM"
                          checked={
                            !["ALL", "EVEN", "ODD"].includes(
                              printConfig[config]
                            )
                          }
                          onChange={() => handleConfigChange(config, "")} // Clear input when selected
                        />
                        <input
                          type="text"
                          name={config}
                          value={
                            ["ALL", "EVEN", "ODD"].includes(printConfig[config])
                              ? ""
                              : printConfig[config]
                          }
                          onChange={(e) => {
                            const inputValue = e.target.value;
                            if (/^[0-9,\-]*$/.test(inputValue)) {
                              handleConfigChange(config, inputValue);
                            }
                          }}
                          className="w-full border rounded p-2"
                          placeholder="(e.g., 1,2-10,15-20)"
                          disabled={["ALL", "EVEN", "ODD"].includes(
                            printConfig[config]
                          )}
                        />
                      </div>
                    </div>
                  ) : config === "Scaling" ? (
                    <input
                      type="number"
                      name="Scaling"
                      value={printConfig[config] || 100}
                      onChange={(e) =>
                        handleConfigChange(
                          config,
                          Math.min(Math.max(e.target.value, 10), 200)
                        )
                      }
                      className="w-full border rounded p-2"
                      min="10"
                      max="200"
                      step="1"
                    />
                  ) : (
                    <select
                      name={config}
                      value={printConfig[config] || getDefaultValue(config)}
                      onChange={(e) =>
                        handleConfigChange(config, e.target.value)
                      }
                      className="w-full border rounded p-2"
                    >
                      {config === "Orientation" &&
                        ["Portrait", "Landscape"].map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      {config === "Sides" &&
                        ["Simplex", "Duplex"].map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      {config === "N_up" &&
                        ["1", "2", "4", "6", "9", "16"].map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      {config === "ColorMode" &&
                        ["Color", "Black & White"].map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      {config === "printQuality" &&
                        ["Low", "Normal", "High"].map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                    </select>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {true && (
        <div className="flex   justify-center items-center  mt-[150px]  ml-[500px] absolute z-30">
          <button
            className="absolute top-0 right-0 text-[#0088cc] hover:text-[#005f99] text-2xl p-2"
            onClick={handleBillCard}
          >
            <FaTimes />
          </button>
          <BillCard pdfList={mergeAttachmentData(pdfs, selectedPagesInfo)} />
        </div>
      )}

      {!showBillCard && (
        <div className="flex justify-end ml-[1200px] mt-[550px]  absolute">
          <button
            className="bg-green-500 text-white py-2 px-6 rounded shadow-md hover:bg-green-600"
            onClick={handleBillCard}
          >
            Print
          </button>
        </div>
      )}
    </div>
  );
};

export default PdfGridView;
