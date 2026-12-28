import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "@/App";
import { I18nProvider } from "@/i18n/I18nProvider";
import "@/styles/index.css";

const root = document.getElementById("root")!;
const tree = (
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>
);

// The production build is prerendered (scripts/prerender.mjs); the dev server starts empty.
if (root.firstElementChild) hydrateRoot(root, tree);
else createRoot(root).render(tree);
