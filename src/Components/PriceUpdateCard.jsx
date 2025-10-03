import React, { useEffect, useState } from "react";
import axios from "axios";
import { getAuthHeader } from "../Services/JWTAuth";
import { BASE_URL } from "../../IPConfig";

const PriceUpdateCard = ({ shopId, onSubmitSuccess ,fromHomePage}) => {
  const [showCard, setShowCard] = useState(false);
  const [formData, setFormData] = useState({
    priceUpTo10PagesFrontBack: "",
    priceUpTo10PagesSingleSide: "",
    priceAbove10PagesFrontBack: "",
    priceAbove10PagesSingleSide: "",
    thresholdPages: 10
  });

  const [errors, setErrors] = useState({});

useEffect(() => {
  if (fromHomePage) {
    // ✅ Show only once until next login
    const alreadyShown = localStorage.getItem("priceCardShown");
    if (!alreadyShown) {
      const timer = setTimeout(() => {
        setShowCard(true);
        localStorage.setItem("priceCardShown", "true");
      }, 3000);
      return () => clearTimeout(timer);
    }
  } else {
    // ✅ Always show immediately when NOT fromHomePage
    setShowCard(true);
  }
}, [fromHomePage]);


  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });

    if (parseFloat(value) < 10) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validate = () => {
    let valid = true;
    let newErrors = {};

    ["priceUpTo10PagesFrontBack", "priceUpTo10PagesSingleSide", "priceAbove10PagesFrontBack", "priceAbove10PagesSingleSide"].forEach((key) => {
      const val = parseFloat(formData[key]);
      if (isNaN(val) || val >= 10 || val < 0) {
        newErrors[key] = "Value must be between 0 and 10";
        valid = false;
      }
    });

    setErrors(newErrors);
    return valid;
  };

const handleSubmit = async (e) => {
  e.preventDefault();
  if (!validate()) return;

  try {
    const response = await axios.put(
      `${BASE_URL}/api/shops/${shopId}/updatePrices`,
      formData,
      {
        headers: getAuthHeader(), // Include JWT token
      }
    );

    const updatedShop = response.data;

    // ✅ Update local storage with new shop data
    localStorage.setItem("shopData", JSON.stringify(updatedShop));
  console.log("Updated shop data in PriceUpdateCard:", updatedShop);
    alert("Prices updated successfully!");
    setShowCard(false);
    onSubmitSuccess(updatedShop); // Pass updated data back
  } catch (error) {
    alert("Error updating prices: " + (error.response?.data || error.message));
  }
};



  if (!showCard) return null;

  const renderInput = (name, value, error, required = true) => (
    <div>
      <div className="flex items-center">
        <span className="mr-1 text-gray-700">₹</span>
        <input
          type="number"
          step="0.1"
          min="0"
          max="9.9"
          name={name}
          value={value}
          onChange={handleChange}
          className={`w-full border p-2 rounded ${error ? "border-red-500" : ""}`}
          required={required}
        />
      </div>
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );

  return (
   <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
  <div className="relative bg-white p-6 rounded-2xl shadow-lg w-96">
    {/* Close Button */}
    <button
      className="  absolute top-0  text-gray-600 text-4xl font-bold px-80 py-1 hover:text-red-600 z-10"
      onClick={() => setShowCard(false)}
    >
      ×
    </button>

   <h2 className="inline-block mb-4 bg-gradient-to-r from-[#0088cc] to-[#005f99] text-white px-16 py-2 rounded-2xl">
  Please Update Print Prices
</h2>


    <form onSubmit={handleSubmit}>
      {/* Table Header */}
      <div className="grid grid-cols-3 gap-2 text-center font-semibold mb-2">
        <div></div>
        <div>&lt; {formData.thresholdPages} Pages</div>
        <div>&gt; {formData.thresholdPages} Pages</div>
      </div>

      {/* Front Only Row */}
      <div className="grid grid-cols-3 gap-2 mb-2 items-center">
        <div className="text-gray-700">Front Only:</div>
        <div>{renderInput("priceUpTo10PagesSingleSide", formData.priceUpTo10PagesSingleSide, errors.priceUpTo10PagesSingleSide)}</div>
        <div>{renderInput("priceAbove10PagesSingleSide", formData.priceAbove10PagesSingleSide, errors.priceAbove10PagesSingleSide, false)}</div>
      </div>

      {/* Front & Back Row */}
      <div className="grid grid-cols-3 gap-2 mb-2 items-center">
        <div className="text-gray-700">Front & Back:</div>
        <div>{renderInput("priceUpTo10PagesFrontBack", formData.priceUpTo10PagesFrontBack, errors.priceUpTo10PagesFrontBack)}</div>
        <div>{renderInput("priceAbove10PagesFrontBack", formData.priceAbove10PagesFrontBack, errors.priceAbove10PagesFrontBack)}</div>
      </div>

      {/* Threshold Pages */}
      <div className="mb-4">
        <label className="block text-gray-700 mb-1">Threshold Pages</label>
        <input
          type="number"
          name="thresholdPages"
          value={formData.thresholdPages}
          onChange={handleChange}
          className="w-full border p-2 rounded"
          required
        />
      </div>

      <button
        type="submit"
        className="w-full bg-gradient-to-r from-[#0088cc] to-[#005f99] rounded-2xl text-white py-2 rounded-lg hover:bg-blue-700"
      >
        Save Prices
      </button>
    </form>
  </div>
</div>

  );
};

export default PriceUpdateCard;
