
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

export const createPayment = async (confirmationId) => {
  const response = await backendAPI.post(
    "/orders/create-payment",
    { confirmation_id: confirmationId },
    { headers: getHeaders() }
  );

  return response.data;
};

export const verifyPayment = async (
  confirmationId,
  paymentResponse
) => {
  const response = await backendAPI.post(
    "/orders/verify-payment",
    {
      confirmation_id: confirmationId,
      razorpay_order_id: paymentResponse.razorpay_order_id,
      razorpay_payment_id: paymentResponse.razorpay_payment_id,
      razorpay_signature: paymentResponse.razorpay_signature,
    },
    { headers: getHeaders() }
  );

  return response.data;
};

export const placeOrder = async (
  confirmationId,
  paymentMethod,
  additionalConfirmation = false
) => {
  const response = await backendAPI.post(
    "/orders/place",
    {
      confirmation_id: confirmationId,
      payment_method: paymentMethod,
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
