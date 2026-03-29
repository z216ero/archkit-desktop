import { useState } from 'react';

export function CloseProjectDialog(props: {
  onCancel: () => void;
  onConfirm: (action: 'save' | 'discard' | 'cancel', rememberChoice: boolean) => void;
}) {
  const [rememberChoice, setRememberChoice] = useState(false);

  return (
    <div className="dialog-backdrop" role="presentation">
      <section
        className="dialog-card close-project-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Несохранённые изменения"
      >
        <div className="dialog-card__header">
          <div>
            <div className="eyebrow">Закрытие</div>
            <h2>Есть несохранённые изменения</h2>
            <p className="subtle">Сохранить текущий проект перед закрытием приложения?</p>
          </div>
        </div>

        <label className="settings-item">
          <span className="settings-item__copy">
            <strong>Запомнить мой выбор</strong>
            <span>Настройка сохранится в параметрах приложения и будет применяться при следующих закрытиях.</span>
          </span>
          <input
            type="checkbox"
            checked={rememberChoice}
            onChange={(event) => setRememberChoice(event.target.checked)}
          />
        </label>

        <div className="dialog-actions">
          <button type="button" onClick={() => props.onConfirm('discard', rememberChoice)}>
            Не сохранять
          </button>
          <button type="button" onClick={props.onCancel}>
            Отмена
          </button>
          <button type="button" className="primary" onClick={() => props.onConfirm('save', rememberChoice)}>
            Сохранить
          </button>
        </div>
      </section>
    </div>
  );
}
