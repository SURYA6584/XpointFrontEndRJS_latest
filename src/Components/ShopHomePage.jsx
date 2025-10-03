import React, { useState, useEffect, useRef } from "react";
import fest from "../Images/fest_img.jpg";
import printImg from "../Images/printImg.png";
import profileIcon2 from "../Images/profileIcon2.webp";
import * as pdfjsLib from 'pdfjs-dist';
import { FaPaperPlane } from "react-icons/fa"; // You can use any other icon library for the send icon
import { useWebSocket } from "./websocketProvider"; // Import the useWebSocket hook


import { AiOutlineSearch, AiOutlineMessage } from "react-icons/ai";
import { MdPrint, MdReceipt, MdDevices ,MdPerson  } from "react-icons/md";


import MessageCard from "./MessageCard";
import "./HomePage.css";
import axios from "axios"; // Make sure you have axios installed
import { useLocation, useNavigate } from "react-router-dom";
import ShopChatCard from "./ShopChatCard";

import FileUploadPreview from "./FileUploadPreview";
import ShopProfile from "./ShopProfile";
import PrintersList from "./PirnterLists";
import { BASE_URL } from "../../IPConfig";
import BillStatus from "./BillStatus";
import { getAuthHeader } from "../Services/JWTAuth";
import OrderSection from "./OrderSection";
import PriceUpdateCard from "./PriceUpdateCard";

const ShopHomePage = () => {
  const [query, setQuery] = useState("");
  const [currentChat, setCurrentChat] = useState(
    JSON.parse(sessionStorage.getItem("currentChat")) || false
  ); //get Shop

  
  const [error, setError] = useState(null); // State for handling errors
  //get User
  const [selectedUser, setSelectedUser] = useState(
    JSON.parse(sessionStorage.getItem("selectedUser")) || null
  );
  const [selected, setSelected] = useState("Chat");

  //send Message
  const [conversationId, setConversationId] = useState();
  const [senderId, setSenderId] = useState("");
  const [content, setContent] = useState("");
  const [senderType, setSenderType] = useState("SHOP"); // Default to 'SHOP'
  const [messageType, setMessageType] = useState("TEXT"); // Default to 'T EXT'

const [unreadCounts, setUnreadCounts] = useState({}); 
// shape: { userId1: 2, userId2: 5, ... }

  //display Message
  const [messages, setMessages] = useState([]);
  const location = useLocation(); // Access location to get passed state
  const { data } = location.state || {};




const [shop, setShop] = useState(() => {
  const stored = localStorage.getItem("shopData");
  if (stored) {
    return JSON.parse(stored); // always prefer updated localStorage
  } else if (data) {
    localStorage.setItem("shopData", JSON.stringify(data));
    return data;
  } else {
    return null;
  }
});



// Optional: keep shop in sync if localStorage changes elsewhere
useEffect(() => {
  const handleStorageChange = () => {
    const stored = localStorage.getItem("shopData");
    if (stored) setShop(JSON.parse(stored));
  };

  window.addEventListener("storage", handleStorageChange);
  return () => window.removeEventListener("storage", handleStorageChange);
}, []);



  
  //Upload file
  const [files, setFiles] = useState([]); // File state
  //SHOW PROFILE
  const [showProfile, setShowProfile] = useState(false);

  //chekbox for printing
  const [showCheckboxes, setShowCheckboxes] = useState(false); // State to toggle checkboxes
  const [selectedAttachments, setSelectedAttachments] = useState([]);
  const [defaultSelected, setDefaultSelected] = useState(null); // Track the default selection

  const [isUploading, setIsUploading] = useState(false); // Track upload state
  const [allowFilePreviewPrint, setAllowFilePreviewPrint] = useState(false); // Track upload state
  const [userSInChatcardList, setUserSInChatcardList] = useState([]); // To store users with messages
  //globle Websocket StompCLient
  const { stompClient, isConnected, web } = useWebSocket();
 //to store latest mesaage
  const [latestMessage, setLatestMessage] = useState(null);
  //price update popUp card
  const [pricesUpdated, setPricesUpdated] = useState(false);

  console.log("currentChat in ShopHomePage", currentChat);
  console.log("show isConnected in userHome", isConnected);
  console.log("show web in userHome", web);
  console.log("show stompCLinet in userHome", stompClient);

  // const shop = data;
  const navigate = useNavigate();
  console.log("shop in ShopHome", shop);












  // Store the state in sessionStorage whenever it changes
  useEffect(() => {
    sessionStorage.setItem("currentChat", JSON.stringify(currentChat));
  }, [currentChat]);

  // Store selectedUser state in sessionStorage whenever it changes
  useEffect(() => {
    if (selectedUser) {
      sessionStorage.setItem("selectedUser", JSON.stringify(selectedUser));
    }
  }, [selectedUser]);

  // Fetch messages when the current chat is set or selected user changes
  useEffect(() => {
    if (currentChat && selectedUser) {
      fetchMessages(selectedUser.userId, shop.shopId); // Fetch messages for the selected shop
    }
  }, [currentChat, selectedUser]);



//sets shop status online/offline
  useEffect(() => {
  if (shop && stompClient && isConnected) {
    const topic = `/topic/shop/onlineStatus/${shop.shopId}`;

    const subscription = stompClient.subscribe(topic, (message) => {
      // message.body is "true" or "false"
      const online = message.body === "true";

      // Update only the online field
      setShop(prev => prev ? { ...prev, online } : prev);
    });

    return () => subscription.unsubscribe();
  }
}, [shop, stompClient, isConnected]);


  //chat level chanell subscription
  useEffect(() => {
    let subscription = null; // To track the subscription for cleanup
  if (!isConnected || !stompClient || !conversationId || !selectedUser || !shop) return;

    if (isConnected && stompClient) {
      console.log(`Subscribing to /topic/chat/${conversationId}`);


        setUnreadCounts((prev) => ({
      ...prev,
      [selectedUser.userId]: 0,
    }));



      // Subscribe to the topic
      subscription = stompClient.subscribe(
        `/topic/chat/${conversationId}`,
        (message) => {
          const receivedMessage = JSON.parse(message.body);
          console.log("Received message:", receivedMessage);

          // Store the latest message in state
          setLatestMessage(receivedMessage);

          // Fetch messages
          fetchMessages(selectedUser.userId, shop.shopId);
          console.log(
            `This is the received file: ${JSON.stringify(receivedMessage)}`
          );

   //  Play notification sound when new message arrives
   if(receivedMessage.senderType == "USER"){
        const audio = new Audio("/NewMessageNotification.mp3"); // put file in `public/`
        audio.play().catch((err) => {
          console.warn("Autoplay blocked:", err);
        });
      
        }
      
      }
      );
    }

    // Cleanup on unmount or when dependencies change
    return () => {
      if (subscription) {
        console.log(`Unsubscribing from /topic/chat/${conversationId}`);
        subscription.unsubscribe();
      }
    };
  }, [stompClient, isConnected, conversationId ,selectedUser, shop]);


const handlePriceUpdateSuccess = (updatedShop) => {
  console.log("✅ Prices updated → continue to homepage features");
  
  // Update local shop state
  setShop(updatedShop);

  // Update localStorage
  localStorage.setItem("shopData", JSON.stringify(updatedShop));

  // Mark prices as updated
  setPricesUpdated(true);
};

 const fetchUsersWithMessages = async () => {
    if (!shop?.shopId) return;

    try {
      const response = await axios.get(
        `${BASE_URL}/api/chat/users-message/${shop.shopId}`,
        { headers: getAuthHeader() }
      );
      setUserSInChatcardList(response.data.slice(0, 20));
      console.log("ShopChatCard Data in shopHome:", response.data);
     
    } catch (error) {
      console.error("Error fetching user conversations:", error);
     
    }
  };
useEffect(() => {
fetchUsersWithMessages();

}, []);

useEffect(() => {
  let shopSubscription = null;

  if (isConnected && stompClient && shop?.shopId) {
    console.log(`Subscribing to /topic/chat/shop/${shop.shopId}`);

    shopSubscription = stompClient.subscribe(
      `/topic/chat/shop/${shop.shopId}`,
      (message) => {
        const receivedMessage = JSON.parse(message.body);
        console.log("Shop-level message received:", receivedMessage);

const senderType = receivedMessage?.senderType;
const senderId = receivedMessage?.senderId;
const convId = receivedMessage?.conversationId;
const convId2 = localStorage.getItem("conversationId");
console.log("conversationId in fetchuserfuntion", conversationId ,convId);

if (senderType === "USER" && senderId  &&  Number(convId) !== Number(convId2)) {
  // Increment unread count for this user
  setUnreadCounts((prev) => ({
    ...prev,
    [senderId]: (prev[senderId] || 0) + 1,
  }));
}



        // ✅ Re-fetch users with their latest messages
        fetchUsersWithMessages();
      }
    );
  }

  // Cleanup
  return () => {
    if (shopSubscription) {
      console.log(`Unsubscribing from /topic/chat/shop/${shop?.shopId}`);
      shopSubscription.unsubscribe();
        
    }
  };
}, [stompClient, isConnected, shop?.shopId]);




  //for message scroll bottom to up
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Step 2: Scroll to bottom whenever messages change
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handlePrintClick = () => {
    const attachmentData = selectedAttachments;


  navigate("/PDFViewerContainer", {
    state: {
      attachmentData: attachmentData, // Uploaded files
      shopId: shop?.shopId || 0,          // fallback to 0 if shopId missing
      userId: selectedUser?.userId || 0,  // fallback to 0 if userId missing
    },
  });

  };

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

  // Inside the HomePage componentṭ
  // get shop
  const handleSelectUser = async (user) => {
    try {
      // Call the API to start a conversation
      const shopId = shop ? shop.shopId : null; // Assuming shop object has shopId
      const userId = user.userId; // Get shopId from the selected shop
      console.log("shopID is " + shopId);
      setSenderId(shopId);
      localStorage.setItem("senderId", shopId);
       
      setSelected("Chat");
      
      console.log(`  User ID ${user.userId}`);
      console.log("the User is :", user);
      if (shopId) {
        const response = await axios.post(`${BASE_URL}/api/chat/start`, null, {
          params: {
            userId: userId,
            shopId: shopId,
          },
          headers: getAuthHeader(), // Include JWT token in the request header
        });
        console.log(
          "conversation started between shop:" +
            shopId +
            " and user:" +
            user.userId
        );
        setConversationId(response.data);
        localStorage.setItem("conversationId", response.data);

        console.log(response.data);

        console.log("the cid is " + response.data);
      } else {
        console.error("User ID is not available");
      }
    } catch (error) {
      console.error("Error starting conversation:", error);
    }

    setSelectedUser(user); // Set the selected User
  };

  useEffect(() => {
    const savedConversationId = localStorage.getItem("conversationId");
    if (savedConversationId) {
      setConversationId(savedConversationId);
      console.log(
        "Restored conversationId from localStorage:",
        savedConversationId
      );
    }

    const savedSenderId = localStorage.getItem("senderId");
    if (savedSenderId) {
      setSenderId(savedSenderId);
      console.log("Restored senderId from localStorage:", savedSenderId);
    }
  }, []);

  /**
   * Upload file in 3 steps:
   *  1. /start -> get uploadId
   *  2. /chunk -> upload all chunks
   *  3. /complete -> merge on server
   */
  const uploadFile = async (file, metaData) => {
    try {
      console.log(`➡️ Starting session for: ${file.name}`);

      // 1️⃣ Start session
      const startResponse = await axios.post(
        `${BASE_URL}/api/chat/startupload`,
        {
          fileName: metaData.fileName,
          senderId: metaData.senderId,
          senderType: metaData.senderType,
          conversationId: metaData.conversationId,
          totalChunks: Math.ceil(file.size / (1024 * 1024)),
          pageCount: metaData.pageCount,
        },
        { headers: getAuthHeader() }
      );

      const uploadId = startResponse.data;
      console.log(`✅ Upload session started. UploadId: ${uploadId}`);

      // 2️⃣ Upload all chunks
      const chunkSize = 1024 * 1024; // 1 MB
      const totalChunks = Math.ceil(file.size / chunkSize);

      for (let i = 0; i < totalChunks; i++) {
        const chunk = file.slice(i * chunkSize, (i + 1) * chunkSize);

        const fileMessage = {
          fileId: uploadId,
          fileName: metaData.fileName,
          chunkIndex: i,
          totalChunks,
          senderId: metaData.senderId,
          conversationId: metaData.conversationId,
          senderType: metaData.senderType,
          pageCount: metaData.pageCount,
        };
        console.log("fileMeassage is ", fileMessage);
        const formData = new FormData();
        formData.append("file", chunk);
        formData.append("fileMessage", JSON.stringify(fileMessage));

        let attempts = 0;
        let success = false;

        while (attempts < 3 && !success) {
          try {
            await axios.post(`${BASE_URL}/api/chat/chunk`, formData, {
              headers: {
                "Content-Type": "multipart/form-data",
                ...getAuthHeader(),
              },
            });
            console.log(`✅ Chunk ${i + 1}/${totalChunks} uploaded.`);
            success = true;
          } catch (error) {
            attempts++;
            console.error(
              `❌ Error uploading chunk ${i + 1}, attempt ${attempts}:`,
              error
            );
            if (attempts === 3)
              throw new Error(`Failed to upload chunk ${i + 1}`);
          }
        }
      }

      console.log(`✅ All chunks uploaded for ${file.name}`);

      // 3️⃣ Call /complete
      // 3️⃣ Call /complete
      const completeResponse = await axios.post(
        `${BASE_URL}/api/chat/complete`,
        null,
        {
          params: { uploadId },
          headers: getAuthHeader(),
        }
      );

      console.log(`✅ Upload complete for ${file.name}`);
      return completeResponse.data; // return the Attachment
    } catch (err) {
      console.error(`❌ Failed to upload ${file.name}:`, err);
      throw err;
    }
  };

  // The handler for all selected files
  const handleFileUpload = async () => {
    if (!files || files.length === 0) {
      alert("Please select at least one file.");
      return;
    }

    try {
      for (const file of files) {
        let pageCount = 0;

        if (file.type === "application/pdf") {
          try {
            const pdf = await pdfjsLib.getDocument(URL.createObjectURL(file))
              .promise;
            pageCount = pdf.numPages;
          } catch (error) {
            console.error(`❌ Failed to read PDF: ${file.name}`, error);
            alert("Unable to process the selected PDF file.");
            continue;
          }
        }

        const metaData = {
          fileName: file.name,
          senderId,
          conversationId,
          senderType,
          pageCount,
        };

        await uploadFile(file, metaData);
      }

      console.log("✅ All uploads complete.");
    } catch (error) {
      console.error("❌ Upload failed:", error);
      alert("Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };
  const handlePrintUploadAndNavigate = async () => {
    if (!files || files.length === 0) {
      alert("Please select at least one file.");
      return;
    }

    setIsUploading(true);

    try {
      const uploadedAttachments = [];

      for (const file of files) {
        let pageCount = 0;

        if (file.type === "application/pdf") {
          try {
            const pdf = await pdfjsLib.getDocument(URL.createObjectURL(file))
              .promise;
            pageCount = pdf.numPages;
          } catch (error) {
            console.error(`❌ Failed to read PDF: ${file.name}`, error);
            alert("Unable to process the selected PDF file.");
            continue;
          }
        }

        const metaData = {
          fileName: file.name,
          senderId,
          conversationId,
          senderType,
          pageCount,
        };

        const attachment = await uploadFile(file, metaData);

        // ✅ Filter only PDF or IMAGE attachments
        if (
          attachment &&
          (attachment.messageType === "PDF" ||
            attachment.messageType === "IMAGE")
        ) {
          uploadedAttachments.push(attachment);
        }
      }

     if (uploadedAttachments?.length > 0 && shop) {
  console.log("✅ All print uploads complete. Navigating...");

  navigate("/PDFViewerContainer", {
    state: {
      attachmentData: uploadedAttachments, // Uploaded files
      shopId: shop?.shopId || 0,          // fallback to 0 if shopId missing
      userId: selectedUser?.userId || 0,  // fallback to 0 if userId missing
    },
  });


      } else {
        console.error("❌ No suitable attachments uploaded. Not navigating.");
        alert("Upload failed or no PDF/IMAGE attachments. Please try again.");
      }
    } catch (error) {
      console.error("❌ Print upload failed:", error);
      alert("Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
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
          destination: `/app/send/${conversationId}`,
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

  const fetchMessages = async (userId, shopId) => {
    try {
      const response = await axios.get(`${BASE_URL}/api/chat/messages`, {
        params: {
          userId: userId,
          shopId: shopId,
        },
        headers: getAuthHeader(), // ✅ Adding JWT token here
      });
      console.log("List of messages are:", response); // This should log the array of messages
setMessages(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Error fetching messages:", error);
    }
  };

  const handleClickOnChatCard = () => {
    setCurrentChat(true);
  };

  const handleShowProfile = () => {
    showProfile ? setShowProfile(false) : setShowProfile(true);
  };

  return (
    <div className="relative ">
      <div className=" h-[100vh] w-full py-14 bg-[#0088CC] ">
        {/*  back top green lable*/}
        {/*  left and Right container*/}
        <div className="flex bg-[#0088CC] h-[98.5vh] w-[99vw] absolute top-1  left-2 rounded-2xl  ">
          <div className="left w-[5%] bg-blue-100 h-full rounded-2xl mr-1 flex flex-col items-center justify-center relative py-4 shadow-lg">
            

         {/* left vertical bar  with >3 icons chat ,printers ,Orders,billing */}
           <div className="flex flex-col gap-8 mb-[38vh]">
              {/* chat   section*/}
              <div
                className="flex flex-col items-center cursor-pointer"
                onClick={() => setSelected("Chat")}
              >
                <AiOutlineMessage
                  className={`text-3xl cursor-pointer shadow-md transition-all duration-300 ${
                    selected === "Chat"
                      ? "text-blue-600 scale-110"
                      : "text-gray-700 hover:text-blue-600 hover:scale-110"
                  }`}
                  title="Chat"
                />
                <p
                  className={`text-xs font-semibold shadow-sm ${
                    selected === "Chat" ? "text-blue-600" : "text-gray-800"
                  }`}
                >
                  Chat
                </p>
              </div>

              {/* printer   section*/}
              <div
                className="flex flex-col items-center cursor-pointer"
                onClick={() => setSelected("Printers")}
              >
                <MdDevices
                  className={`text-3xl cursor-pointer shadow-md transition-all duration-300 ${
                    selected === "Printers"
                      ? "text-blue-600 scale-110"
                      : "text-gray-700 hover:text-blue-600 hover:scale-110"
                  }`}
                  title="Printers Details"
                />
                <p
                  className={`text-xs font-semibold shadow-sm ${
                    selected === "Printers" ? "text-blue-600" : "text-gray-800"
                  }`}
                >
                  Printers
                </p>
              </div>
             {/* order  section*/}
              <div
                className="flex flex-col items-center cursor-pointer"
                onClick={() => setSelected("Orders")}
              >
                <MdPrint
                  className={`text-3xl cursor-pointer shadow-md transition-all duration-300 ${
                    selected === "Orders"
                      ? "text-blue-600 scale-110"
                      : "text-gray-700 hover:text-blue-600 hover:scale-110"
                  }`}
                  title="Print Status"
                />
                <p
                  className={`text-xs font-semibold shadow-sm ${
                    selected === "Orders" ? "text-blue-600" : "text-gray-800"
                  }`}
                >
                  Orders
                </p>
              </div>

               {/* Billing   section*/}
              <div
                className="flex flex-col items-center cursor-pointer"
                onClick={() => setSelected("Billing")}
              >
                <MdReceipt
                  className={`text-3xl cursor-pointer shadow-md transition-all duration-300 ${
                    selected === "Billing"
                      ? "text-blue-600 scale-110"
                      : "text-gray-700 hover:text-blue-600 hover:scale-110"
                  }`}
                  title="Billing"
                />
                <p
                  className={`text-xs font-semibold shadow-sm ${
                    selected === "Billing" ? "text-blue-600" : "text-gray-800"
                  }`}
                >
                  Billing
                </p>
              </div>
           {/* Profile section */}
<div
  className="flex flex-col items-center cursor-pointer"
                        onClick={handleShowProfile}
>
  <MdPerson
    className={`text-3xl cursor-pointer shadow-md transition-all duration-300 ${
      selected === "Profile"
        ? "text-blue-600 scale-110"
        : "text-gray-700 hover:text-blue-600 hover:scale-110"
    }`}
    title="Profile"
  />
  <p
    className={`text-xs font-semibold shadow-sm ${
      selected === "Profile" ? "text-blue-600" : "text-gray-800"
    }`}
  >
    Profile
  </p>
</div>

            </div>
          </div>



          {/*  Middle  full with charcard section*/}
          {!showProfile ? (
            <div className="left w-[27%] bg-blue-100 h-full rounded-2xl mr-1 cursor-pointer">
              <div className="w-full bg-white rounded-t-2xl">
                <div
                  className="flex justify-between items-center p-3"
                 
                >
             <div className="flex items-center space-x-3">
  {/* Profile Image with Online/Offline dot */}
  <div className="relative">
    <img
      className="rounded-2xl w-10 h-10 border-2 border-blue-200 cursor-pointer"
      src={shop.profile_pic ? `${BASE_URL}${shop.profile_pic}` : profileIcon2}
      alt="Shop Profile"
    />
    <span
      className={`absolute bottom-0 right-1 w-3 h-3 rounded-full border-2 border-white ${
        shop.online ? "bg-green-500" : "bg-red-500"
      }`}
    ></span>
  </div>

  {/* Shop Name and Last Seen */}
  <div className="flex flex-col">
    <p className="font-semibold text-sm">{shop ? shop.shopName : "username"}</p>
    <p className="text-xs text-gray-500">
      {shop.online
        ? "Active now"
        : shop.lastSeen
        ? `Last seen: ${new Date(shop.lastSeen).toLocaleString()}`
        : "Offline"}
    </p>
  </div>
</div>

                  {/* <div className="space-x-3 text-2xl flex">
                    <TbCircleDashed />
                    <BiCommentDetail />
                  </div> */}
                </div>

                <div className="relative flex justify-center items-center bg-blue-100 py-4 px-3">
                  <input
                    type="text"
                    className="py-2 outline-none border-none bg-white pl-10 pr-5 rounded-full w-[90%] text-sm shadow-sm placeholder-gray-500"
                    placeholder="Search by number or name"
                    onChange={(e) => setQuery(e.target.value)}
                    value={query}
                  />
                  <AiOutlineSearch className="left-10 top-7 absolute" />
                </div>

                <div className="bg-blue-100 overflow-y-scroll h-[70vh] ">
                  <div onClick={handleClickOnChatCard}>
                    <ShopChatCard
                      shop={shop}
                      onSelectUser={handleSelectUser}
                      userSInChatcardList={userSInChatcardList}
                      query={query}
                      latestMessage={latestMessage}
                        unreadCounts={unreadCounts}   //  send here

                    />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="left w-[27%] bg-blue-100 h-full rounded-2xl mr-1 cursor-pointer">
              {/* Back Button */}
             

              {/* ShopProfile Component */}
              <ShopProfile shop={shop} handleShowProfile={handleShowProfile}  />
            </div>
          )}

          {/*  Right default chat section*/}
          {selected === "Chat" && !currentChat && (
            <div className="w-[70%] h-full relative bg-blue-200 rounded-xl overflow-hidden">
              <img
                src={printImg}
                className="w-full h-full flex item-center justify-center rounded-xl"
              />
              <div className="absolute inset-0 flex flex-col justify-center items-center text-center">
                <h1 className="text-lg font-bold">Welcome to XPOINT</h1>
                <p className="mt-2">Need to Print? USE ME</p>
              </div>
            </div>
          )}

          {/*  Right Chat section*/}
          {selected === "Chat" && currentChat && (
            <div className="w-[70%] relative  bg-blue-100 rounded-2xl ">
              <div className="header absolute top-0 w-full bg-[#f0f2f5] rounded-t-2xl">
                <div className="flex justify-between ">
                  <div className="py-3 space-x-4 flex item-center px-3">
                    <img className="w-10 h-10 rounded-2xl" src={fest} alt="" />

                    <p>{selectedUser && selectedUser.name}</p>
                  </div>
              <div className="py-3 space-x-4 flex items-center px-16">
  
  {showCheckboxes && (<button className="bg-blue-300 text-black px-4 py-2 rounded hover:bg-blue-400" 
  
    onClick={()=>{setShowCheckboxes(false)}}>
    Cancel
  </button>)}
</div>

                </div>
              </div>
              {/* message card start */}
              {/* message card start */}
              <div className="  px-10 h-[85vh] overflow-y-scroll flex flex-col-reverse">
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
                        className="absolute bg-blue-500 top-[80vh] right-[4.5%] w-20 h-10 rounded-2xl flex items-center justify-center cursor-pointer shadow-md hover:bg-blue-600 transition-colors z-50"
                        onClick={async () => {
                          if (isUploading) {
                            console.log(
                              "Upload still in progress. Please wait."
                            );
                            return;
                          }

                          try {
                            console.log(
                              "Starting print upload and navigation..."
                            );
                            await handlePrintUploadAndNavigate(); // ← Call the new function here
                            console.log("Print upload finished and navigated.");
                          } catch (error) {
                            console.error("Print upload failed:", error);
                          }
                        }}
                      >
                        <button
                          className="text-white text-[0.75rem]"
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
                              ? "flex-row-reverse"
                              : "flex-row"
                          }`}
                        >
                          {/* Message card */}
                          <MessageCard
                            isReqUserMessage={message.senderType === "USER"}
                            message={message}
                            handlePrintCheckBox={() =>
                              handlePrintCheckBox(message.attachment)
                            } // Pass attachment to the handler
                          />

                          {/* Checkbox */}
                          {showCheckboxes &&
                            (message.messageType === "PDF" ||
                              message.messageType === "IMAGE") && (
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

              {/* message card end */}

              {showCheckboxes && (
                <div
                  className="absolute bg-blue-500 top-[74vh] right-[18vh] w-20 h-10 rounded-2xl flex items-center justify-center cursor-pointer shadow-md hover:bg-blue-600   transition-colors z-50"
                  onClick={handlePrintClick}
                >
                  <button className="text-white text-[0.75rem] ">PRINT</button>
                </div>
              )}

              {/*  Right footer chat typing section*/}
              <div className="footer bg-blue-100 absolute   bottom-0 w-full py-3 text-2xl rounded-b-2xl">
                <div className="flex justify-between items-center px-8 relative ">
                  {/* <div className="bg-blue-400 w-11 h-11 rounded-2xl flex items-center justify-center ">
                    <BsEmojiSmile
                      className="cursor-pointer text-white hover:text-gray-800 transition-colors  "
                      onClick={() =>
                        document.getElementById("fileInput").click()
                      } // Trigger file input click
                    />
                  </div> */}

                  {/* File Attachment */}
                  {/* File Attachment */}
                  {/* <input
                    type="file"
                    id="fileInput"
                    style={{ display: "none" }}
                    onChange={handleFileChange}
                    multiple // Allow multiple files to be selected
                  />
                  <div className="bg-blue-400 w-11 h-11 rounded-2xl ml-4  flex items-center justify-center cursor-pointer hover:bg-blue-500 transition-colors">
                    <FiPlus
                      className="text-white text-2xl hover:text-gray-800 transition-colors"
                      onClick={() =>
                        document.getElementById("fileInput").click()
                      }
                    />
                  </div> */}

                  {/* <div className="bg-blue-400 w-11 h-11 rounded-2xl flex items-center justify-center ">
                    <BsMicFill className="cursor-pointer text-white hover:text-gray-800 transition-colors " />
                  </div> */}
                  <input
                    type="text"
                    className="py-3 ml-16 outline-none border-none bg-white pl-6 pr-10 rounded-2xl w-[80%]  text-sm shadow-sm placeholder-gray-500 focus:outline-[#0088CE]"
                    placeholder="Type message"
                    value={content}
                    onKeyPress={(e) => {
                      if (e.key === "Enter" && content.trim() !== "") {
                        handleSendMessage(); // Correctly call the function
                        setContent("");
                      }
                    }}
                    onChange={(e) => setContent(e.target.value)}
                  />

                  <div
                    className="bg-blue-500 w-12 h-12 rounded-2xl flex items-center justify-center mr-14 cursor-pointer shadow-md hover:bg-blue-600 transition-colors"
                    onClick={() => {
                      setAllowFilePreviewPrint(true);

                      if (files.length > 0) {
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



          {selected === "Printers" && <PrintersList shopId={shop.shopId} />}
          {selected === "Orders" && <OrderSection   shopId={shop.shopId}/>}

          {selected === "Billing" && <BillStatus   shopId={shop.shopId} />}
        </div>
 
{!pricesUpdated && (
  <PriceUpdateCard 
  fromHomePage={true}
    shopId={shop.shopId} 
    onSubmitSuccess={(updatedShop) => handlePriceUpdateSuccess(updatedShop)} 
  />
)}



      </div>
    </div>
  );
};

export default ShopHomePage;
