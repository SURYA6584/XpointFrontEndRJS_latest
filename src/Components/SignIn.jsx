import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {BASE_URL} from '../../IPConfig';

const SignIn = () => {
  const [contactNo, setContactNo] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [userType, setUserType] = useState("user"); // "user" or "shop"
  const navigate = useNavigate();

  const handleSignIn = async () => {
    try {
      // Dynamically set URL based on user type
      const endpoint = userType === "user" 
        ? `${BASE_URL}/api/users/checkUser` 
        : `${BASE_URL}/api/shops/getShopByContactNo`;

      const response = await axios.get(endpoint, {
        params: { contactNo }
      });

      if (response.data) {
        // Navigate based on user type
        navigate(userType === "user" ? "/userhome" : "/shopHome", { state: { data: response.data } });
        setErrorMessage("");
      }
    } catch (error) {
      setErrorMessage(`${userType === "user" ? "User" : "Shop"} not found or an error occurred`);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#0088CC]">
      <div className="bg-white rounded-[30px] shadow-lg p-8 w-96 flex flex-col items-center">
        
        {/* Toggle buttons to switch between User and Shop views */}
        <div className="flex flex-row gap-4 mb-6">
          <button
            onClick={() => setUserType("user")}
            className={`py-2.5 px-6 rounded-[15px] shadow-md transition-all duration-200 ${userType === "user" ? "bg-[#0088CC] text-white hover:bg-[#007bb5] hover:shadow-lg" : "bg-gray-200 text-gray-700 hover:bg-gray-300 hover:shadow-lg"}`}
            >
            User
          </button>
          <button
            onClick={() => setUserType("shop")}
            className={`py-2.5  px-6 rounded-[15px] shadow-md transition-all duration-200 ${userType === "shop" ? "bg-[#0088CC] text-white hover:bg-[#007bb5] hover:shadow-lg" : "bg-gray-200 text-gray-700 hover:bg-gray-300 hover:shadow-lg"}`}
            >
            Shop
          </button>
        </div>

        {/* Title that changes based on userType */}
        <h2 className={`text-2xl w-full font-bold text-center mb-6 text-white bg-gradient-to-r from-[#0088cc] to-[#005f99] rounded-2xl px-4 py-2 shadow-md`}>
  {userType === "user" ? "User Sign In" : "Shop Sign In"}
</h2>


        {/* Input for contact number */}
        <input
          type="text"
          placeholder="Enter contact number"
          value={contactNo}
          onChange={(e) => setContactNo(e.target.value)}
          className="w-full p-3 border border-gray-300 rounded-xl mb-4 focus:outline-none focus:ring-2 focus:ring- text-center shadow-md transition-all duration-200"
        />

        {/* Sign In button */}
<button
  onClick={handleSignIn}
  className="w-full bg-gradient-to-r from-[#007bb5] to-[#005f99] text-white py-2 rounded-lg shadow-md hover:from-[#005f99] hover:to-[#003f66] transition-all duration-200 transform hover:scale-105"
>
  Sign In
</button>

        {/* Register button with conditional navigation */}
        <button
  onClick={() => navigate(userType === "user" ? "/userregister" : "/shopregister")}
  className="w-full bg-gradient-to-r from-[#007bb5] to-[#005f99] text-white py-2 rounded-lg shadow-md hover:from-[#005f99] hover:to-[#003f66] transition-all duration-200 transform hover:scale-105 mt-3"
>
  {userType === "user" ? "New User! Register" : "New Shop! Register"}
</button>

        {/* Error message display */}
        {errorMessage && (
          <p className="text-red-500 text-center mt-4">{errorMessage}</p>
        )}
      </div>
    </div>
  );
};

export default SignIn;
