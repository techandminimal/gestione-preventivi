import axios, { AxiosError } from "axios";

/**
 * Istanza preconfigurata di Axios per l'applicazione.
 * - baseURL impostata su "/api" per puntare ai Route Handlers interni
 * - Content-Type application/json predefinito
 * - Interceptor per normalizzare i messaggi di errore restituiti dal server
 */
export const apiClient = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

// Response interceptor per estrarre e normalizzare gli errori
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ error?: string | Array<{ message?: string; path?: string[] }> | unknown }>) => {
    const errorData = error.response?.data;
    let serverMessage = "";

    if (errorData && typeof errorData === "object" && "error" in errorData) {
      if (typeof errorData.error === "string") {
        serverMessage = errorData.error;
      } else if (Array.isArray(errorData.error)) {
        // Se è un errore di validazione Zod con array di issue
        serverMessage = errorData.error
          .map((item) => (typeof item === "object" && item && "message" in item ? item.message : JSON.stringify(item)))
          .filter(Boolean)
          .join(", ");
      } else {
        serverMessage = JSON.stringify(errorData.error);
      }
    } else if (error.message) {
      serverMessage = error.message;
    } else {
      serverMessage = "Si è verificato un errore di comunicazione con il server";
    }

    const customError = new Error(serverMessage);
    // Conserva lo status code HTTP per eventuali controlli a monte
    (customError as Error & { status?: number }).status = error.response?.status;

    return Promise.reject(customError);
  }
);

export default apiClient;
