// ==========================================
// index.js - React app entry point
// ==========================================

import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

// Mount the React app to the <div id="root"> in public/index.html
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
