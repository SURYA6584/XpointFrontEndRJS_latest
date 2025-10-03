import React from "react";
import { FaFilePdf, FaFileAlt, FaImage } from "react-icons/fa";


import pdfIcon from "../Images/PDFIcon.png";
import zipFolderIcon from "../Images/ZipFolderIcon.png";
import ExcellIcon from "../Images/ExcellIcon.png";
import wordIcon from "../Images/wordIcon.png";
import PPTIcon from "../Images/PPTIcon.png";
import TextIcon from "../Images/TextIcon.png";


const FileUploadPreview = ({ files, onRemove, onRemoveAll }) => {
  const formatFileSize = (sizeInBytes) => {
    if (sizeInBytes < 1024) return sizeInBytes + " B";
    if (sizeInBytes < 1024 * 1024)
      return (sizeInBytes / 1024).toFixed(1) + " KB";
    return (sizeInBytes / (1024 * 1024)).toFixed(1) + " MB";
  };

    // Determine the appropriate icon based on file.type
    const getIconForFileType = (fileType) => {
      switch (fileType) {
        case "application/pdf":
          return pdfIcon;
        case "application/msword":
        case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
          return wordIcon;
        case "application/vnd.ms-excel":
        case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
          return ExcellIcon;
        case "application/vnd.ms-powerpoint":
        case "application/vnd.openxmlformats-officedocument.presentationml.presentation":
          return PPTIcon;
        case "application/zip":
          return zipFolderIcon;
        default:
          return TextIcon; // Fallback icon for unsupported file types
      }
    };





  
  return (
    <div
      className="file-upload-preview-container"
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
        gap: "15px",
        padding: "10px",
        position: "relative", // for positioning the button relative to the container
      }}
    >
      {/* "Remove All" button in the top-right corner, above the first row */}
      {files.length > 0 && (
        <button
          onClick={onRemoveAll}
          style={{
            position: "absolute",
            top: "-25px", // Adjust this to place the button slightly above the first row
            right: "8px",
            padding: "8px",
            fontSize: "12px",
            fontWeight: "bold",
            backgroundColor: "#0088CC",
            color: "white",
            border: "none",
            borderRadius: "10%",
            cursor: "pointer",
            boxShadow: "0 4px 8px rgba(0, 0, 0, 0.2)",
            transition: "background-color 0.3s", // Smooth transition effect
          }}
        >
          Remove All
        </button>
      )}

      {files.map((file, index) => {
        const filePreview = URL.createObjectURL(file);

        return (
          <div
            key={index}
            className="file-upload-preview"
            style={{
              backgroundColor: "white",
              borderRadius: "10px",
              boxShadow: "0 4px 10px rgba(0, 0, 0, 0.1)",
              padding: "10px",
              maxWidth: "150px",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              position: "relative", // for the remove icon position
            }}
          >
            {file.type.startsWith("image/") ? (
  <img
    src={filePreview}
    alt="Image Preview"
    style={{
      width: "100%",
      height: "100px",
      objectFit: "cover",
      borderRadius: "5px",
      marginBottom: "10px",
    }}
  />
) : file.type === "application/pdf" || file.type.startsWith("application/") ? (
  <img
    src={getIconForFileType(file.type)}
    alt={file.type}
    style={{
      width: "50px",
      height: "50px",
      objectFit: "contain",
      marginBottom: "10px",
    }}
  />
) : null}

            <div>
              <p
                className="font-semibold text-ellipsis overflow-hidden"
                style={{
                  fontSize: "12px",
                  marginBottom: "5px",
                  wordWrap: "break-word", // Allows wrapping of long names
                  maxWidth: "100%", // Restricts the width to fit the card
                }}
                title={file.name}
              >
                {file.name}
              </p>
              <p style={{ fontSize: "10px", color: "gray" }}>{formatFileSize(file.size)}</p>
            </div>

            <button
              onClick={() => onRemove(file)}
              style={{
                backgroundColor: "#f3f3f3",
                border: "1px solid #ddd",
                padding: "5px 10px",
                borderRadius: "3px",
                cursor: "pointer",
                marginTop: "10px",
                fontSize: "10px",
                fontWeight: "bold",
                color: "#333",
              }}
            >
              Remove
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default FileUploadPreview;
