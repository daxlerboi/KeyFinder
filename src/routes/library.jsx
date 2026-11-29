import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "./index";

export const Route = createFileRoute("/library")({
  head: () => ({ meta: [{ title: "Track Library — KeyFinder" }, { name: "description", content: "Search, save, import and export your locally stored track metadata." }] }),
  component: () => <HomePage page="library" />,
});
