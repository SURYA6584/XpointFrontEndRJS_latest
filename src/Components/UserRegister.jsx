import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { BASE_URL } from "../../IPConfig";
import { getAuthHeader } from "../Services/JWTAuth";

const UserRegistration = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    contactNo: "",
    address: "",
    profilePic: "",
  });
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(
        `${BASE_URL}/api/users/addUser`,
        {
          ...formData,
          name: formData.name || null,
          email: formData.email || null,
          address: formData.address || null,
          profilePic: formData.profilePic || null,
        },{headers:getAuthHeader()}
      );
      setMessage("User registered successfully!");
      setFormData({
        name: "",
        email: "",
        contactNo: "",
        address: "",
        profilePic: "",
      });
    } catch (error) {
      setMessage("Error registering user, please try again.");
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#0088CC]">
      <div className="bg-white rounded-[30px] shadow-lg p-8 w-96 flex flex-col items-center">
        <h2 className="text-xl font-bold text-center mb-2 text-white bg-gradient-to-r from-[#0088cc] to-[#005f99] rounded-xl px-4 py-1 shadow-md">
          User Registration
        </h2>
        <form onSubmit={handleSubmit} className="w-full">
          {/* Form Fields */}
          {[
            { label: "Name", name: "name" },
            { label: "Email", name: "email", type: "email" },
            { label: "Contact No", name: "contactNo" },
            { label: "Address", name: "address" },
            { label: "Profile Picture URL", name: "profilePic" },
          ].map(({ label, name, type = "text" }) => (
            <div key={name} className="mb-4">
              <label className="block text-sm font-medium mb-1 text-gray-700">
                {label}:
              </label>
              <input
                type={type}
                name={name}
                value={formData[name]}
                onChange={handleChange}
  className="w-full p-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0088CC] shadow-lg transition-all duration-200 bg-gray-50 placeholder-gray-500  hover:shadow-xl focus:shadow-xl"
              />
            </div>
          ))}
          
          {/* Register Button */}
          <button
            type="submit"
            className="w-full bg-gradient-to-r from-[#007bb5] to-[#005f99] text-white py-2 rounded-lg shadow-md hover:from-[#005f99] hover:to-[#003f66] transition-all duration-200 transform hover:scale-105 mb-2"
          >
            Register
          </button>

          {/* Navigate to Sign In Button */}
          <button
            type="button"
            onClick={() => navigate("/")}
            className="w-full bg-gradient-to-r from-[#007bb5] to-[#005f99] text-white py-2 rounded-lg shadow-md hover:from-[#005f99] hover:to-[#003f66] transition-all duration-200 transform hover:scale-105"
          >
            Go to Sign In!
          </button>
        </form>

        {/* Message Display */}
        {message && (
          <p className={`text-center mt-4 ${message.includes("successfully") ? "text-green-500" : "text-red-500"}`}>
            {message}
          </p>
        )}
      </div>
    </div>
  );
};

export default UserRegistration;
