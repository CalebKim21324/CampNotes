"use client"

import { Navbar } from "@/components/navbar"
import { HeroSection } from "@/components/hero-section"
import { TopJunglers } from "@/components/top-junglers"
import { JungleTips } from "@/components/jungle-tips"

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <HeroSection />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-12">
          <div className="lg:col-span-2">
            <TopJunglers />
          </div>
          <div className="lg:col-span-1">
            <JungleTips />
          </div>
        </div>
      </div>
    </main>
  )
}
