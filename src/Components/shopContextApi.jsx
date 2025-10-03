import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';
import { BASE_URL } from '../../IPConfig';
import { getAuthHeader } from '../Services/JWTAuth';

export const ShopContext = createContext();

export const ShopProvider = ({ children }) => {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);

  // useEffect(() => {
  //   const fetchShops = async () => {
  //     try {
  //       const response = await axios.get(`${BASE_URL}/api/shops/all` ,{headers : getAuthHeader()});
  //       setShops(response.data);
  //     } catch (error) {
  //       console.error('Error fetching shop data:', error);
  //     } finally {
  //       setLoading(false);
  //     }
  //   };

  //   fetchShops();
  // }, []);

  return (
    <ShopContext.Provider value={{ shops, loading }}>
      {children}
    </ShopContext.Provider>
  );
};
 