import { useLanguage } from '../app/LanguageProvider'
import type { Field, Options } from '../engine/types'

export function FieldControl({
  field,
  options,
  update,
}: {
  field: Field
  options: Options
  update: (value: string) => void
}) {
  const { t } = useLanguage()
  if (field.hiddenWhen && options[field.hiddenWhen.field] === field.hiddenWhen.value) return null
  const value = options[field.id] ?? ''
  const label = t(field.label)
  if (field.type === 'checkbox')
    return (
      <label className="check-label">
        <input
          type="checkbox"
          checked={value === 'true'}
          onChange={(event) => update(String(event.target.checked))}
        />
        {label}
      </label>
    )
  return (
    <label className={`control ${field.type === 'textarea' ? 'control-wide' : ''}`}>
      <span>{label}</span>
      {field.type === 'textarea' ? (
        <textarea
          spellCheck={false}
          placeholder={field.placeholder && t(field.placeholder)}
          value={value}
          onChange={(event) => update(event.target.value)}
        />
      ) : field.type === 'select' ? (
        <select value={value} onChange={(event) => update(event.target.value)}>
          {field.options?.map((item) => {
            const [key, name] = typeof item === 'string' ? [item, item] : item
            return (
              <option key={key} value={key}>
                {t(name)}
              </option>
            )
          })}
        </select>
      ) : (
        <input
          type={field.type}
          value={value}
          placeholder={field.placeholder && t(field.placeholder)}
          min={field.min}
          max={field.max}
          step={field.step}
          autoComplete={field.type === 'password' ? 'new-password' : 'off'}
          onChange={(event) => update(event.target.value)}
        />
      )}
      {field.help && <small>{t(field.help)}</small>}
    </label>
  )
}
