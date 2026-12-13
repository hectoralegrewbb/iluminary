import { createFileRoute } from "@tanstack/react-router";
import { Ilumina } from "@/game/Ilumina";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return <Ilumina />;
}
