import axios from "axios";

// Next forwards /api requests and the browser's session cookie to Express.
export const api = axios.create({ baseURL: "/api" });

type ApiError = {
  issues?: { message: string }[];
  error?: string;
  message?: string;
};

// Handle API errors once so every hook gets a readable error message.
api.interceptors.response.use(undefined, (error: unknown) => {
  if (!axios.isAxiosError<ApiError>(error)) throw error;
  const { status, data } = error.response ?? {};

  // A full navigation drops the old query cache when a session expires.
  if (status === 401 && !error.config?.url?.startsWith("/auth/")) {
    window.location.replace("/login");
    throw new Error("Your session expired. Please sign in again.");
  }
  if (status === 409) throw new Error("That workspace slug is taken. Try another.");

  throw new Error(
    data?.issues?.[0]?.message || data?.error || data?.message || "Request failed. Please try again.",
  );
});
