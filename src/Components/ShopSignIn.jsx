import React, { useState ,useEffect} from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {BASE_URL} from '../../IPConfig';

const ShopSignIn = () => {

  const navigate = useNavigate();


  const [errorMessage, setErrorMessage] = useState("");
const [contactNo, setContactNo] = useState("");
const [otp, setOtp] = useState("");
const [otpSent, setOtpSent] = useState(false);
const [message, setMessage] = useState("");
const [loading, setIsLoading] = useState(false);
const token = localStorage.getItem("jwtToken");
const shopData = JSON.parse(localStorage.getItem("shopData"));

useEffect(() => {
  

  // Clear generic keys ,this are present in shopHomePage.jsx
localStorage.removeItem("conversationId");
localStorage.removeItem("senderId");
sessionStorage.removeItem("currentChat");

}, []);




const handleSendOtp = async () => {
  const cleaned = contactNo.replace(/\D/g, '');
  if (cleaned.length !== 10) {
    setMessage("Mobile number must be exactly 10 digits.");
    return;
  }
    if (!/^[6-9]\d{9}$/.test(cleaned)) {
    setMessage("Invalid Indian mobile number.");
    return;
  }

  setIsLoading(true);
  try {
    // 1️⃣ Call getShopByContactNo to check shop existence & get token
    const response = await axios.post(`${BASE_URL}/api/shops/getShopByContactNo`, null, {
      params: { contactNo: cleaned, otp: "dummy" }  // you can pass a dummy OTP if not used yet
    });

    const { shop, token } = response.data;
   console.log("Shop data:", shop );
      console.log("token data:", token );

    // ✅ Save data locally
    localStorage.setItem("jwtToken", token);
    localStorage.setItem("shopData", JSON.stringify(shop));

    //  Move to OTP step
    setOtpSent(true);

    // 2️⃣ Now send OTP (parallel, non-blocking)
    axios.post(`${BASE_URL}/api/otp/send`, null, {
      params: { mobileNumber: cleaned }
    }).catch(err => console.log('Sending OTP failed', err));

    setMessage("OTP sent");
  } catch (error) {
    // If shop not found → show message
    if (error.response?.status === 400) {
      setMessage(error.response.data); // "Please register first..."
    } else {
      setMessage("Something went wrong. Try again.");
    }
  } finally {
    setIsLoading(false);
  }
};



const handleVerifyOtp = async () => {
  if (!otp || otp.length !== 6) {
    setMessage("Please enter a 6-digit OTP.");
    return;
  }

  setIsLoading(true);
  try {
    const cleaned = contactNo.replace(/\D/g, ''); // digits only

    const endpoint = `${BASE_URL}/api/otp/verify`;

    const response = await axios.post(endpoint, null, {
      params: { mobileNumber: cleaned, otp }
    });

    if (response.data === "success") {
      // Retrieve shop from localStorage
      const shop = JSON.parse(localStorage.getItem("shopData"));

      navigate("/shopHome", { state: { data: shop } });
      setMessage("");
    } else {
      setMessage("OTP verification failed.");
    }
  } catch (error) {
    console.error("Login error:", error);
    if (error.response?.status === 400) {
      setMessage("OTP verification failed.");
    } else {
      setMessage("Something went wrong. Try again.");
    }
  } finally {
    setIsLoading(false);
  }
};






return (
  <div className="flex items-center justify-center min-h-screen bg-[#0088CC]">
    <div className="bg-white rounded-[30px] shadow-lg p-8 w-96 flex flex-col items-center">

      {/* Toggle */}
      <div className="flex flex-row gap-4 mb-6">
        <button className="py-2.5 px-6 rounded-[15px] shadow-md transition-all duration-200 bg-[#0088CC] text-white hover:bg-[#007bb5] hover:shadow-lg">
          Shop
        </button>
      </div>

      {/* Title */}
      <h2 className="text-2xl w-full font-bold text-center mb-6 text-white bg-gradient-to-r from-[#0088cc] to-[#005f99] rounded-2xl px-4 py-2 shadow-md">
        Shop Sign In
      </h2>

      {/* Mobile Number Input */}
      <input
        type="text"
        placeholder="Enter contact number"
        value={contactNo}
        onChange={(e) =>
          setContactNo(
            e.target.value.replace(/\D/g, '').slice(0, 10)
          )
        }
        disabled={otpSent}
        className="w-full p-3 border border-gray-300 rounded-xl mb-4 focus:outline-none focus:ring-2 text-center shadow-md transition-all duration-200"
      />

      {!otpSent ? (
        <>
          <button
            onClick={handleSendOtp}
            className="w-full bg-gradient-to-r from-[#007bb5] to-[#005f99] text-white py-2 rounded-lg shadow-md hover:from-[#005f99] hover:to-[#003f66] transition-all duration-200 transform hover:scale-105"
          >
            Send OTP
          </button>
        </>
      ) : (
        <>
          {/* OTP input */}
          <input
            type="text"
            placeholder="Enter OTP"
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
            }
            className="w-full p-3 border border-gray-300 rounded-xl mb-4 focus:outline-none focus:ring-2 text-center shadow-md transition-all duration-200"
          />

          {/* Verify Button */}
          <button
            onClick={handleVerifyOtp}
            className="w-full bg-green-600 text-white py-2 rounded-lg shadow-md hover:bg-green-700 transition-all duration-200 transform hover:scale-105 mb-2"
          >
            Verify & Sign In
          </button>

          <div className="flex w-full gap-2">
            <button
              onClick={handleSendOtp}
              className="flex-1 bg-[#0088CC] text-white py-2 rounded-lg shadow-md hover:bg-[#007bb5] transition-all duration-200 transform hover:scale-105"
            >
              Resend
            </button>
            <button
              onClick={() => {
                setOtpSent(false);
                setOtp('');
                setContactNo('');
                setErrorMessage('');
                setMessage('');
              }}
              className="flex-1 bg-red-500 text-white py-2 rounded-lg shadow-md hover:bg-red-600 transition-all duration-200 transform hover:scale-105"
            >
              Cancel
            </button>
          </div>
        </>
      )}

      {/* New Shop Register Button */}
      {!otpSent && (
        <button
          onClick={() => navigate("/shopregister")}
          className="w-full bg-gradient-to-r from-[#007bb5] to-[#005f99] text-white py-2 rounded-lg shadow-md hover:from-[#005f99] hover:to-[#003f66] transition-all duration-200 transform hover:scale-105 mt-3"
        >
          New Shop! Register
        </button>
      )}

      {/* Error / Info Message */}
      {(errorMessage || message) && (
        <p className="text-center mt-4 text-red-500">{errorMessage || message}</p>
      )}
    </div>
  </div>
);

};

export default ShopSignIn;
