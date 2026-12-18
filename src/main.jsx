import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { AppProvider } from "./store.jsx";
import "./styles/base.css";
import "./styles/shell.css";
import "./styles/pages.css";

createRoot(document.getElementById("root")).render(
    <AppProvider>
    <App />
  </AppProvider>
);