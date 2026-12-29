import css from "@/components/title/path.module.css"
import { Frame } from "@/components/title/wordmark"

/** Each word is one line, as a hand would write it, in the order of the clear. */
const CAMP =
  "M66 31C56 9 12 8 12 57C12 106 58 108 80 82C90 68 98 53 114 53C126 53 132 60 132 60C126 54 121 53 114 53C100 53 92 63 92 77C92 91 99 100 111 100C124 100 133 90 133 74V54V86C133 99 144 103 152 92C159 82 160 62 168 55C172 52 174 55 174 60V100V76C174 62 181 53 191 53C201 53 205 60 205 70V100V76C205 62 212 53 222 53C232 53 236 60 236 70V86C236 99 247 103 255 92C262 82 262 62 268 56C271 53 274 55 274 60V138V76C274 62 283 53 295 53C308 53 316 63 316 77C316 91 308 100 295 100C286 100 279 96 274 89"
const NOTES =
  "M14 240V154L62 240V154"
const OTES =
  "M118 193C104 193 94 203 94 217C94 231 104 240 117 240C131 240 141 230 141 217C141 203 131 193 118 193C122 203 138 206 150 199C158 194 164 176 164 160V222C164 236 172 241 182 238C196 233 218 222 218 206C218 197 211 193 204 193C191 193 184 204 184 217C184 231 193 240 206 240C222 240 236 222 246 200C248 194 252 193 254 198C258 210 272 214 272 226C272 235 264 240 254 240C247 240 241 238 236 234"

/** The full clear: a line sets off from the first camp and writes the name, and stops at the crab. */
export default function PathTitle({ className }: { className?: string }) {
  return (
    <Frame box={[4, 6, 322, 244]} className={className}>
      {[CAMP, NOTES, OTES, "M150 193H180"].map((d, i) => (
        <g key={i} className={css.line} data-part={i}>
          <path d={d} pathLength={1} />
          <circle r={9.5} className={css.walker} style={{ offsetPath: `path("${d}")` }} />
        </g>
      ))}
      <circle cx={300} cy={234} r={8.5} className={css.crab} />
      <circle cx={300} cy={234} r={8.5} className={css.pulse} />
    </Frame>
  )
}
