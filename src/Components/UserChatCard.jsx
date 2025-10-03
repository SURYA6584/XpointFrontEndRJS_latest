import React, { useEffect, useState } from "react";
import axios from "axios"; // Make sure you have axios installed
import fest from "../Images/fest_img.jpg"; // Default image if needed
import { BASE_URL } from "../../IPConfig";
import { getAuthHeader } from "../Services/JWTAuth";

const UserChatCard = ({onSelectShop , shopsWithDitance}) => {
    const [shops, setShops] = useState([]);

    useEffect(() => {
        const fetchShops = async () => {
            try {
                const response = await axios.get(`${BASE_URL}/api/shops/all` ,{headers: getAuthHeader()});
                setShops(response.data);
            } catch (error) {
                console.error("Error fetching shop data:", error);
            }
        };

        fetchShops();
    }, []);

    return (
        <div>
            {shopsWithDitance.map((shops) => (
                <div key={shops.shop.shopId} className="flex items-center justify-center py-2 px-4  group cursor-pointer rounded-2xl hover:bg-blue-200 transition-colors"
                        onClick={() => onSelectShop(shops.shop)}
                >
                    <div className="w-[20%]">
                        <img
                            className="h-12 w-12 rounded-2xl"
                            src={`${BASE_URL}/${shops.shop.profile_pic}`}
                            alt={`${shops.shop.shopName}'s profile`}
                        />
                    </div>

                    <div className="pl-5 w-[80%]">
                        <div className="flex justify-between items-center">
                            <p className="text-lg">{shops.shop.shopName}</p>
                        </div>

                        <div className="flex justify-between items-center">
                            <div className="flex space-x-2 items-center">
                                <p className="text-xs py-1 px-2 text-white bg-green-500 rounded-full">5</p>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default UserChatCard;
