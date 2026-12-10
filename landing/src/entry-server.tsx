import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { App } from "@/App";
import { I18nProvider } from "@/i18n/I18nProvider";

export function render() {
  return renderToString(
    <StrictMode>
      <I18nProvider>
        <App />
      </I18nProvider>
    </StrictMode>,
  );
}
