import React, { useState, useEffect, useRef } from "react";
import { FaFilePdf, FaFileAlt, FaPrint, FaDownload } from "react-icons/fa";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import pdfIcon from "../Images/PDFIcon.png";
import zipFolderIcon from "../Images/ZipFolderIcon.png";
import ExcellIcon from "../Images/ExcellIcon.png";
import wordIcon from "../Images/wordIcon.png";
import PPTIcon from "../Images/PPTIcon.png";
import TextIcon from "../Images/TextIcon.png";
import { BASE_URL } from "../../IPConfig";
import { getAuthHeader } from "../Services/JWTAuth";

const MessageCard = ({ isReqUserMessage, message, handlePrintCheckBox }) => {
  const [pdfPreview, setPdfPreview] = useState(null);
  const [showPdfViewer, setShowPdfViewer] = useState(false); // State to control PDF preview visibility
  const canvasRef = useRef(null);
  const navigate = useNavigate();
  const specificFileTypes = ["DOC", "DOCX", "XLS", "XLSX", "PPT", "PPTX"];
  const [previewLoaded, setPreviewLoaded] = useState(true);

  const formatFileSize = (sizeInBytes) => {
    if (sizeInBytes < 1024) return sizeInBytes + " B";
    if (sizeInBytes < 1024 * 1024)
      return (sizeInBytes / 1024).toFixed(1) + " KB";
    return (sizeInBytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  // Function to get the appropriate icon based on the messageType
  function getIconForMessageType(messageType) {
    switch (messageType) {
      case "PDF":
        return pdfIcon;
      case "DOC":
      case "DOCX":
        return wordIcon;
      case "XLS":
      case "XLSX":
        return ExcellIcon;
      case "PPT":
      case "PPTX":
        return PPTIcon;
      case "ZIP":
        return zipFolderIcon;

      default:
        return TextIcon; // Fallback icon for unsupported message types
    }
  }

  const extractHourMinuteWithAmPm = (isoTimestamp) => {
    if (!isoTimestamp) {
      console.error("Invalid timestamp:", isoTimestamp);
      return "Invalid time";
    }

    try {
      // Extract the time part from the ISO timestamp
      const timePart = isoTimestamp.split("T")[1]; // Extract "18:51:43.342586"

      // Split the time to get hour and minute
      let [hour, minute] = timePart.split(":"); // Extract "18" and "51"
      hour = parseInt(hour, 10); // Convert hour to a number

      // Determine AM or PM
      const period = hour >= 12 ? "PM" : "AM";

      // Convert to 12-hour format
      const formattedHour = hour % 12 || 12;

      // Return the formatted time with AM/PM
      return `${formattedHour}:${minute} ${period}`;
    } catch (error) {
      console.error("Error parsing ISO timestamp:", error);
      return "Invalid time";
    }
  };



  const toggleCheckboxVisibility = () => {
    setShowCheckboxes((prev) => !prev); // Toggle the visibility of checkboxes
  };

  const downloadFile = async (attachmentId, fileUrl) => {
    try {
      const response = await axios.get(
        `${BASE_URL}/api/chat/download/${attachmentId}`,
        { responseType: "blob" , headers: getAuthHeader(), }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", fileUrl.split("/").pop());
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading the file:", error);
    }
  };

  const getFileNameFromUrl = (url) => url.split("/").pop();

  const renderAttachment = () => {
    if (!message) return null; // Handle undefined/null message

    const { attachment, messageType, messageText } = message;


    if (messageType === "IMAGE" || (messageType === "VIDEO" && attachment)) {
      return (
        <div
          className={`flex flex-col  rounded-lg shadow-md  ${
            isReqUserMessage ? "bg-gray-50" : "bg-blue-200"
          }`}
          style={{ width: "200px", maxWidth: "100%" }}
        >
          {/* First Row: Image */}
          <img
        src={`${BASE_URL}/previews/attachment-${attachment.attachmentId}-preview.png`}
            alt="Attachment"
            className="rounded-md"
            style={{ width: "100%", maxHeight: "100%", objectFit: "cover" }}
          />

          {/* Second Row: File Size and Sent Time */}
          <div className="flex justify-between items-center  p-1 text-sm text-gray-500">
            <span className="text-[10px]">
              {`${extractHourMinuteWithAmPm(attachment.uploadedAt)}`}{" "}
            </span>

            <div className="flex justify-between items-center mt-auto text-xs text-gray-500">
              <span className="text-[10px]  mr-5">
                {formatFileSize(attachment.fileSize)}
              </span>
              {/* Print Icon */}
              <FaPrint
                className="text-blue-500 cursor-pointer mr-2"
                size={20}
                onClick={(e) => {
                  e.stopPropagation(); // Prevent triggering the `onClick` for the card
                  handlePrintCheckBox();
                }}
              />
              <FaDownload
                className="text-blue-500 ml-3 mr-2 cursor-pointer"
                size={20}
                onClick={(e) => {
                  e.stopPropagation(); // Prevent triggering the `onClick` for the card
                  downloadFile(attachment.attachmentId, attachment.fileUrl);
                }}
              />
            </div>
          </div>
        </div>
      );
    }

    if (messageType === "PDF" || (messageType === "DOCUMENT" && attachment)) {
      return (
        <div
          className={`flex flex-col p-1 rounded-lg shadow-md ${
            isReqUserMessage ? "bg-gray-50" : "bg-blue-200"
          }`}
          style={{
            width: "250px", // Fixed width for the card
            minHeight: "150px",
            cursor: "pointer",
          }}
        >
          {/* First row: PDF Preview (Placeholder if preview isn't available) */}
<>
      {/* Hidden image to detect if preview image is available */}
      <img
      
        src={`${BASE_URL}/previews/attachment-${attachment.attachmentId}-page1.png`}
        onError={() => setPreviewLoaded(false)}
        style={{ display: "none" }}
        alt="preview-check"
      />

      {previewLoaded ? (
        <div
          className="bg-gray-200 rounded-sm mb-2"
          style={{
            width: "100%",
            height: "60px",
            backgroundImage: `url(${BASE_URL}/previews/attachment-${attachment.attachmentId}-page1.png)`,
            backgroundSize: "cover",
            backgroundPosition: "center 30%", // show from 30% down
          }}
        />
      ) : (
        <div className="bg-gray-200 rounded-sm mb-2 flex items-center justify-center h-[60px]">
          <p className="text-center text-sm text-gray-400">No Preview Available</p>
        </div>
      )}
    </>
          {/* Second row: PDF Icon and Details */}
          <div className="flex items-center">
            <img
              src={getIconForMessageType(messageType)}
              className="mr-2 mb-2 w-6 h-7 object-cover overflow-hidden"
            />
            <div className="overflow-hidden">
              <p
                className="font-semibold text-sm text-ellipsis overflow-hidden whitespace-nowrap"
                style={{ maxWidth: "150px" }} // Truncate long file names
              >
                {attachment.fileName}
              </p>
              <div className="flex items-row ">
                <p className="text-[10px] text-gray-500">
                  {formatFileSize(attachment.fileSize)}
                </p>
                <p className="text-[10px] text-gray-500  ml-2">{`${attachment.pageCount}P`}</p>
              </div>
            </div>
          </div>

          {/* Third row: Upload time, Download, and Print Icons */}
          <div className="flex justify-between items-center mt-auto text-xs text-gray-500">
            <span className="text-[10px] text-gray-500">{`${extractHourMinuteWithAmPm(
              attachment.uploadedAt
            )}`}</span>
            <div className="flex items-center">
              {/* Print Icon */}
              <FaPrint
                className="text-blue-500 cursor-pointer mr-2"
                size={20}
                onClick={(e) => {
                  e.stopPropagation(); // Prevent triggering the `onClick` for the card
                  handlePrintCheckBox();
                }}
              />
              {/* Download Icon */}
              <FaDownload
                className="text-blue-500 cursor-pointer"
                size={20}
                onClick={(e) => {
                  e.stopPropagation(); // Prevent triggering the `onClick` for the card
                  downloadFile(attachment.attachmentId, attachment.fileUrl);
                }}
              />
            </div>
          </div>
        </div>
      );
    }

    if (messageType === "FILE" || (messageType === "ZIP" && attachment)) {
      return (
        <div
          className={`flex flex-col p-4  rounded-lg shadow-md w-[300px] h-auto cursor-pointer  ${
            isReqUserMessage ? "bg-gray-50" : "bg-blue-200"
          }`}
          onClick={() =>
            downloadFile(attachment.attachmentId, attachment.fileUrl)
          }
        >
          {/* First row: File Icon, File Name, and File Size */}
          <div className="flex items-center">
            <img
              src={getIconForMessageType(messageType)}
              className="mr-2 mb-2 w-10 h-7 object-cover overflow-hidden"
            />
            <div className="flex-1">
              <p
                className="font-semibold text-sm text-ellipsis overflow-hidden whitespace-nowrap"
                style={{ maxWidth: "220px" }}
              >
                {attachment.fileName}
              </p>
              <p className="text-[10px] text-gray-500">
                {formatFileSize(attachment.fileSize)}
              </p>
            </div>
          </div>

          {/* Second row: Upload Time and Download Icon */}
          <div className="flex justify-between items-center mt-2">
            <span className="text-[10px] text-gray-500">
              {`${extractHourMinuteWithAmPm(attachment.uploadedAt)}`}{" "}
            </span>

            <FaDownload
              className="text-blue-500 cursor-pointer"
              size={20}
              onClick={(e) => {
                e.stopPropagation(); // Prevent triggering the `onClick` for the card
                downloadFile(attachment.attachmentId, attachment.fileUrl);
              }}
            />
          </div>
        </div>
      );
    }

    if (specificFileTypes.includes(messageType) && attachment) {
      return (
        <div
          className={`flex flex-col p-4  rounded-lg shadow-md w-[300px] h-auto cursor-pointer  ${
            isReqUserMessage ? "bg-gray-50" : "bg-blue-200"
          }`}
          onClick={() =>
            downloadFile(attachment.attachmentId, attachment.fileUrl)
          }
        >
          {/* First row: File Icon, File Name, and File Size */}
          <div className="flex items-center  ">
            <img
              src={getIconForMessageType(messageType)}
              className="mr-4 mb-2  w-10 h-7 object-cover overflow-hidden"
            />
            <div className="flex-1">
              <p
                className="font-semibold text-sm text-ellipsis overflow-hidden whitespace-nowrap"
                style={{ maxWidth: "220px" }}
              >
                {attachment.fileName}
              </p>
              <p className="text-[10px] text-gray-500">
                {formatFileSize(attachment.fileSize)}
              </p>
            </div>
          </div>

          {/* Second row: Upload Time and Download Icon */}
          <div className="flex justify-between items-center mt-2">
            <span className="text-[10px] text-gray-500">
              {`${extractHourMinuteWithAmPm(attachment.uploadedAt)}`}{" "}
            </span>
            <FaPrint
              className="text-blue-500 cursor-pointer ml-32"
              size={20}
              onClick={(e) => {
                e.stopPropagation(); // Prevent triggering the `onClick` for the card
                handlePrint(attachment.attachmentId);
              }}
            />
            <FaDownload
              className="text-blue-500 cursor-pointer"
              size={20}
              onClick={(e) => {
                e.stopPropagation(); // Prevent triggering the `onClick` for the card
                downloadFile(attachment.attachmentId, attachment.fileUrl);
              }}
            />
          </div>
        </div>
      );
    }
    if (messageType === "TEXT") {
      return <p>{messageText}</p>;
    }

    // Similar logic for other message types like FILE, TEXT, etc.
    return null;
  };

  return (
    <>
      {message.messageType === "TEXT" ? (
        <div
          className={`py-2 px-6  rounded-lg max-w-[50%] ${
            isReqUserMessage
              ? "self-start bg-gray-50 text-black"
              : "self-end bg-blue-200 text-gray-900"
          }`}
        >
          <p>{message.messageText}</p>
          <canvas ref={canvasRef} style={{ display: "none" }} />
        </div>
      ) : (
        <div
          className={`py-2  ${isReqUserMessage ? "self-start " : "self-end "}`}
        >
          {renderAttachment()}
          <canvas ref={canvasRef} style={{ display: "none" }} />
        </div>
      )}
    </>
  );
};

export default MessageCard;
