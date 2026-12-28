import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export const apiClient = axios.create({
  baseURL,
  withCredentials: true, // send cookies with requests
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

// get readable error message from axios error
export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.error?.message) {
    return error.response.data.error.message;
  }
  if (error?.code === 'ECONNABORTED') {
    return 'Request timed out. Please check your connection and try again.';
  }
  if (error?.message === 'Network Error') {
    return 'Cannot reach the EndpointX server. Verify the backend is running.';
  }
  return fallback;
}
