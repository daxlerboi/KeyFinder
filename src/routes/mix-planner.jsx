import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "./index";

export const Route = createFileRoute("/mix-planner")({
  head: () => ({ meta: [{ title: "Mix Planner — KeyFinder" }, { name: "description", content: "Find harmonic and tempo-compatible next tracks from your local music library." }] }),
  component: () => <HomePage page="mix-planner" />,
});
