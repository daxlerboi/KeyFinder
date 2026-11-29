import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "./index";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings — KeyFinder" }, { name: "description", content: "Manage KeyFinder appearance, library preferences and privacy settings." }] }),
  component: () => <HomePage page="settings" />,
});
