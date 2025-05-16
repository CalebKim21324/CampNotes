import { Button } from "@/components/ui/button"
import Link from "next/link"
import Image from "next/image"

export function HeroSection() {
  return (
    <div className="relative overflow-hidden rounded-xl">
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/dragons-battle.png"
          alt="League of Legends Dragons"
          fill
          className="object-cover opacity-20"
        />
      </div>
      <div className="relative z-10 py-16 text-center">
        <h1 className="text-4xl md:text-5xl font-bold mb-4">
          Master the <span className="text-primary">Jungle</span> with AI
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
          Get personalized champion recommendations, optimal jungle paths, and AI-powered insights to dominate the
          jungle role in League of Legends.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <Button asChild size="lg" className="bg-primary hover:bg-primary/90">
            <Link href="/tierlist">View Jungle Tierlist</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-primary text-primary hover:bg-primary/10">
            <Link href="/ai-coach">Get AI Coaching</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
