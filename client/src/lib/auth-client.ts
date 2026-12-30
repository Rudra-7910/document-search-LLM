import { api } from "./api";

// Better Auth builds the Google URL and sets the sign-in cookie on our server.
export async function signInWithGoogle() {
  // After the Google callback on Express, return to the browser's frontend origin.
  const clientUrl = window.location.origin;
  const { data } = await api.post<{ url: string }>("/auth/sign-in/social", {
    provider: "google",
    callbackURL: `${clientUrl}/workspaces`,
    errorCallbackURL: `${clientUrl}/login`,
    disableRedirect: true,
  });
  if (!data?.url) throw new Error("Could not start Google sign-in.");
  window.location.assign(data.url);
}

export function signOut() {
  return api.post("/auth/sign-out", {});
}
