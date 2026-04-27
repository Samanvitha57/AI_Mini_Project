import axios from "axios";

const BASE_URL = "http://127.0.0.1:8000";

export const uploadReceipt = (file) => {
  const formData = new FormData();
  formData.append("file", file);

  return axios.post(`${BASE_URL}/upload`, formData);
};

export const getTransactions = () => {
  return axios.get(`${BASE_URL}/transactions`);
};