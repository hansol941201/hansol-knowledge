// Windows quick input: use the existing task collection and sync pipeline, not a separate list.
window.knowledgeAPI?.onQuickTodo?.(entry => {
  if (!entry || typeof entry.id !== 'string' || !entry.text?.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) return;
  let todo = todos.find(row => row.id === entry.id);
  if (!todo) {
    todo = newEntry({ id: entry.id, type: 'todo', text: entry.text.trim(), raw: entry.text.trim(), date: entry.date, done: false }, '빠른 입력');
    todos.unshift(todo);
  }
  saveTodos();
  // Acknowledge only after the existing local task store actually contains the record.
  if (STORE.readList('todos').some(row => row.id === entry.id)) {
    window.knowledgeAPI.acknowledgeQuickTodo(entry.id);
  }
  renderTodos(); renderLibrary();
});
