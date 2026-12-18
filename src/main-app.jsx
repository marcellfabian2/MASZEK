//A felhasználói felület (app/index.html) belépési pontja: betölti a stíluslapokat és kirajzolja az App-ot a #root elembe
import { createRoot } from "react-dom/client";
import App from "./user-app/App.jsx";
import { AppProvider } from "./user-app/store.jsx";
import "./user-app/styles/base.css";
import "./user-app/styles/shell.css";
import "./user-app/styles/pages.css";

createRoot(document.getElementById("root")).render(
    <AppProvider>
    <App />
  </AppProvider>
);