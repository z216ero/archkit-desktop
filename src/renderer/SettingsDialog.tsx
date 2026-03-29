import type { CloseUnsavedBehavior } from './app-settings';

const closeBehaviorLabels: Record<CloseUnsavedBehavior, string> = {
  ask: 'Всегда спрашивать',
  save: 'Сохранять автоматически',
  discard: 'Закрывать без сохранения',
};

export function SettingsDialog(props: {
  autoOpenLastProject: boolean;
  closeUnsavedBehavior: CloseUnsavedBehavior;
  onClose: () => void;
  onToggleAutoOpen: (value: boolean) => void;
  onChangeCloseBehavior: (value: CloseUnsavedBehavior) => void;
}) {
  return (
    <div className="dialog-backdrop" role="presentation" onClick={props.onClose}>
      <section
        className="dialog-card settings-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Настройки приложения"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="dialog-card__header">
          <div>
            <div className="eyebrow">Shell</div>
            <h2>Настройки</h2>
            <p className="subtle">Параметры запуска приложения и поведения при закрытии.</p>
          </div>
          <button type="button" className="ghost" onClick={props.onClose}>
            Закрыть
          </button>
        </div>

        <div className="settings-list">
          <label className="settings-item">
            <span className="settings-item__copy">
              <strong>Открывать последний файл при запуске</strong>
              <span>Если ранее был открыт `.archkit`, приложение попробует загрузить его автоматически.</span>
            </span>
            <input
              type="checkbox"
              checked={props.autoOpenLastProject}
              onChange={(event) => props.onToggleAutoOpen(event.target.checked)}
            />
          </label>

          <label className="settings-field">
            <span>Что делать при закрытии окна с несохранёнными изменениями</span>
            <select
              value={props.closeUnsavedBehavior}
              onChange={(event) => props.onChangeCloseBehavior(event.target.value as CloseUnsavedBehavior)}
            >
              {Object.entries(closeBehaviorLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
    </div>
  );
}
