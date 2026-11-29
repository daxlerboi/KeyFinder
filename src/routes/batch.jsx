import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "./index";

export const Route = createFileRoute("/batch")({
  head: () => ({ meta: [{ title: "Batch Analysis — KeyFinder" }, { name: "description", content: "Analyze multiple audio files and export key, BPM and Camelot results." }] }),
  component: () => <HomePage page="batch" />,
});
