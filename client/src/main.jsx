import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
<<<<<<< HEAD
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import App from "./App";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
=======
import App from "./App";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
  </StrictMode>
);
