import {
  Avatar,
  Button,
  List,
  ListItem,
  ListItemText,
  TextField,
  Typography,
} from "@mui/material";
import { Stomp } from "@stomp/stompjs";
import React, { useEffect, useState } from "react";
import SockJS from "sockjs-client";

const WebCheck = () => {
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [nickName, setNickName] = useState("");
  const [stompClient, setStompClient] = useState(null);

  useEffect(() => {
    const socket = new SockJS(`${BASE_URL}/ws`);
    const client = Stomp.over(socket);

    client.connect(
      {},
      (frame) => {
        console.log("Connected: " + frame); // Confirm connection
        client.subscribe("/topic/messages", (message) => {
          const receivedMessage = JSON.parse(message.body);
          console.log("Received message:", receivedMessage); // Log received message
          setMessages((prevMessages) => [...prevMessages, receivedMessage]);
        });
      },
      (error) => {
        console.error("Connection error:", error); // Handle connection error
      }
    );

    setStompClient(client);

    return () => {
      client.disconnect();
    };
  }, []);

  const handleNickNameChange = (e) => {
    console.log("handlenickname:",e.target.value)
    setNickName(e.target.value);
  };

  const handleMessageChange = (e) => {
    console.log("handlemessage:",e.target.value)

    setMessage(e.target.value);
  };

  const sendMessage = () => {
    if (message.trim()) {
      const chatMessage = {
        nickName:nickName,
        content: message,
      };
      console.log("Sending message:", chatMessage); // Log message being sent
      console.log("My name is sheela ", messages);
      console.log("the client is:", stompClient);
      stompClient.send("/app/chat", {}, JSON.stringify(chatMessage));
      setMessage(""); // Reset message input field
    }
  };

  return (
    <div>
      <List>
        {}
        {messages.map((msg, index) => (
          <ListItem key={index}>
            <Avatar>{msg.nickName ? msg.nickName.charAt(0) : "?"}</Avatar>
            <ListItemText
              primary={
                <Typography variant="subtitle1" gutterBottom>
                  {msg.nickName}
                </Typography>
              }
              secondary={msg.content}
            />
          </ListItem>
        ))}
      </List>

      <div style={{ display: "flex", alignItems: "center" }}>
        <TextField
          id="nickname"
          label="Nickname"
          variant="standard"
          value={nickName}
          onChange={handleNickNameChange} // Add onChange handler
        />
        <TextField
          id="message"
          label="Message"
          variant="standard"
          value={message}
          onChange={handleMessageChange} // Add onChange handler
        />
        <Button
          variant="contained"
          onClick={sendMessage}
          disabled={!message.trim()}
        >
          Send
        </Button>
      </div>
    </div>
  );
};

export default WebCheck;
