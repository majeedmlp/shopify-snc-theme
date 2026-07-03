import { HomeHero } from "./components/home/HomeHero";
import { isStorefrontConfigured } from "./lib/config";
import { getHomeSlides } from "./lib/home";

export default async function Home() {
  if (!isStorefrontConfigured()) return null;

  const slides = await getHomeSlides();

  return (
    <main className="flex-1">
      <HomeHero slides={slides} />
    </main>
  );
}
