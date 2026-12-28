/** The deployed neura-web origin (no trailing slash). Set VITE_APP_URL at build time. */
export const APP_URL: string = (import.meta.env.VITE_APP_URL as string | undefined) ?? "https://neura-react.onrender.com";

export const appLink = (path: "/signup" | "/login") => `${APP_URL}${path}`;

/** The author's public contact details, as listed in the repository README. */
export const CONTACT_EMAIL = "haghgoo.roxana@gmail.com";
export const LINKEDIN_URL = "https://www.linkedin.com/in/roxana-haghgoo/";
