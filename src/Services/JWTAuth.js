// services/auth.js
export const getAuthHeader = () => {
  const token = localStorage.getItem("jwtToken");
  return {
    Authorization: `Bearer ${token}`,
  };
};
