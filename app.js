// PRADO LOGで扱う6種類のメニュー設定です。
const categories = {
  wash: {
    label: "洗車記録",
    titlePlaceholder: "例：手洗い洗車",
    notePlaceholder: "使用したシャンプー、コーティング、気づいた汚れなど",
  },
  adblue: {
    label: "AdBlue補充記録",
    titlePlaceholder: "例：AdBlue 10L補充",
    notePlaceholder: "補充量、購入場所、警告表示の有無など",
  },
  oil: {
    label: "オイル交換・点検記録",
    titlePlaceholder: "例：エンジンオイル交換",
    notePlaceholder: "交換部品、点検内容、次回交換の目安など",
  },
  pressure: {
    label: "タイヤ空気圧メモ",
    titlePlaceholder: "例：前後 260kPa",
    notePlaceholder: "前輪、後輪、気温、積載状態など",
  },
  custom: {
    label: "カスタム履歴",
    titlePlaceholder: "例：フロアマット交換",
    notePlaceholder: "メーカー、金額、取り付けメモなど",
  },
  todo: {
    label: "次にやることリスト",
    titlePlaceholder: "例：ワイパーゴム交換",
    notePlaceholder: "優先度、必要な部品、予定日など",
  },
};

// localStorageに保存するときの名前です。名前を固定すると次回も読み込めます。
const storageKey = "prado-log-records-v1";

const form = document.querySelector("#record-form");
const editingIdInput = document.querySelector("#editing-id");
const dateInput = document.querySelector("#record-date");
const mileageInput = document.querySelector("#record-mileage");
const titleInput = document.querySelector("#record-title");
const noteInput = document.querySelector("#record-note");
const saveButton = document.querySelector("#save-record");
const cancelButton = document.querySelector("#cancel-edit");
const recordsList = document.querySelector("#records-list");
const latestList = document.querySelector("#latest-list");
const logPanel = document.querySelector("#log-panel");
const currentTitle = document.querySelector("#current-title");
const recordCount = document.querySelector("#record-count");
const menuButtons = document.querySelectorAll(".menu__button");

let activeCategory = "";
let records = loadRecords();
let pendingDeleteId = "";

// ページを開いた日付を最初から入力しておきます。
dateInput.value = new Date().toISOString().slice(0, 10);
render();

// メニューボタンを押したときに、表示する記録カテゴリを切り替えます。
menuButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.category;
    resetForm();
    render();
    logPanel.hidden = false;
    logPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

// フォーム送信時に、新規追加または編集中の記録更新を行います。
form.addEventListener("submit", (event) => {
  event.preventDefault();

  const editingId = editingIdInput.value;
  const record = {
    id: editingId || createId(),
    category: activeCategory,
    date: dateInput.value,
    mileage: mileageInput.value.trim(),
    title: titleInput.value.trim(),
    note: noteInput.value.trim(),
    completed: getCompletedValue(editingId),
    updatedAt: new Date().toISOString(),
  };

  if (editingId) {
    records = records.map((item) => (item.id === editingId ? record : item));
  } else {
    records.unshift(record);
  }

  saveRecords();
  resetForm();
  render();
});

cancelButton.addEventListener("click", () => {
  resetForm();
});

// 新しい記録に付けるIDを作ります。
function createId() {
  if (window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID();
  }

  return `record-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// localStorageから記録を読み込みます。初回は空の配列を使います。
function loadRecords() {
  const savedText = localStorage.getItem(storageKey);

  if (!savedText) {
    return [];
  }

  try {
    return JSON.parse(savedText);
  } catch {
    return [];
  }
}

// 現在の記録をlocalStorageに保存します。
function saveRecords() {
  localStorage.setItem(storageKey, JSON.stringify(records));
}

// 画面全体を現在の状態に合わせて描き直します。
function render() {
  renderLatestRecords();

  if (!activeCategory) {
    logPanel.hidden = true;
    menuButtons.forEach((button) => button.classList.remove("is-active"));
    return;
  }

  const category = categories[activeCategory];
  const visibleRecords = records
    .filter((record) => record.category === activeCategory)
    .sort((a, b) => b.date.localeCompare(a.date));

  currentTitle.textContent = category.label;
  titleInput.placeholder = category.titlePlaceholder;
  noteInput.placeholder = category.notePlaceholder;
  recordCount.textContent = `${visibleRecords.length}件`;

  menuButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.category === activeCategory);
  });

  if (visibleRecords.length === 0) {
    recordsList.innerHTML = `<p class="empty-state">まだ記録がありません。<br>上のフォームから最初の1件を追加できます。</p>`;
    return;
  }

  recordsList.innerHTML = visibleRecords.map(createRecordHtml).join("");

  recordsList.querySelectorAll("[data-edit-id]").forEach((button) => {
    button.addEventListener("click", () => startEdit(button.dataset.editId));
  });

  recordsList.querySelectorAll("[data-delete-id]").forEach((button) => {
    button.addEventListener("click", () => deleteRecord(button.dataset.deleteId));
  });

  recordsList.querySelectorAll("[data-complete-id]").forEach((checkbox) => {
    checkbox.addEventListener("change", () => toggleTodoComplete(checkbox.dataset.completeId, checkbox.checked));
  });
}

// 1件分の記録カードをHTML文字列に変換します。
function createRecordHtml(record) {
  const mileageText = record.mileage ? `<span>${escapeHtml(record.mileage)} km</span>` : "";
  const noteText = record.note ? `<p class="record-card__note">${escapeHtml(record.note)}</p>` : "";
  const deleteText = pendingDeleteId === record.id ? "もう一度タップで削除" : "削除";
  const completeControl =
    record.category === "todo"
      ? `
        <label class="complete-control">
          <input type="checkbox" data-complete-id="${record.id}" ${record.completed ? "checked" : ""} />
          <span>${record.completed ? "完了済み" : "未完了"}</span>
        </label>
      `
      : "";

  return `
    <article class="record-card ${record.completed ? "is-complete" : ""}">
      <div class="record-card__meta">
        <span>${formatDate(record.date)}</span>
        <span>${escapeHtml(categories[record.category].label)}</span>
        ${mileageText}
      </div>
      <div class="record-card__main">
        <h3 class="record-card__title">${escapeHtml(record.title)}</h3>
        ${completeControl}
      </div>
      ${noteText}
      <div class="record-card__actions">
        <button type="button" data-edit-id="${record.id}">編集</button>
        <button class="delete-button" type="button" data-delete-id="${record.id}">${deleteText}</button>
      </div>
    </article>
  `;
}

// 編集ボタンを押した記録をフォームに戻します。
function startEdit(id) {
  const record = records.find((item) => item.id === id);

  if (!record) {
    return;
  }

  editingIdInput.value = record.id;
  dateInput.value = record.date;
  mileageInput.value = record.mileage;
  titleInput.value = record.title;
  noteInput.value = record.note;
  saveButton.textContent = "記録を更新";
  cancelButton.hidden = false;
  logPanel.hidden = false;
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

// 削除ボタンを2回押したら、対象の記録を取り除きます。
function deleteRecord(id) {
  if (pendingDeleteId !== id) {
    pendingDeleteId = id;
    render();
    return;
  }

  records = records.filter((record) => record.id !== id);
  pendingDeleteId = "";
  saveRecords();
  resetForm();
  render();
}

// TODOのチェック状態を保存します。
function toggleTodoComplete(id, completed) {
  records = records.map((record) => (record.id === id ? { ...record, completed, updatedAt: new Date().toISOString() } : record));
  saveRecords();
  render();
}

// フォームを新規追加モードに戻します。
function resetForm() {
  editingIdInput.value = "";
  pendingDeleteId = "";
  form.reset();
  dateInput.value = new Date().toISOString().slice(0, 10);
  saveButton.textContent = "記録を追加";
  cancelButton.hidden = true;
}

// ホーム画面に新しい記録を3件だけ表示します。
function renderLatestRecords() {
  const latestRecords = [...records]
    .sort((a, b) => getSortTime(b) - getSortTime(a))
    .slice(0, 3);

  if (latestRecords.length === 0) {
    latestList.innerHTML = `<p class="empty-state">まだ記録がありません。<br>メニューから最初の記録を追加できます。</p>`;
    return;
  }

  latestList.innerHTML = latestRecords.map(createLatestRecordHtml).join("");
}

// ホーム用の小さめカードを作ります。
function createLatestRecordHtml(record) {
  const mileageText = record.mileage ? `<span>${escapeHtml(record.mileage)} km</span>` : "";
  const completedText = record.category === "todo" ? `<span>${record.completed ? "完了" : "未完了"}</span>` : "";

  return `
    <article class="record-card record-card--compact ${record.completed ? "is-complete" : ""}">
      <div class="record-card__meta">
        <span>${formatDate(record.date)}</span>
        <span>${escapeHtml(categories[record.category].label)}</span>
        ${mileageText}
        ${completedText}
      </div>
      <h3 class="record-card__title">${escapeHtml(record.title)}</h3>
    </article>
  `;
}

// 編集中のTODOなら、元の完了状態を引き継ぎます。
function getCompletedValue(editingId) {
  if (activeCategory !== "todo") {
    return false;
  }

  const editingRecord = records.find((record) => record.id === editingId);
  return editingRecord ? Boolean(editingRecord.completed) : false;
}

// 日付と更新日時を使って、新しい順に並べるための数値を作ります。
function getSortTime(record) {
  return new Date(record.updatedAt || record.date || 0).getTime();
}

// 日付を日本語で読みやすい形式にします。
function formatDate(dateText) {
  if (!dateText) {
    return "日付なし";
  }

  return dateText.replaceAll("-", "/");
}

// 入力された文字を安全に画面へ表示するための変換です。
function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
