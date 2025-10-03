import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaTimes } from "react-icons/fa";
import * as pdfjsLib from "pdfjs-dist";
import { BASE_URL } from "../../IPConfig";
import { getAuthHeader } from "../Services/JWTAuth";

pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.js";

const PrintPreview = ({
  attachment,
  printConfig,
  updatePrintConfig,
  handleDeletePdf,
}) => {
  const [pdf, setPdf] = useState(null);
  const [thumbnails, setThumbnails] = useState([]); // Correctly manage thumbnails separately
  const [showOnlySelected, setShowOnlySelected] = useState(false);
  const [selectedPages, setSelectedPages] = useState([]);
  const [filteredPages, setFilteredPages] = useState([]); // Array of filtered pages
  const [duplexFront, setDuplexFront] = useState(true); // Boolean for duplex front/back

  const navigate = useNavigate();

  console.log("attachment ", attachment);

  console.log(" printConfig", printConfig);

  const fetchPdf = async () => {
    try {
      const response = await fetch(
        `${BASE_URL}/api/chat/download/${attachment.attachmentId}`,
        {
          headers: getAuthHeader(),
        }
      );

      if (!response.ok) throw new Error("Failed to fetch PDF");

      const blob = await response.blob();
      const pdfUrl = URL.createObjectURL(blob);

      setPdf({
        pdfUrl,
      });

      console.log("PDF successfully fetched:", pdfUrl);
    } catch (error) {
      console.error("Error fetching PDF:", error);
    }
  };

  useEffect(() => {
    fetchPdf();
  }, [attachment]);

  const renderPdf = async (pdfUrl) => {
    try {
      const pdf = await pdfjsLib.getDocument(pdfUrl).promise;
      const numPages = pdf.numPages;
      const pageThumbnails = [];

      // Determine whether to show all
      // pages or alternate pages based on "sidesConfig"
      const pagesToRender = [];
      if (printConfig.Sides === "Duplex") {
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
      setFilteredPages(pageThumbnails);
    } catch (error) {
      console.error("Error rendering PDF:", error.message);
    }
  };

  useEffect(() => {
    if (pdf && attachment.messageType === "PDF") {
      renderPdf(pdf.pdfUrl);
    }
  }, [pdf]);

  // Handle page selection
  const handleCheckboxChange = (index) => {
    setSelectedPages((prev) =>
      prev.includes(index) ? prev.filter((p) => p !== index) : [...prev, index]
    );
  };

  console.log("pages in selectedPages", selectedPages);
  // Toggle filter mode
  const toggleFilter = () => {
    setShowOnlySelected((prev) => !prev);
  };

  // Get displayed thumbnails based on selection and Duplex mode
  const getDisplayedThumbnails = () => {
    let filteredThumbnails = thumbnails.map((thumbnail, index) => ({
      thumbnail,
      pageNumber: index + 1, // Store original page number
    }));

    if (showOnlySelected) {
      filteredThumbnails = filteredThumbnails.filter((item) =>
        selectedPages.includes(item.pageNumber - 1)
      );
    }

    // Handle Duplex mode (only show odd/even pages when toggled)
    if (printConfig.Sides === "Duplex") {
      filteredThumbnails = filteredThumbnails.filter((item) =>
        duplexFront ? item.pageNumber % 2 !== 0 : item.pageNumber % 2 === 0
      );
    }

    // Handle PageRange filtering
    if (printConfig.pageRanges === "EVEN") {
      filteredThumbnails = filteredThumbnails.filter(
        (item) => item.pageNumber % 2 === 0
      );
    } else if (printConfig.pageRanges === "ODD") {
      filteredThumbnails = filteredThumbnails.filter(
        (item) => item.pageNumber % 2 !== 0
      );
    }

    return filteredThumbnails;
  };

  return (
    <div
      className={`relative flex flex-row bg-white p-4 rounded shadow-md gap-4`}
    >
      {/* Delete Icon */}
      <div
        className="absolute top-2 right-2 cursor-pointer text-red-500 hover:text-red-700"
        onClick={() => handleDeletePdf(attachment.attachmentId)}
      >
        ✖
      </div>
      {/* Content Section */}

      {/* Content Section */}
      <div className="flex-1">
        {attachment.messageType === "IMAGE" ? (
          <div className="flex justify-center items-center w-full">
            <div
              className={`relative border rounded overflow-hidden shadow-md bg-white flex justify-center items-center ${
                printConfig.Orientation === "Landscape"
                  ? "w-[340px] h-[240px] mt-16"
                  : "w-[240px] h-[340px] mt-8"
              }`}
            >
              <img
                src={`${BASE_URL}/previews/attachment-${attachment.attachmentId}-preview.png`}
                alt="Uploaded Image"
                className="object-contain transition-transform duration-200 ease-in-out"
                style={{
                  transform: `scale(${printConfig.Scaling / 100})`, // Apply Scaling
                }}
              />
            </div>
          </div>
        ) : (
          // Existing PDF handling code...

          <div
            className={`w-full sm:w-3/4 ${
              printConfig.Orientation === "Landscape" ? "landscape-content" : ""
            }`}
          >
            <h2 className="text-lg font-bold mb-4">{attachment.fileName}</h2>

            {/* PDF Pages Grid */}
            <div
              className={`grid grid-cols-6   gap-x-32 gap-y-6 ${
                printConfig.Orientation === "Landscape" ? "landscape-grid" : ""
              }`}
            >
              {thumbnails.length === 0 && <p>Loading PDF...</p>}
              {getDisplayedThumbnails().map((item, index) => {
                const scaleFactor = printConfig.Scaling / 100;
                return (
                  <div
                    key={index}
                    className={`relative    border rounded overflow-hidden shadow-md bg-white ${
                      printConfig.Orientation === "Landscape"
                        ? "w-[200px] h-[120px]"
                        : "w-[140px] h-[180px]"
                    } ${
                      selectedPages.includes(item.pageNumber - 1)
                        ? "border-blue-500"
                        : ""
                    }`}
                  >
                    <div className="w-full h-full flex justify-center items-center overflow-hidden">
                      <img
                        src={item.thumbnail}
                        alt={`Page ${item.pageNumber}`}
                        className="object-contain transition-transform duration-200 ease-in-out"
                        style={{ transform: `scale(${scaleFactor})` }}
                      />
                    </div>
                    <div className="absolute top-2 left-2 z-10">
                      <input
                        type="checkbox"
                        className="w-5 h-5"
                        checked={selectedPages.includes(item.pageNumber - 1)}
                        onChange={() =>
                          handleCheckboxChange(item.pageNumber - 1)
                        }
                      />
                    </div>
                    <div className="absolute bottom-1 left-2 z-10 p-1 text-center text-[10px] font-bold bg-white opacity-75">
                      Page {item.pageNumber}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Control Buttons */}
            <div>
              <button
                className="mt-4 bg-blue-500 text-white py-2 px-4 rounded shadow hover:bg-blue-600"
                onClick={toggleFilter}
              >
                {showOnlySelected ? "Back" : "Filter"}
              </button>
              {printConfig.Sides === "Duplex" && (
                <button
                  className="mt-4 ml-4 bg-blue-500 text-white py-2 px-4 rounded shadow hover:bg-blue-600"
                  onClick={() => setDuplexFront((prev) => !prev)}
                >
                  {duplexFront ? "Backside" : "FrontSide"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Print Config Section */}
      <div className="w-full sm:w-1/5 bg-gray-100 px-4 py-1 rounded shadow-md">
        <h3 className="font-bold mb-2">Print Config</h3>
        {[
          ["copies"],
          ["pageRanges"],
          ["Orientation", "Sides"],
          ["ColorMode", "printQuality"],
          // ["Scaling", "N_up"],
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
                      updatePrintConfig(
                        attachment.attachmentId,
                        config,
                        e.target.value
                      )
                    }
                    className="w-full border rounded p-2"
                    min="1"
                  />
                ) : config === "pageRanges" ? (
                  <div className="w-full border rounded p-2">
                    <div className="flex space-x-4">
                      {["ALL", "EVEN", "ODD"].map((option) => (
                        <label
                          key={option}
                          className="flex items-center space-x-1"
                        >
                          <input
                            type="radio"
                            name={`pageRanges_${attachment.attachmentId}`} // Ensure unique name per attachment
                            value={option}
                            checked={printConfig[config] === option} // Fix checked logic
                            onChange={(e) =>
                              updatePrintConfig(
                                attachment.attachmentId,
                                config,
                                e.target.value
                              )
                            }
                          />
                          <span>{option}</span>
                        </label>
                      ))}
                    </div>
                    <div className="flex items-center mt-2 space-x-2">
                      <input
                        type="radio"
                        name={`pageRanges_${attachment.attachmentId}`} // Ensure same group name
                        value=""
                        checked={
                          printConfig[config] &&
                          !["ALL", "EVEN", "ODD"].includes(printConfig[config])
                        }
                        onChange={(e) =>
                          updatePrintConfig(attachment.attachmentId, config, "")
                        }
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
                            updatePrintConfig(
                              attachment.attachmentId,
                              config,
                              inputValue
                            );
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
                      updatePrintConfig(
                        attachment.attachmentId,
                        config,
                        e.target.value
                      )
                    }
                    className="w-full border rounded p-2"
                    min="10"
                    max="200"
                    step="10"
                  />
                ) : (
                  <select
                    name={config}
                    value={printConfig[config] || ""}
                    onChange={(e) =>
                      updatePrintConfig(
                        attachment.attachmentId,
                        config,
                        e.target.value
                      )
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
                          {option === "Simplex" ? "Front Only" : "Front–Back"}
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
  );
};

export default PrintPreview;
