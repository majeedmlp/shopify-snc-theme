import { getHeaderNav } from "../../lib/menu";
import { HeaderChrome } from "./HeaderChrome";

export async function Header() {
  let nav: Awaited<ReturnType<typeof getHeaderNav>> = [];
  try {
    nav = await getHeaderNav();
  } catch (error) {
    console.error("[hydrogen] Failed to load header nav", error);
  }

  return <HeaderChrome nav={nav} />;
}
