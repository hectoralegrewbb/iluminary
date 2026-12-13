import { createFileRoute } from "@tanstack/react-router";
import { Iluminary } from "@/game/Iluminary";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return <Iluminary />;
}
