import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import RaceHome from "@/components/RaceHome";
import { getRace } from "@/lib/races";
import { raceStatus } from "@/lib/race-status";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const race = await getRace((await params).slug);
  if (!race) return {};
  return {
    title: `${race.name} — PIT WALL`,
    description: `Join ${race.name} on PIT WALL: paste your public GitHub repo and every commit you push moves your car.`,
  };
}

export default async function RacePage({ params }: { params: Params }) {
  await connection();
  const { slug } = await params;
  const race = await getRace(slug);
  if (!race) notFound();
  if (raceStatus(race) === "finished") redirect(`/r/${slug}/results`);
  return <RaceHome race={race} serverNow={Date.now()} />;
}
