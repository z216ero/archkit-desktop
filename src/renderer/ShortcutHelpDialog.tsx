import { SHORTCUTS } from './shortcuts';

export function ShortcutHelpDialog(props: { onClose: () => void }) {
  return (
    <div className="dialog-backdrop" role="presentation" onClick={props.onClose}>
      <section className="dialog-card shortcuts-dialog" role="dialog" aria-modal="true" aria-label="Горячие клавиши" onClick={(event) => event.stopPropagation()}>
        <div className="dialog-card__header">
          <div>
            <div className="eyebrow">Команды</div>
            <h2>Горячие клавиши</h2>
            <p className="subtle">Список доступных действий в shell приложения.</p>
          </div>
          <button type="button" className="ghost" onClick={props.onClose}>
            Закрыть
          </button>
        </div>

        <div className="shortcuts-list">
          {SHORTCUTS.map((shortcut) => (
            <div key={shortcut.id} className="shortcut-row">
              <div className="shortcut-row__copy">
                <strong>{shortcut.label}</strong>
                <span>{shortcut.description}</span>
              </div>
              <kbd>{shortcut.keys}</kbd>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
