import Link from "next/link"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import Image from "next/image"

export function Navbar() {
  return (
    <nav className="bg-background border-b border-border">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-8">
            <Link href="/" className="flex items-center text-2xl font-bold text-primary">
              <Image src="/images/jungle-monsters.png" alt="JungleGG Logo" width={32} height={32} className="mr-2" />
              JungleGG
            </Link>
            <div className="hidden md:flex space-x-6">
              <Link href="/tierlist" className="text-foreground hover:text-primary transition">
                Tierlist
              </Link>
              <Link href="/guides" className="text-foreground hover:text-primary transition">
                Guides
              </Link>
              <Link href="/ai-coach" className="text-foreground hover:text-primary transition">
                AI Coach
              </Link>
            </div>
          </div>

          <div className="relative w-64">
            <Input type="text" placeholder="Search champions..." className="pl-10 bg-secondary" />
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          </div>
        </div>
      </div>
    </nav>
  )
}
