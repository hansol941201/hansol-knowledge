// 대시보드 화면 구성 — 자료를 받아 HTML 글자를 돌려주기만 한다.
//
// 여기에는 저장·불러오기도, 클릭 처리도 없다. 그래서 디자인을 고칠 때
// 이 파일과 styles.css 만 보면 되고, 자료나 기능이 함께 망가지지 않는다.
// 필요한 잔심부름(글자 이스케이프·아이콘 등)은 setup() 으로 받아 둔다.
(function (global) {
  'use strict';

  let helper = {
    escapeHtml: (text) => String(text == null ? '' : text),
    icon: () => '',
    todoDateState: () => 'none',
    todoDoneShort: () => '',
    todoDoneLabel: () => '',
    scheduleDayTitle: (key) => String(key || ''),
    scheduleBadge: () => '',
    shortcutHref: (url) => String(url || ''),
    shortcutBadge: (item) => String((item && item.name) || '?'),
    thumbImage: () => ''
  };
  function setup(parts) { helper = Object.assign({}, helper, parts || {}); }

  // 전화 메모: 입력 영역은 패널을 채우고, 저장 버튼과 보관함 팝업을 분리한다.
  function memoPanel() {
    return `
    <div class="memo-head">
      <span class="panel-icon" aria-hidden="true">${helper.icon('pencil', 18)}</span>
      <h2>메모장</h2>
    </div>
    <div class="memo-note-shell">
      <textarea id="memoNote" rows="20" aria-label="전화 및 업무 메모" placeholder="통화 내용이나 업무 메모를 자유롭게 적으세요."></textarea>
      <div class="memo-character" aria-hidden="true"><img src="theme-art/potato-couple-transparent.png" alt="" /></div>
    </div>
    <div class="memo-tools">
      <button type="button" id="memoQuickAdd" class="memo-add-btn">메모 저장</button>
      <button type="button" class="memo-add-btn memo-archive-open" onclick="document.getElementById('phoneArchiveDialog').showModal()">메모 보관함 열기</button>
    </div>
    <dialog id="phoneArchiveDialog" class="memo-archive-dialog" aria-label="메모 보관함"
      onclick="if(event.target===this)this.close()">
      <section class="phone-archive">
        <div class="memo-archive-head">
          <div><h3>메모 보관함</h3><small>저장한 메모를 한곳에서 확인하고 삭제할 수 있어요.</small></div>
          <button type="button" class="dialog-close" aria-label="닫기" onclick="this.closest('dialog').close()">×</button>
        </div>
        <div id="phoneArchiveList" class="call-notes-list"></div>
      </section>
    </dialog>`;
  }

  // 오른쪽 위: 할 일 목록 — 네모 칸(중요) + 제목 한 줄, 오른쪽 끝에 완료 버튼과 지우기(✕)
  // 네모 칸을 체크한 것은 중요 할 일이 되어 맨 위로 올라가고 제목에 형광펜이 그어진다.
  function todoSimpleList(list) {
    return `<ul class="todo-list">${list.map(todo => {
      const state = helper.todoDateState(todo);
      const label = { today: '오늘 마감', late: '기한 지남', future: '마감일', none: '날짜 지정' }[state];
      return `
      <li class="todo-line ${state}${todo.starred ? ' star' : ''}" data-todo-id="${helper.escapeHtml(todo.id)}">
        <label class="todo-line-check" title="중요 표시 변경"><input type="checkbox" aria-label="중요 할 일" ${todo.starred ? 'checked' : ''} /><span class="todo-box${todo.starred ? ' star' : ''}"></span></label>
        <span class="todo-line-text">${helper.escapeHtml(todo.text)}</span>
        <button type="button" class="todo-date ${state}" data-todo-edit title="마감일 수정"><span>${label}</span>${todo.date ? `<time datetime="${helper.escapeHtml(todo.date)}">${helper.escapeHtml(todo.date)}</time>` : ''}</button>
        <button type="button" class="todo-done-btn" data-todo-complete title="완료로 옮기기">완료</button>
        <button type="button" class="todo-x" data-todo-delete title="지우기">✕</button>
      </li>`;
    }).join('')}</ul>`;
  }
  function todoDoneSimpleList(list) {
    return `<ul class="todo-list">${list.map(todo => `
      <li class="todo-line done" data-todo-id="${todo.id}">
        <label class="todo-line-check" title="완료 취소"><input type="checkbox" checked /><span class="todo-box done"></span></label>
        <span class="todo-line-text" title="${helper.escapeHtml(todo.text)}">${helper.escapeHtml(todo.text)}</span>
        ${todo.date ? `<time class="muted">${helper.escapeHtml(String(todo.date).slice(5).replace("-", "/"))}</time>` : ''}
        <time title="완료 ${helper.escapeHtml(helper.todoDoneLabel(todo))}">완료 ${helper.escapeHtml(helper.todoDoneShort(todo))}</time>
        <button type="button" class="todo-x" data-todo-purge title="영구 삭제">✕</button>
      </li>`).join('')}</ul>`;
  }

  // ── 일정 ────────────────────────────────────────────────
  // 같은 날짜끼리 묶고, 각 일정 행에는 날짜 옆에 일정명을 바로 붙여 한눈에 보이게 한다.
  function scheduleGroups(rows) {
    const groups = [];
    for (const item of rows) {
      const last = groups[groups.length - 1];
      if (last && last.date === item.date) last.items.push(item);
      else groups.push({ date: item.date, items: [item] });
    }
    return groups.map(group => `
    <div class="schedule-group">
      <div class="schedule-group-head">
        <b>${helper.escapeHtml(helper.scheduleDayTitle(group.date))}</b>
        ${helper.scheduleBadge(group.date) ? `<em class="schedule-badge">${helper.scheduleBadge(group.date)}</em>` : ''}
        <span class="schedule-group-count">${group.items.length}건</span>
      </div>
      ${group.items.map(item => {
        const shortDate = String(item.date || '').slice(5).replace('-', '/');
        return `
        <div class="schedule-row" data-schedule="${item.id}" data-date="${helper.escapeHtml(shortDate)}" title="${helper.escapeHtml(`${item.date} ${item.time || ''} · ${item.title}`)}">
          <span class="schedule-date">${helper.escapeHtml(shortDate)}</span>
          <div class="schedule-body">
            <b>${helper.escapeHtml(item.title)}</b>
            ${item.time ? `<small>${helper.escapeHtml(item.time)}</small>` : ''}
            ${item.memo ? `<small>${helper.escapeHtml(item.memo)}</small>` : ''}
          </div>
          <button type="button" class="schedule-more" data-row-menu title="수정·삭제">${helper.icon('more', 14)}</button>
        </div>`;
      }).join('')}
    </div>`).join('');
  }

  // ── 즐겨찾기 카드 ───────────────────────────────────────
  function shortcutGrid(list) {
    return list.map(item => `
    <div class="shortcut" data-shortcut="${item.id}" draggable="true">
      <a href="${helper.escapeHtml(helper.shortcutHref(item.url))}" target="_blank" rel="noopener noreferrer" title="${helper.escapeHtml(item.name)}">
        <b>${helper.escapeHtml(item.name)}</b>
      </a>
      <button type="button" class="shortcut-more" data-shortcut-edit title="제목·사이트 수정" aria-label="${helper.escapeHtml(item.name)} 제목·사이트 수정">${helper.icon('pencil', 13)}</button>
    </div>`).join('') + `
    <button type="button" class="shortcut add" id="shortcutAdd">${helper.icon('plus', 18)}<b>사이트 추가</b></button>`;
  }

  global.HANSOL_VIEWS = {
    setup,
    memoPanel, todoSimpleList, todoDoneSimpleList,
    scheduleGroups, shortcutGrid
  };
})(window);
