import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "./index";

export const Route = createFileRoute("/analyzer")({
  head: () => ({ meta: [{ title: "Key & BPM Analyzer — KeyFinder" }, { name: "description", content: "Analyze one audio track for key, BPM, Camelot notation, waveform and spectrum." }] }),
  component: () => <HomePage page="analyzer" />,
});
