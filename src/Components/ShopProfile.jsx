import React, { useState } from "react";
import { BASE_URL } from "../../IPConfig";
import qrCode from "../Images/qrcodeXP.png";
import PriceUpdateCard from "./PriceUpdateCard"; // Make sure this path is correct

const ShopProfile = ({ shop ,handleShowProfile}) => {
  const [shopData, setShopData] = useState(shop);
  const [isQR, setIsQR] = useState(false);
  const [showPriceCard, setShowPriceCard] = useState(false);

  const handleProfilePicChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setShopData((prevState) => ({
          ...prevState,
          profile_pic: e.target.result,
        }));
      };
      reader.readAsDataURL(file);
    }
  };

const handlePriceUpdateSuccess = (updatedShop) => {
  // Update local shop data
  setShopData(updatedShop);
  localStorage.setItem("shopData", JSON.stringify(updatedShop));

  // Hide the price card
  setShowPriceCard(false);
};

  return (
    <div className="bg-blue-100 h-full rounded-2xl flex items-center justify-center">
      <div className="bg-blue-100 rounded-2xl px-8 py-6 h-full w-[350px] relative">
     {/* Top Action Bar */}
<div className="absolute top-4 left-0 w-full flex justify-between items-center px-4">
  {/* Back Button */}
  <button
    onClick={handleShowProfile}
    className="px-3 py-1 bg-blue-400 text-white rounded-full shadow-md hover:bg-blue-500 transition duration-200"
  >
    ←
  </button>

  {/* QR Code Toggle */}
  <div
    onClick={() => setIsQR((prev) => !prev)}
    className="w-10 h-10 hover:w-12 hover:h-12 cursor-pointer transition-all duration-200"
  >
    <img
      src={qrCode}
      alt="QR Code"
      className="w-full h-full object-contain"
    />
  </div>
</div>


        {/* Profile Picture */}
        <div className="relative flex justify-center mb-6 mt-[20px]">
          <img
            src={`${BASE_URL}${shopData.profile_pic}`}
            alt="Profile"
            className="w-36 h-36 rounded-[50px] border-2 border-blue-300 object-cover"
          />
          <label
            htmlFor="profilePicUpload"
            className="absolute bottom-0 right-[60px] bg-blue-400 text-white rounded-2xl px-3 py-2 cursor-pointer hover:bg-blue-500 transition-colors"
          >
            ✎
          </label>
          <input
            type="file"
            id="profilePicUpload"
            className="hidden"
            onChange={handleProfilePicChange}
          />
        </div>

        {/* Shop Details */}
        <div className="text-left space-y-4">
          <h3 className="text-2xl font-bold text-blue-600 text-center mb-4">{shopData.shopName}</h3>

          {!isQR ? (
            <>
              <div className="space-y-2">
                <div className="flex items-start">
                  <span className="font-semibold text-blue-600 w-20 flex-shrink-0 text-sm">Owner:</span>
                  <span className="text-black flex-1 text-sm ml-2">{shopData.ownerName}</span>
                </div>
                <div className="flex items-start">
                  <span className="font-semibold text-blue-600 w-20 flex-shrink-0 text-sm">Email:</span>
                  <span className="text-black flex-1 text-sm ml-2 break-words">{shopData.email}</span>
                </div>
                <div className="flex items-start">
                  <span className="font-semibold text-blue-600 w-20 flex-shrink-0 text-sm">Contact:</span>
                  <span className="text-black flex-1 text-sm ml-2">{shopData.contactInfo}</span>
                </div>
                <div className="flex items-start">
                  <span className="font-semibold text-blue-600 w-20 flex-shrink-0 text-sm">Location:</span>
                  <span className="text-black flex-1 text-sm ml-2">{shopData.location}</span>
                </div>
              </div>

              {/* Prices Section */}
       <div className="mt-4 p-4 bg-blue-200 rounded-xl">
  <h4 className="font-semibold text-blue-700 mb-2 text-center">Current Prices (₹)</h4>

  <div className="grid grid-cols-3 gap-2 text-sm font-semibold text-center mb-2">
    <div></div>
    <div>&lt; {shopData.thresholdPages} Pages</div>
    <div>&gt; {shopData.thresholdPages} Pages</div>
  </div>

  <div className="grid grid-cols-3 gap-2 text-sm text-center mb-1">
    <div>Front Only:</div>
    <div>₹{shopData.priceUpTo10PagesSingleSide?.toFixed(1)}</div>
    <div>₹{shopData.priceAbove10PagesSingleSide?.toFixed(1)}</div>
  </div>

  <div className="grid grid-cols-3 gap-2 text-sm text-center">
    <div>Front & Back:</div>
    <div>₹{shopData.priceUpTo10PagesFrontBack?.toFixed(1)}</div>
    <div>₹{shopData.priceAbove10PagesFrontBack?.toFixed(1)}</div>
  </div>

  <button
    className="mt-3 w-full bg-[#0088cc] text-white py-2 rounded-lg hover:bg-blue-700"
    onClick={() => setShowPriceCard(true)}
  >
    Update Prices
  </button>
</div>

{showPriceCard && (
  <div className="relative">
    {/* Close button inside PriceUpdateCard is optional */}
    <PriceUpdateCard
    fromHomePage={false}
      shopId={shopData.shopId}
      onSubmitSuccess={(updatedShop) => handlePriceUpdateSuccess(updatedShop)}
    />
  </div>
)}

            </>
          ) : (
            <div className="flex justify-center">
              <img
                src={`${BASE_URL}${shopData.qrCodeUrl}`}
                alt="QR Code"
                className="w-[160px] h-[160px] border-2 border-gray-300 rounded-lg"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShopProfile;
