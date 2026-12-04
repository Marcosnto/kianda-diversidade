import { redirect } from "next/navigation";
import { auth0 } from "@/lib/auth0";
import { getPanelUrl } from "@/lib/panel-url";

export default async function Home() {
  const session = await auth0.getSession();

  if (!session) {
    redirect(`${getPanelUrl()}/auth/login`);
  }

  return <h1 className="text-2xl font-bold">Kianda Diversidade</h1>;
}
