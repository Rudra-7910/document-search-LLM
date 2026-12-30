import "server-only";
import axios from "axios";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

type Session = { user: { id: string; name: string; email: string } } | null;

// The cookie belongs to the browser. Better Auth verifies it on the Express server.
export async function getUser(): Promise<{ name: string; email: string } | null> {
  const cookie = (await headers()).get("cookie");
  if (!cookie) return null;

  const server = process.env.API_URL || "http://localhost:3000";
  try {
    // Next runs this on the server, so forward only this request's cookie.
    const { data } = await axios.get<Session>(`${server}/api/auth/get-session`, {
      headers: { cookie },
    });
    if (!data?.user?.id) return null;
    return { name: data.user.name, email: data.user.email };
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) return null;
    throw new Error("Could not check your session.");
  }
}

// Each protected page checks the session before rendering private content.
export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}
