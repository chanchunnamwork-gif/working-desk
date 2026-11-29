import { useFontSize, type FontSize } from '../lib/fontSize.ts'

const OPTIONS: { value: FontSize; label: string }[] = [
  { value: 'small', label: '細' },
  { value: 'medium', label: '中' },
  { value: 'large', label: '大' },
]

/** 字體大小切換：三個大小不同的「字」 */
export default function FontSizeToggle() {
  const [size, setSize] = useFontSize()
  return (
    <div className="font-size-toggle" role="group" aria-label="字體大小">
      <span className="label" aria-hidden="true">
        字體
      </span>
      <span className="group">
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            className={`fs-${o.value}`}
            aria-pressed={size === o.value}
            aria-label={`${o.label}字體`}
            onClick={() => setSize(o.value)}
          >
            字
          </button>
        ))}
      </span>
    </div>
  )
}
