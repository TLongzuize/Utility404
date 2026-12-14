import { workflowPresets, type Workflow } from '../engine/workflow'
import { toolsById } from '../tools/registry'
import { useLanguage } from './LanguageProvider'
import { ToolIcon } from './icons'
import { presetDetails } from './workflow-examples'

export function WorkflowPresets({
  busy,
  choosePreset,
  useSample,
}: {
  busy: boolean
  choosePreset: (preset: Workflow) => void
  useSample: (preset: Workflow, kind: 'image' | 'archive' | 'text') => Promise<void>
}) {
  const { t, name } = useLanguage()
  return (
    <>
      {' '}
      <h2>{t('Presets')}</h2>
      <div className="workflow-preset-list">
        {workflowPresets.map((preset, index) => {
          const details = presetDetails[index]
          const example = 'example' in details ? details.example : undefined
          return (
            <article key={preset.name} className="workflow-preset">
              <h3>
                <button
                  className="quiet-button workflow-preset-name"
                  disabled={busy}
                  onClick={() => choosePreset(preset)}
                >
                  {t(preset.name)}
                </button>
              </h3>
              <dl>
                <div>
                  <dt>{t('Input')}</dt>
                  <dd>{t(details.input)}</dd>
                </div>
                <div>
                  <dt>{t('Output')}</dt>
                  <dd>{t(details.output)}</dd>
                </div>
              </dl>
              <ol>
                {preset.steps.map((step) => (
                  <li key={step.tool}>
                    <ToolIcon id={step.tool} size={20} />
                    {name(toolsById.get(step.tool)!)}
                  </li>
                ))}
              </ol>
              {example && (
                <button
                  aria-label={t('Use sample inputs for {preset}', { preset: t(preset.name) })}
                  className="button secondary"
                  disabled={busy}
                  onClick={() => void useSample(preset, example)}
                >
                  {t('Use sample inputs')}
                </button>
              )}
            </article>
          )
        })}
      </div>
    </>
  )
}
