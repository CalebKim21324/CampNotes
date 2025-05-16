export function Navbar() {
  return (
    <nav className="bg-secondary/20 py-4">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center">
          <a href="/" className="text-xl font-bold text-primary">
            DeepLol.gg
          </a>
          <div>
            {/* Add navigation links here if needed */}
            {/* Example: */}
            {/* <a href="/tierlist" className="text-muted-foreground hover:text-primary">Tier List</a> */}
          </div>
        </div>
      </div>
    </nav>
  )
}
