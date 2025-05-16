import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export function TierlistFilters() {
  return (
    <div className="flex flex-col md:flex-row gap-4 justify-between">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" className="bg-primary/20 text-primary hover:bg-primary/30">
          All
        </Button>
        <Button variant="ghost">Assassin</Button>
        <Button variant="ghost">Fighter</Button>
        <Button variant="ghost">Tank</Button>
        <Button variant="ghost">Mage</Button>
      </div>

      <div className="flex gap-2">
        <Select defaultValue="emerald">
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Rank" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="master">Master+</SelectItem>
            <SelectItem value="emerald">Emerald+</SelectItem>
            <SelectItem value="bronze">Bronze - Plat</SelectItem>
          </SelectContent>
        </Select>

        <Select defaultValue="global">
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Region" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="global">Global</SelectItem>
            <SelectItem value="na">NA</SelectItem>
            <SelectItem value="kr">Korea</SelectItem>
          </SelectContent>
        </Select>

        <Select defaultValue="15.10">
          <SelectTrigger className="w-[100px]">
            <SelectValue placeholder="Patch" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="15.10">15.10</SelectItem>
            <SelectItem value="15.9">15.9</SelectItem>
            <SelectItem value="15.8">15.8</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
