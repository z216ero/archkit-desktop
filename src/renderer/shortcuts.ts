export type ShortcutDefinition = {
  id: string;
  label: string;
  keys: string;
  description: string;
};

export const SHORTCUTS: ShortcutDefinition[] = [
  {
    id: 'new-project',
    label: 'Новый проект',
    keys: 'Ctrl+N',
    description: 'Создать новый пустой проект.',
  },
  {
    id: 'open-project',
    label: 'Открыть файл',
    keys: 'Ctrl+O',
    description: 'Открыть `.archkit` файл через системный диалог.',
  },
  {
    id: 'save-project',
    label: 'Сохранить файл',
    keys: 'Ctrl+S',
    description: 'Сохранить текущий проект и UI-сессию вкладок.',
  },
  {
    id: 'close-tab',
    label: 'Закрыть вкладку',
    keys: 'Ctrl+W',
    description: 'Закрыть активную вкладку.',
  },
  {
    id: 'next-tab',
    label: 'Следующая вкладка',
    keys: 'Ctrl+Tab',
    description: 'Переключиться на следующую вкладку.',
  },
  {
    id: 'previous-tab',
    label: 'Предыдущая вкладка',
    keys: 'Ctrl+Shift+Tab',
    description: 'Переключиться на предыдущую вкладку.',
  },
  {
    id: 'landscape-tab',
    label: 'Открыть карту',
    keys: 'Ctrl+Alt+L',
    description: 'Активировать вкладку карты систем.',
  },
  {
    id: 'shortcuts-help',
    label: 'Показать горячие клавиши',
    keys: 'Ctrl+K Ctrl+S',
    description: 'Открыть список доступных команд и сочетаний.',
  },
];
