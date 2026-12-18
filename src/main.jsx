import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import App from "./App.jsx";
import NavigationGuard from "./components/NavigationGuard.jsx";
import { LangProvider } from "./i18n/LangContext.jsx";
import "./styles.css";
ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter><LangProvider><NavigationGuard /><App /></LangProvider></BrowserRouter>
);
