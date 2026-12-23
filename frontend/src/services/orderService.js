
import { backendAPI } from "./api";

const getHeaders = () => {
  const token = localStorage.getItem("twiggy_access_token");

  if (!token) {
    throw new Error("Please log in first.");
  }

  return { Authorization: `Bearer ${token}` };
};

export const previewOrder = async () => {
  const response = await backendAPI.post(
    "/orders/preview",
    {},
    { headers: getHeaders() }
  );

  return response.data;
};

export const placeOrder = async (confirmationId, additionalConfirmation = false) => {
  const response = await backendAPI.post(
    "/orders/place",
    {
      confirmation_id: confirmationId,
      ...(additionalConfirmation
        ? { additional_confirmation: true }
        : {}),
    },
    { headers: getHeaders() }
  );

  return response.data;
};

export const getOrder = async (orderId) => {
  const response = await backendAPI.get(
    `/orders/${orderId}`,
    { headers: getHeaders() }
  );

  return response.data;
};


export const getOrderHistory = async () => {
  const response = await backendAPI.get(
    "/orders/",
    { headers: getHeaders() }
  );

  return response.data;
};
