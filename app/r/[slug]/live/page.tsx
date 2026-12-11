import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Live from "@/components/Live";
import { getRace } from "@/lib/races";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const race = await getRace((await params).slug);
  return { title: race ? `${race.name} — LIVE · PIT WALL` : "PIT WALL — LIVE" };
}

export default async function LivePage({ params }: { params: Params }) {
  await connection();
  const race = await getRace((await params).slug);
  if (!race) notFound();
  return <Live race={race} serverNow={Date.now()} />;
}
