import { useLanguage } from '../app/LanguageProvider'
import { Icon } from '../app/icons'
import type { Tool } from '../engine/types'

export function ToolDetails({ tool }: { tool: Tool }) {
  const { t } = useLanguage()
  return (
    <details className="panel tool-details">
      <summary>
        <Icon name="info" size={18} /> {t('About this tool')}
      </summary>
      <dl>
        <div>
          <dt>{t('Input')}</dt>
          <dd>{tool.inputFormats.map((format) => t(format)).join(', ')}</dd>
        </div>
        <div>
          <dt>{t('Output')}</dt>
          <dd>{tool.outputFormats.map((format) => t(format)).join(', ')}</dd>
        </div>
        <div>
          <dt>{t('Browser support')}</dt>
          <dd>{t(tool.browser)}</dd>
        </div>
        <div>
          <dt>{t('Validation')}</dt>
          <dd>{t(tool.validation)}</dd>
        </div>
        <div>
          <dt>{t('Limitations')}</dt>
          <dd>{t(tool.limitations)}</dd>
        </div>
        <div>
          <dt>{t('Version')}</dt>
          <dd>
            {tool.version} · {t(tool.status)}
          </dd>
        </div>
      </dl>
    </details>
  )
}
