import React, { useEffect, useState } from "react";
import profileIcon from "../Images/profileIcon.webp";
import { BASE_URL } from "../../IPConfig";

const ShopChatCard = ({ onSelectUser, userSInChatcardList, shop, query, unreadCounts }) => {
  // Search Filter (by name or contact number or userId)
  const filteredUsers = userSInChatcardList.filter(
    (entry) =>
      entry.user.name.toLowerCase().includes(query.toLowerCase()) ||
      entry.user.contactNo.includes(query) ||
      entry.user.userId.toString().includes(query) // ✅ search by userId
  );

  // Extract and format time (hh:mm AM/PM)
  const extractTime = (isoTimestamp) => {
    if (!isoTimestamp) return "";
    try {
      const date = new Date(isoTimestamp);
      let hours = date.getHours();
      const minutes = date.getMinutes().toString().padStart(2, "0");
      const period = hours >= 12 ? "PM" : "AM";
      hours = hours % 12 || 12;
      return `${hours}:${minutes} ${period}`;
    } catch (error) {
      console.error("Error formatting timestamp:", error);
      return "";
    }
  };

  const truncateText = (text, maxLength) => {
    return text?.length > maxLength ? text.substring(0, maxLength) + "..." : text;
  };

  return (
    <div>
      {filteredUsers.length === 0 ? (
        <p className="text-gray-500 text-center py-4">No chats available</p>
      ) : (
        filteredUsers.map(({ user, latestMessage }) => (
          <div
            key={user.userId}
            className="flex items-center justify-between py-2 px-3 border border-gray-200 rounded-md hover:bg-blue-100 cursor-pointer transition"
            onClick={() => onSelectUser(user)}
          >
            {/* Profile Picture */}
            <img
              className="h-11 w-11 border rounded-full"
              src={user.profilePic ? `${BASE_URL}/${user.profilePic}` : profileIcon}
              alt="Profile"
            />

            {/* User Info */}
            <div className="flex-1 ml-3">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-gray-500 truncate w-48">
                {latestMessage?.messageText
                  ? truncateText(latestMessage.messageText, 25)
                  : latestMessage?.attachment?.fileName
                  ? truncateText(latestMessage.attachment.fileName, 25)
                  : "No messages yet"}
              </p>
            </div>

            {/* Right Section: Time + Unread Badge */}
            <div className="flex flex-col items-end">
              

              {/*  Unread Badge */}
              {unreadCounts?.[user.userId] > 0 && (
                <span className="mt-1 bg-blue-500 text-white text-xs px-2 py-0.5 rounded-full">
                  {unreadCounts[user.userId]}
                </span>
              )}

              <p className="text-xs text-gray-500">
                {extractTime(latestMessage?.sentAt)}
              </p>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default ShopChatCard;
