import React, { useState,useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { GoogleMap, useLoadScript, Autocomplete } from "@react-google-maps/api";
import { BASE_URL } from "../../IPConfig";

const libraries = ["places"];

const ShopRegistration = () => {
  const [formData, setFormData] = useState({
    shopName: "",
    ownerName: "",
    email: "",
    contactInfo: "",
    location: "",
    latitude: "",
    longitude: "",
    profilePic: null,
  });
  const [message, setMessage] = useState("");
  const [autocomplete, setAutocomplete] = useState(null);
  const navigate = useNavigate();
  //otp state variables
const [otpSent, setOtpSent] = useState(false);
const [otp, setOtp] = useState('');
const [contactVerified, setContactVerified] = useState(false);
const [otpMode, setOtpMode] = useState(false);
  const [timer, setTimer] = useState(0); // countdown in seconds

const [errors, setErrors] = useState({});

  const { isLoaded } = useLoadScript({
    googleMapsApiKey: "AIzaSyCn_1T2u6vzgfvEzfoNZyidFdzPjCPwhdI", // Replace with your Google Maps API key
    libraries,
  });


const handleSendOtp = async () => {
  // Remove all non-digits
  const cleanedNumber = formData.contactInfo.replace(/\D/g, '');

  if (cleanedNumber.length !== 10) {
    setErrors((prev) => ({
      ...prev,
      contactInfo: "Mobile number must be exactly 10 digits."
    }));
    return;
  }
  setOtpSent(true);
  setTimer(120); // start 120 sec countdown
  setOtpMode(true);
  try {
    setErrors({});
    await axios.post(`${BASE_URL}/api/otp/sendOtp`, null, {
      params: { mobileNumber: cleanedNumber }
    });
  
    setMessage("OTP sent successfully!");
  } catch (error) {
    setMessage("Failed to send OTP. Try again.");
  }
};



  // Timer countdown effect
  useEffect(() => {
    if (timer <= 0) return;

    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [timer]);

const handleVerifyOtp = async () => {
  try {
    const response = await axios.post(`${BASE_URL}/api/otp/verifyOtp`, null, {
      params: {
        mobileNumber: formData.contactInfo,
        otp: otp
      }
    });

    if (response.data === "success") {
      setContactVerified(true);
      setMessage("Mobile number verified!");
    } else {
      setMessage("Invalid OTP. Please try again.");
    }
  } catch (error) {
    setMessage("Error verifying OTP. Please try again.");
  }
};


const handleCancelOtp = () => {
   setOtpSent(false);
  setOtpMode(false);
      setMessage("");

  setOtp("");
  setFormData((prev) => ({ ...prev, contactInfo: "" }));
  setErrors({});
};

  const handlePlaceSelect = () => {
    const place = autocomplete.getPlace();
    const location = place.formatted_address;
    const latitude = place.geometry.location.lat();
    const longitude = place.geometry.location.lng();

    setFormData((prevData) => ({
      ...prevData,
      location,
      latitude,
      longitude,
    }));
  };

  const handleLoad = (autocompleteInstance) => {
    setAutocomplete(autocompleteInstance);
  };

const handleChange = (e) => {
  const { name, value } = e.target;

  if (name === "contactInfo") {
    // allow only digits, max 10
    const sanitized = value.replace(/\D/g, "").slice(0, 10);
    setFormData((prev) => ({ ...prev, [name]: sanitized }));
  } else {
    setFormData((prev) => ({ ...prev, [name]: value }));
  }
};



const handleSubmit = async (e) => {
  e.preventDefault();

  // ✅ Local validation
  let newErrors = {};
  if (!formData.shopName?.trim()) newErrors.shopName = "Shop Name cannot be empty";
  if (!formData.ownerName?.trim()) newErrors.ownerName = "Owner Name cannot be empty";
  if (!formData.contactInfo?.trim()) newErrors.contactInfo = "Contact Info cannot be empty";
  if (!contactVerified) newErrors.contactInfo = "Contact must be verified";
  if (!formData.location?.trim()) newErrors.location = "Location cannot be empty";
if (!formData.profilePic) newErrors.profilePic = "Profile picture is required";

  if (Object.keys(newErrors).length > 0) {
    setErrors(newErrors);
    return;
  }

  // ✅ Clear old errors
  setErrors({});
  setMessage("");

  // ✅ Prepare form data for axios
  const formDataToSend = new FormData();
  formDataToSend.append("shopName", formData.shopName);
  formDataToSend.append("ownerName", formData.ownerName);
  formDataToSend.append("email", formData.email);
  formDataToSend.append("contactInfo", formData.contactInfo);
  formDataToSend.append("location", formData.location);
  formDataToSend.append("latitude", formData.latitude);
  formDataToSend.append("longitude", formData.longitude);
formDataToSend.append("profilePic", formData.profilePic);

  try {
    // ✅ Call backend
    const response = await axios.post(`${BASE_URL}/api/shops/addShop`, formDataToSend, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });

    const { shop, token } = response.data;

    // ✅ Store in local storage
    localStorage.setItem("jwtToken", token);
    localStorage.setItem("shopData", JSON.stringify(shop));

    // ✅ Navigate to shop home
    navigate('/shopHome', { state: { data: shop } });

    setMessage("");
  } catch (error) {
    console.error("Registration error:", error);
    setMessage(error.response?.data || "Failed to register shop. Please try again.");
  }
};



  if (!isLoaded) return <div>Loading...</div>;

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#0088CC]">
     <div className="bg-white rounded-[30px] shadow-lg p-5 w-[600px] flex flex-col items-center">
  {/* Title */}
  <h2 className="text-xl font-bold text-center text-white bg-gradient-to-r from-[#0088cc] to-[#005f99] rounded-xl px-4 py-1 shadow-md">
    Shop Registration
  </h2>

  <form onSubmit={handleSubmit} className="w-full">
    {/* Form Fields in Two Columns */}
    <div className="grid grid-cols-2 gap-4">
      {[
        { label: "Shop Name", name: "shopName" },
        { label: "Owner Name", name: "ownerName" },
        { label: "Email", name: "email", type: "email" },
      ].map(({ label, name, type = "text" }) => (
        <div key={name}>
          <label className="block text-sm font-medium mb-1 text-gray-700">
            {label}: {name !== "email" && <span className="text-red-500">*</span>}
          </label>
          <input
            type={type}
            name={name}
            value={formData[name]}
            onChange={handleChange}
            className="w-full p-1 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0088CC] shadow-md transition-all duration-200"
          />
          {errors[name] && (
            <p className="text-red-500 text-xs mt-1">{errors[name]}</p>
          )}
        </div>
      ))}

      {/* Contact Info */}
 {/* Contact Info */}
  <div>
      <label className="block text-sm font-medium mb-1 text-gray-700">
        Contact Info: <span className="text-red-500">*</span>
      </label>

      <div className="relative">
        <input
          type="text"
          name="contactInfo"
          value={formData.contactInfo}
          onChange={(e) => {
            const cleaned = e.target.value.replace(/\D/g, "").slice(0, 10);
            setFormData((prev) => ({ ...prev, contactInfo: cleaned }));
            setErrors((prev) => ({ ...prev, contactInfo: "" }));
          }}
          disabled={contactVerified}
          className={`w-full pr-[90px] p-1 border rounded-xl shadow-md transition-all duration-200 focus:outline-none focus:ring-2 ${
            contactVerified
              ? "bg-green-100 border-green-400"
              : "border-gray-300 focus:ring-[#0088CC]"
          }`}
        />

        {contactVerified ? (
          <span className="absolute inset-y-1 right-3 flex items-center text-green-600 text-xl">
            ✅
          </span>
        ) : otpMode ? (
          <div className="absolute inset-y-1 right-2 flex gap-1 items-center">
            {timer > 0 ? (
              <span className="text-xs text-gray-600">{timer}s</span>
            ) : (
              <button
                type="button"
                onClick={handleSendOtp}
                className="text-[12px] px-2 bg-[#0088CC] text-white rounded-lg shadow hover:bg-[#0077B6]"
              >
                Resend
              </button>
            )}
            <button
              type="button"
              onClick={handleCancelOtp}
              className="text-[12px] px-2 bg-red-500 text-white rounded-lg shadow hover:bg-red-600"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleSendOtp}
            className="absolute inset-y-1 right-2 text-[10px] px-1 bg-[#0088CC] text-white rounded-lg shadow hover:bg-[#0077B6]"
          >
            Send OTP
          </button>
        )}
      </div>

      {errors.contactInfo && (
        <p className="text-red-500 text-xs mt-1">{errors.contactInfo}</p>
      )}

      {/* OTP input only when timer running */}
      {otpSent && !contactVerified && timer > 0 && (
        <div className="mt-2">
          <label className="block text-sm mb-1 text-gray-700">Enter OTP:</label>
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                className="flex-1 p-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0088CC]"
                maxLength={6}
              />
              <button
                type="button"
                onClick={handleVerifyOtp}
                className="px-3 py-2 text-sm bg-green-600 text-white rounded-xl shadow hover:bg-green-700"
              >
                Verify
              </button>
            </div>
          </div>

          {errors.otp && (
            <p className="text-red-500 text-xs mt-1">{errors.otp}</p>
          )}
        </div>
      )}
    </div>

    </div>

    {/* Address Autocomplete */}
    <div className="mt-4">
      <label className="block text-sm font-medium mb-1 text-gray-700">
        Location: <span className="text-red-500">*</span>
      </label>
      <Autocomplete onLoad={handleLoad} onPlaceChanged={handlePlaceSelect}>
        <input
          type="text"
          name="location"
          value={formData.location}
          onChange={handleChange}
          className="w-full p-1 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0088CC] shadow-md transition-all duration-200"
          placeholder="Enter shop address"
        />
      </Autocomplete>
      {errors.location && (
        <p className="text-red-500 text-xs mt-1">{errors.location}</p>
      )}
    </div>

    {/* File Input */}
    <div className="mt-4">
      <label className="block text-sm font-medium mb-1 text-gray-700">
        Profile Picture:
      </label>
      <input
  type="file"
  name="profilePic"
  accept="image/*"
  onChange={(e) =>
    setFormData({ ...formData, profilePic: e.target.files[0] })
  }
/>

    </div>

    {/* Register and Sign In Buttons */}
    <div className="mt-4">
      <button
        type="submit"
        className="w-full bg-gradient-to-r from-[#007bb5] to-[#005f99] text-white py-1 rounded-lg shadow-md hover:from-[#005f99] hover:to-[#003f66] transition-all duration-200 transform hover:scale-105 mb-2"
      >
        Register Shop
      </button>

      <button
        type="button"
        onClick={() => navigate("/")}
        className="w-full bg-gradient-to-r from-[#007bb5] to-[#005f99] text-white py-1 rounded-lg shadow-md hover:from-[#005f99] hover:to-[#003f66] transition-all duration-200 transform hover:scale-105"
      >
        Go to Sign In!
      </button>
    </div>
  </form>

  {message && (
    <p
      className={`text-center mt-4 ${
        message.includes("successfully") ? "text-green-500" : "text-red-500"
      }`}
    >
      {message}
    </p>
  )}
</div>

    </div>
  );
};

export default ShopRegistration;
