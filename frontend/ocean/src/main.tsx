import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { OceanCanvas } from "./OceanCanvas";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <OceanCanvas />
  </StrictMode>,
);
