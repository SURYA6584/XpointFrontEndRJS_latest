// src/services/apiService.js

import axios from 'axios'; // Import Axios

export const fetchUserByContactNo = async (contactNo) => {
  try {
    const response = await axios.get(`http://localhost:8080/api/users/getUserByContactNo`, {
      params: { contactNo } // Use params to send query parameters
    });

    // Return fetched data if the response is successful
    return { data: response.data, error: null }; 
  } catch (err) {
    // Handle errors
    if (err.response) {
      // Server responded with a status other than 2xx
      return { data: null, error: err.response.data.message || 'User not found' }; 
    } else if (err.request) {
      // Request was made but no response received
      return { data: null, error: 'Failed to fetch user data' }; 
    } else {
      // Something happened while setting up the request
      return { data: null, error: 'Error occurred: ' + err.message };
    }
  }
};
