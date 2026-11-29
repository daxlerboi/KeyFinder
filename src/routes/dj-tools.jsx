import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "./index";

export const Route = createFileRoute("/dj-tools")({
  head: () => ({ meta: [{ title: "DJ Tools — KeyFinder" }, { name: "description", content: "Explore the Camelot wheel, harmonic compatibility and tempo or pitch calculations." }] }),
  component: () => <HomePage page="dj-tools" />,
});
