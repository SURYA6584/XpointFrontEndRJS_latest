import React, { useState, useEffect, useRef } from "react";
import fest from "../Images/fest_img.jpg";
import printImg from "../Images/printImg.png";
import { useWebSocket } from "./websocketProvider"; // Import the useWebSocket hook
import * as pdfjsLib from "pdfjs-dist";
import {BASE_URL} from '../../IPConfig';

import { TbCircleDashed } from "react-icons/tb";
import { BiCommentDetail } from "react-icons/bi";
import { AiOutlineSearch } from "react-icons/ai";
import {
  BsEmojiSmile,
  BsFilter,
  BsMicFill,
  BsThreeDotsVertical,
} from "react-icons/bs";
import MessageCard from "./MessageCard";
import { ImAttachment } from "react-icons/im";
import "./HomePage.css";
import axios from "axios"; // Make sure you have axios installed
import { useLocation, useNavigate } from "react-router-dom";
import UserChatCard from "./UserChatCard";
import { FaPaperPlane } from "react-icons/fa"; // You can use any other icon library for the send icon
import FileUploadPreview from "./FileUploadPreview";
import MapApp from "./GoogleMap";

const UserHomePage = () => {
  const [querys, Setquerys] = useState(null);
  const [currentChat, setCurrentChat] = useState(false);
  //get User
  const [error, setError] = useState(null); // State for handling errors
  //get Shop
  const [selectedShop, setSelectedShop] = useState(""); // State for storing selected shop

  //send Message
  const [conversationId, setConversationId] = useState();
  const [senderId, setSenderId] = useState("");
  const [content, setContent] = useState("");
  const [senderType, setSenderType] = useState("USER"); // Default to 'USER'
  const [messageType, setMessageType] = useState("TEXT"); // Default to 'TEXT'
  const [responseMessage, setResponseMessage] = useState("");
  //display Message
  const [messages, setMessages] = useState([]);
  // const [stompClient, setStompClient] = useState(null);

  //upload File
  const [files, setFiles] = useState([]);
  // File state
  const [messageStatus, setMessageStatus] = useState(""); // To track message status (optional)
  //Show CheckBox
  const [showCheckboxes, setShowCheckboxes] = useState(false); // State to toggle checkboxes
  const [selectedAttachments, setSelectedAttachments] = useState([]);
  const [defaultSelected, setDefaultSelected] = useState(null); // Track the default selection
  const [fileMessages, setFileMessages] = useState([]);

  //File preview printing
  const [selectedPreviewAttachments, setSelectedPreviewAttachments] = useState(
    []
  );
  const [isUploadComplete, setIsUploadComplete] = useState(false);
  const [isUploading, setIsUploading] = useState(false); // Track upload state
  const [totalFilesToUpload, setTotalFilesToUpload] = useState(0);
  const [allowFilePreviewPrint, setAllowFilePreviewPrint] = useState(false); // Track upload state

  //to send datas through navigation
  const location = useLocation(); // Access location to get passed state
  const { data } = location.state || {}; // Access the passed user data

  
  //globle Websocket StompCLient
  const { stompClient, isConnected, web } = useWebSocket();
  console.log("show isConnected in userHome", isConnected);
  console.log("show web in userHome", web);

  console.log("show stompCLinet in userHome", stompClient);

//shops with shortest distance and duratiom
const [shopsWithDitance ,setShopsWithDistance] =useState([]);

  //data recive  through navigation
  const user = data;



 const handleRouteSortedShops=(shopsWithDitance)=>{
  console.log("handleRouteSortedShops",shopsWithDitance)

   
  setShopsWithDistance(shopsWithDitance);

 }


  useEffect(() => {
    let subscription = null; // To track the subscription for cleanup

    if (isConnected && stompClient) {
      console.log("Subscribing to /topic/chat");

      // Subscribe to the topic
      subscription = stompClient.subscribe("/topic/chat", (message) => {
        const receivedMessage = JSON.parse(message.body);
        console.log("Received message:", receivedMessage);

        if (receivedMessage.attachment) {
          setSelectedPreviewAttachments((prev) => {
            console.log("Previous attachments:", prev); // Debug current state
            console.log("Received attachment:", receivedMessage.attachment); // Debug new item

            const isDuplicate = prev.some(
              (attachment) =>
                attachment.attachmentId ===
                receivedMessage.attachment.attachmentId
            );

            if (!isDuplicate) {
              const updatedAttachments = [...prev, receivedMessage.attachment];
              console.log("Updated attachments:", updatedAttachments); // Debug updated state
              return updatedAttachments;
            }

            return prev;
          });
        }

        // Fetch messages and log the file response
        fetchMessages(user.userId, selectedShop.shopId);
      });
    }

    // Cleanup on unmount or when dependencies change
    return () => {
      if (subscription) {
        console.log("Unsubscribing from /topic/chat");
        subscription.unsubscribe();
      }
    };
  }, [stompClient, isConnected, conversationId]);

  // Toggle the visibility of checkboxes and set the default selected attachment
  const handlePrintCheckBox = (attachment = null) => {
    showCheckboxes ? setShowCheckboxes(false) : setShowCheckboxes(true); // Always show checkboxes when the print icon is clicked
    if (attachment) {
      setDefaultSelected(attachment); // Set the default selected attachment
      setSelectedAttachments((prevSelected) =>
        prevSelected.includes(attachment)
          ? prevSelected
          : [...prevSelected, attachment]
      );
    }
  };

  // Handle checkbox selection
  const handleCheckboxChange = (event, attachment) => {
    if (event.target.checked) {
      setSelectedAttachments((prevSelected) => [...prevSelected, attachment]);
    } else {
      setSelectedAttachments((prevSelected) =>
        prevSelected.filter((item) => item !== attachment)
      );
    }
  };

  const handlePrintClick = () => {
    const attachmentData = selectedAttachments;
    navigate("/Print", {
      state: { attachmentData }, // Pass data to the Print component
    });
  };

  // Handle file upload
  //  const handleFileUpload = async () => {

  //   return new Promise((resolve, reject) => {

  //     if (!files || files.length === 0) {
  //       alert("Please select at least one file.");
  //       reject("No files selected");
  //       return;
  //     }
  //     setTotalFilesToUpload(files.length); // Track the number of files being uploaded
  //     setIsUploading(true); // Set uploading to true when starting the upload

  //     const chunkSize = 8 * 1024; // 1MB chunk size
  //     let totalChunksUploaded = 0; // Track total uploaded chunks across all files
  //     let totalChunks = 0; // Total chunks across all files

  //     // Calculate the total number of chunks across all files
  //     Array.from(files).forEach((file) => {
  //       totalChunks += Math.ceil(file.size / chunkSize);
  //     });

  //     Array.from(files).forEach((file) => {
  //       const totalChunksForFile = Math.ceil(file.size / chunkSize);
  //       const fileId = `${file.name}_${Date.now()}`; // Unique file ID

  //       console.log(`Uploading file: ${file.name}, Total Chunks: ${totalChunksForFile}, File ID: ${fileId}`);

  //       for (let i = 0; i < totalChunksForFile; i++) {
  //         const chunkStart = i * chunkSize;
  //         const chunkEnd = Math.min(chunkStart + chunkSize, file.size);
  //         const chunkBlob = file.slice(chunkStart, chunkEnd);

  //         const chunkReader = new FileReader();
  //         chunkReader.onload = () => {
  //           const chunkBase64 = chunkReader.result.split(",")[1]; // Extract base64 content
  //           console.log(`Chunk ${i + 1}/${totalChunksForFile} for file ${file.name} ready.`);

  //           const fileData = {
  //             fileName: file.name,
  //             fileId: fileId,
  //             senderId: senderId,
  //             conversationId: conversationId,
  //             fileContent: chunkBase64,
  //             chunkIndex: i,
  //             totalChunks: totalChunksForFile,
  //             fileType: "DOCUMENT",
  //             senderType: senderType,
  //           };
  //           if (stompClient && isConnected) {

  //             stompClient.publish({
  //               destination: "/app/uploads",
  //               body: JSON.stringify(fileData),
  //             });

  //         }

  //           totalChunksUploaded++;

  //           // Once all chunks are uploaded for all files, update the state
  //           if (totalChunksUploaded === totalChunks) {
  //             setIsUploadComplete(true); // Mark upload as complete
  //             console.log("Upload complete.");
  //             setIsUploading(false); // Reset uploading state
  //             resolve("Upload completed"); // Resolve the promise when the upload is complete
  //           }
  //         };

  //         chunkReader.onerror = (error) => {
  //           setIsUploading(false);
  //           reject(error); // Reject the promise if there's an error reading the chunk
  //         };

  //         chunkReader.readAsDataURL(chunkBlob); // Read chunk as base64
  //       }
  //     });
  //   });

  // };

  const uploadFile = async (file, fileData) => {
    const chunkSize = 1024 * 1024; // 1 MB chunks
    const totalChunks = Math.ceil(file.size / chunkSize);


    for (let i = 0; i < totalChunks; i++) {
      const chunk = file.slice(i * chunkSize, (i + 1) * chunkSize);

      // Update chunk-specific details in fileData
      const fileDataForChunk = {
        ...fileData,
        chunkIndex: i,
        totalChunks: totalChunks,
      };

      const formData = new FormData();
      formData.append("file", chunk);
      formData.append("fileMessage", JSON.stringify(fileDataForChunk)); // Match backend's parameter

      let attempts = 0;
      while (attempts < 3) {
        try {
          await axios.post(
            `${BASE_URL}/api/chat/chunk/upload`,
            formData,
            {
              headers: { "Content-Type": "multipart/form-data" },
            }
          );
          console.log(`Chunk ${i + 1}/${totalChunks} uploaded.`);
          break; // Exit retry loop if successful
        } catch (error) {
          attempts++;
          console.error(
            `Error uploading chunk ${i + 1}, attempt ${attempts}:`,
            error
          );
          if (attempts === 3) {
            console.error(`Failed to upload chunk ${i + 1} after 3 attempts.`);
            return;
          }
        }
      }
    }
  };

  const handleFileUpload = async () => {
    if (!files || files.length === 0) {
      alert("Please select at least one file.");
      return;
    }
    setTotalFilesToUpload(files.length);
    setIsUploading(true);
  
    for (const file of files) {
      const fileType = file.type;
  
      let pageCount = 0;
      if (fileType === "application/pdf") {
        try {
          const pdf = await pdfjsLib.getDocument(URL.createObjectURL(file)).promise;
          pageCount = pdf.numPages;

        } catch (error) {
          console.error(`Failed to read PDF file ${file.name}:`, error);
          alert("Unable to process the selected PDF file.");
          continue; // Skip to the next file
        }
      }
  
      const fileData = {
        fileName: file.name,
        fileId: `${file.name}_${Date.now()}`,
        senderId: senderId, // Replace with senderId value
        conversationId: conversationId, // Replace with conversationId value
        fileType: "DOCUMENT",
        senderType: senderType, // Replace with senderType value
        pageCount, // Add the page count
      };
  
      console.log(`Uploading file: ${file.name} with ${pageCount} pages.`);
      await uploadFile(file, fileData);
      setIsUploadComplete(true); // Mark upload as complete
      console.log("Upload complete.");
      setIsUploading(false);
      console.log(`File ${file.name} uploaded successfully.`);
    }
  };
  // useEffect(() => {
  //   const socket = new SockJS("${BASE_URL}/ws");
  //   const client = Stomp.over(socket);
  //   let isConnected = false;

  //   client.connect(
  //     {},
  //     (frame) => {
  //       console.log("Connected: " + frame);

  //       isConnected = true;
  //       client.subscribe(`/topic/chat`, (message) => {
  //         console.log("Subscribed to topic:", conversationId);

  //         const receivedMessage = JSON.parse(message.body);
  //         console.log("Received message:", receivedMessage);
  //    if(receivedMessage.attachment){
  //         setSelectedPreviewAttachments((prev) => {
  //           console.log("Previous attachments:", prev); // Debug current state
  //           console.log("Received attachment:", receivedMessage.attachment); // Debug new item

  //           const isDuplicate = prev.some(
  //             (attachment) =>
  //               attachment.attachmentId ===
  //               receivedMessage.attachment.attachmentId
  //           );

  //           if (!isDuplicate) {
  //             const updatedAttachments = [...prev, receivedMessage.attachment];
  //             console.log("Updated attachments:", updatedAttachments); // Debug updated state
  //             return updatedAttachments;
  //           }

  //           return prev;
  //         });
  //       }
  //         // Fetch messages and log the file response
  //         fetchMessages(user.userId, selectedShop.shopId);
  //         console.log(`This is the received file: ${receivedMessage}`);
  //       });
  //     },
  //     (error) => {
  //       console.error("Connection error:", error);
  //     }
  //   );
  //   console.log("isConnected", isConnected);

  //   setStompClient(client);

  //   return () => {
  //     if (isConnected) {
  //       client.disconnect(() => {
  //         console.log("Disconnected");
  //       });
  //     }
  //   };
  // }, [conversationId]);

  // Pass collected attachments to another component
  useEffect(() => {
    console.log("Checking selectedPreviewAttachments...");

    // Trigger print only if all files' attachments are received
    if (
      totalFilesToUpload > 0 &&
      selectedPreviewAttachments.length === totalFilesToUpload &&
      !allowFilePreviewPrint
    ) {
      console.log("All attachments collected. Triggering print...");
      handlePrintClickfromPreiview();
    }
  }, [selectedPreviewAttachments, totalFilesToUpload]);

  // Handle print button click

  // Handle print button click
  const handlePrintClickfromPreiview = async () => {
    console.log("IsUploadComplete in handlePrintClick:", isUploadComplete);

    if (isUploadComplete) {
      const attachmentData =
        selectedPreviewAttachments.length > 0
          ? selectedPreviewAttachments
          : null;

      console.log("Waiting briefly before navigating...");

      navigate("/PDFViewerContainer", {
        state: { attachmentData }, // Pass data to the Print component
      });
    } else {
      console.error("Upload is not yet complete. Please wait.");
    }
  };

  const handleSendMessage = () => {
    if (stompClient && stompClient.active) {
      const messagePayload = {
        conversationId: conversationId,
        senderId: senderId,
        messageText: content,
        senderType: senderType,
        messageType: messageType,
      };

      console.log("Sending message with conversationId:", conversationId);

      try {
        // Sending the message to the server
        stompClient.publish({
          destination: "/app/send",
          body: JSON.stringify(messagePayload),
        });

        setContent(""); // Clear input after sending
      } catch (error) {
        console.error("Failed to send message:", error);
      }
    } else {
      console.error("WebSocket client is not connected");
    }
  };

  // Handle file input change
  const handleFileChange = (event) => {
    const selectedFiles = event.target.files; // Get all selected files
    if (selectedFiles.length > 0) {
      setFiles((prevFiles) => [...prevFiles, ...Array.from(selectedFiles)]); // Append new files to existing ones
    }
  };

  const handleRemoveFile = (fileToRemove) => {
    setFiles((prevFiles) => prevFiles.filter((file) => file !== fileToRemove)); // Remove the specific file
  };

  const handleRemoveAll = () => {
    setFiles([]);
  };

  // Handle pressing Enter key to upload the file
  const handleKeyPress = (event) => {
    if (event.key === "Enter" && file) {
      handleFileUpload(); // Upload file when Enter is pressed and file is selected
    }
  };

  // Fetch messages when the current chat is set or selected shop changes
  useEffect(() => {
    if (currentChat && selectedShop) {
      fetchMessages(user.userId, selectedShop.shopId); // Fetch messages for the selected shop
    }
  }, [currentChat, selectedShop]);

  //for message scroll bottom to up
  const messagesEndRef = useRef(null);

  useEffect(() => {
    //  Scroll to bottom whenever messages change
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Inside the HomePage componentṭ
  // get shop
  const handleSelectShop = async (shop) => {
    try {
      // Call the API to start a conversation
      const userId = user ? user.userId : null; // Assuming user object has userId
      const shopId = shop.shopId; // Get shopId from the selected shop
      console.log("value is " + userId);

      setSenderId(user.userId);
      console.log(`  shop ID ${shop.shopId}`);
      if (userId) {
    const response = await axios.post(
  `${BASE_URL}/api/chat/start`,
  null,
  {
    headers: getAuthHeader(),
    params: {
      userId: userId,
      shopId: shopId,
    },
  }
);

        console.log(
          "conversation started between " + userId + " and " + shopId
        );
        setConversationId(response.data);
        console.log(response.data);

        console.log("the cid is " + response.data);
      } else {
        console.error("User ID is not available");
      }
    } catch (error) {
      console.error("Error starting conversation:", error);
    }

    setSelectedShop(shop); // Set the selected shopṭ
  };

  const fetchMessages = async (userId, shopId) => {
    try {
      const response = await axios.get(
        `${BASE_URL}/api/chat/messages`,
        {
          params: {
            userId: userId,
            shopId: shopId,
          },
        }
      );

      if (Array.isArray(response.data) && response.data.length === 0) {
        console.log("No messages yet.");
        setMessages([]); // Use an empty array instead of null for consistency
      } else if (response.data) {
        setMessages(response.data); // Store the messages if they exist
      } else {
        console.warn("Unexpected response format:", response.data);
        setMessages([]); // Fallback to an empty array
      }
    } catch (error) {
      console.error("Error fetching messages:", error);
      setMessages([]); // Fallback to an empty array on error
    }
  };

  const handleClickOnChatCard = () => {
    setCurrentChat(true);
  };

  const handleSearch = () => {};

  const handleCreateNewMessage = () => {};

  return (
    <div className="relative ">
      <div className=" w-full h-[655px] bg-[#0088CC]  ">
        {/*  back top green lable*/}
        {/*  left and Right container*/}
        <div className="flex bg-[#0088CC] h-[95vh] w-[96vw] absolute top-4 left-[2vw]  rounded-2xl">
          {/*  left full with charcard section*/}

          <div className="left w-[30%] bg-blue-100 h-full  rounded-2xl mr-1">
            <div className="w-full    bg-[#FFFFFF]  rounded-2xl">
              <div className="flex  justify-between items-center p-3 ">
                <div className="flex items-center space-x-3 rounded-xl">
                  <img
                    className="rounded-2xl w-10 h-10 cursor-pointer"
                    src={fest}
                    alt=""
                  />
                  <p>{user ? user.name : "username"}</p>
                </div>
                <div className="space-x-3 text-2xl flex">
                  <TbCircleDashed />
                  <BiCommentDetail />
                </div>
              </div>

              <div className="relative flex justify-center items-center bg-blue-100 py-4 px-5">
                <input
                  type="text"
                  className="py-2 outline-none border-none bg-white pl-10 pr-5 rounded-full w-[90%] text-sm shadow-sm placeholder-gray-500 "
                  placeholder="Search or start new Chat"
                  onChange={(e) => {
                    Setquerys(e.target.value), handleSearch(e.target.value);
                  }}
                  value={querys}
                />
                <AiOutlineSearch className="left-12 top-7 absolute" />
              </div>

              <div className=" bg-blue-100 overflow-y-scroll h-[75vh] px-1 rounded-b-2xl  ">
                {querys &&
                  [1].map((item) => (
                    <div onClick={handleClickOnChatCard}>
                      <UserChatCard onSelectShop={handleSelectShop} shopsWithDitance={shopsWithDitance} />
                    </div>
                  ))}
              </div>
            </div>
          </div>
          {/*  Right default chat section*/}
          {!currentChat && (
            <div className="w-[70%] h-[623px] relative bg-blue-100 rounded-xl overflow-hidden">
              <MapApp   handleRouteSortedShops={handleRouteSortedShops}/>
            </div>
          )}

{console.log("selevtedShop ",selectedShop)}


          {/*  Right Chat section*/}
          {currentChat && (
            <div className="w-[70%] relative  bg-blue-100 rounded-2xl">
              <div className="header absolute top-0 w-full bg-[#FFFFFF]  rounded-t-2xl">
                <div className="flex justify-between ">
                  <div className="py-3 space-x-4 flex item-center px-3">
                    <img className="w-10 h-10 rounded-2xl"       src={`${BASE_URL}/${selectedShop.profile_pic}`}
 alt="" />


                    <p>{selectedShop && selectedShop.shopName}</p>
                  </div>
                  <div className="py-5 space-x-4  flex items-center px-5 text-2xl text-gray-600">
                    <AiOutlineSearch />
                    <BsThreeDotsVertical />
                  </div>
                </div>
              </div>
              {/* message card start */}
              <div className="  px-6 h-[85vh] overflow-y-scroll flex flex-col-reverse">
                {/* Step 3: Add message elements in reverse order */}
                <div>
                  {files && files.length > 0 ? (
                    <div>
                      <FileUploadPreview
                        files={files}
                        onRemove={handleRemoveFile}
                        onRemoveAll={handleRemoveAll}
                      />
                      <div
                        className="absolute bg-blue-500 top-[500px] right-[100px] w-20 h-10 rounded-2xl flex items-center justify-center cursor-pointer shadow-md hover:bg-blue-600 transition-colors z-50"
                        onClick={async () => {
                          if (isUploading) {
                            console.log(
                              "Upload still in progress. Please wait."
                            );
                            return;
                          }

                          try {
                            console.log("Starting upload...");
                            await handleFileUpload(); // Wait for upload to complete
                            console.log(
                              "Upload finished. Navigating to Print..."
                            );
                          } catch (error) {
                            console.error("File upload failed:", error);
                          }
                        }}
                      >
                        <button
                          className="text-white text-[10px]"
                          disabled={isUploading}
                        >
                          {isUploading ? "Uploading..." : "PRINT"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1 flex flex-col border-none mt-20 py-2">
                      {messages.map((message) => (
                        <div
                          key={message.messageId}
                          className={`flex items-center justify-between ${
                            showCheckboxes
                              ? "hover:bg-blue-200 rounded-2xl"
                              : "hover:bg-blue-100"
                          } ${
                            message.senderType === "SHOP"
                              ? "flex-row"
                              : "flex-row-reverse"
                          }`}
                        >
                          {/* Message card */}
                          <MessageCard
                            isReqUserMessage={message.senderType === "SHOP"}
                            message={message}
                            handlePrintCheckBox={() =>
                              handlePrintCheckBox(message.attachment)
                            } // Pass attachment to the handler
                          />

                          {/* Checkbox */}
                          {showCheckboxes && (
                            <input
                              type="checkbox"
                              className="ml-2 size-5"
                              onChange={(e) =>
                                handleCheckboxChange(e, message.attachment)
                              }
                              checked={selectedAttachments.includes(
                                message.attachment
                              )} // Pre-select if already in selectedAttachments
                            />
                          )}
                        </div>
                      ))}

                      {/* Ref element at the bottom */}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </div>
              </div>

              {showCheckboxes && (
                <div
                  className="absolute bg-blue-500 top-[500px] right-[100px] w-20 h-10 rounded-2xl flex items-center justify-center cursor-pointer shadow-md hover:bg-blue-600   transition-colors z-50"
                  onClick={handlePrintClick}
                >
                  <button className="text-white text-[10px]">PRINT</button>
                </div>
              )}
              {/* message card end */}

              {/* Right footer chat typing section */}
              <div className="footer bg-blue-100 absolute   w-full py-3 shadow-md rounded-b-2xl">
                <div className=" flex justify-between items-center px-4 relative">
                  {/* Emoji Icon */}
                  <div className="bg-blue-400 w-9 h-9 rounded-2xl flex items-center justify-center mr-4 cursor-pointer hover:bg-blue-500 transition-colors">
                    <BsEmojiSmile
                      className="cursor-pointer text-white "
                      onClick={() =>
                        document.getElementById("fileInput").click()
                      } // Trigger file input click
                    />
                  </div>
                  {/* File Attachment */}
                  <input
                    type="file"
                    id="fileInput"
                    style={{ display: "none" }}
                    onChange={handleFileChange}
                    multiple // Allow multiple files to be selected
                  />
                  <div className="bg-blue-400 w-9 h-9 rounded-2xl flex items-center justify-center mr-4 cursor-pointer hover:bg-blue-500 transition-colors">
                    <ImAttachment
                      className="cursor-pointer text-white"
                      onClick={() =>
                        document.getElementById("fileInput").click()
                      } // Trigger file input click
                    />
                  </div>
                  {/* Microphone Icon */}
                  <div className="bg-blue-400 w-9 h-9 rounded-2xl flex items-center justify-center mr-4 cursor-pointer hover:bg-blue-500 transition-colors">
                    <BsMicFill className="text-white" />
                  </div>
                  {/* Message Input */}
                  <input
                    type="text"
                    className="py-2 outline-none border-none bg-white pl-4 pr-10 rounded-full w-[75%] text-sm shadow-sm placeholder-gray-500 focus:outline-[#0088CE]"
                    placeholder="Message"
                    value={content}
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        handleSendMessage();
                        setContent("");
                      }
                    }}
                    onChange={(e) => setContent(e.target.value)}
                  />
                  {/* Send Icon (Paper Plane) */}

                  <div
  className="bg-blue-500 w-12 h-10 rounded-2xl flex items-center justify-center mr-6 cursor-pointer shadow-md hover:bg-blue-600 transition-colors"
  onClick={() => {
    setAllowFilePreviewPrint(true);

    if (files.length > 0 ) {
      handleFileUpload(); // Upload file only when file is selected and content is not empty
     
    handleRemoveFile();
    handleRemoveAll();
    } else if (content.trim() !== "") {
      handleSendMessage(); // Send message only if content is present and no file is selected
      setContent(""); // Clear content after sending message
    }

    
  }}
  style={{
    boxShadow: "0 4px 8px rgba(0, 0, 0, 0.2)", // Subtle shadow for a 3D effect
    transition: "transform 0.2s ease", // Slight animation on hover
  }}
  onMouseEnter={(e) => {
    e.currentTarget.style.transform = "scale(1.1)"; // Slight scale-up on hover
  }}
  onMouseLeave={(e) => {
    e.currentTarget.style.transform = "scale(1)"; // Reset scale
  }}
>
  <FaPaperPlane className="text-white text-lg" />
</div>

                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserHomePage;
