import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "./index";

export const Route = createFileRoute("/audio-lab")({
  head: () => ({ meta: [{ title: "Audio Lab — KeyFinder" }, { name: "description", content: "Inspect frequency spectrum, sample peak, RMS, crest factor and spectral balance." }] }),
  component: () => <HomePage page="audio-lab" />,
});
