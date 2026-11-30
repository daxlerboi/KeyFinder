import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "./index";

export const Route = createFileRoute("/waveform-studio")({
  head: () => ({ meta: [{ title: "Waveform Studio — KeyFinder" }, { name: "description", content: "Adjust a beat grid, save hot cues and create tempo-based loops." }] }),
  component: () => <HomePage page="waveform-studio" />,
});
