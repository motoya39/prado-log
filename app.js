// PRADO LOGで扱う6種類のメニュー設定です。
const categories = {
  wash: {
    label: "洗車記録",
    titlePlaceholder: "例：手洗い洗車",
    notePlaceholder: "使用したシャンプー、コーティング、気づいた汚れなど",
    details: [
      { key: "washMenu", label: "洗車メニュー", placeholder: "例：手洗い洗車＋簡易コート" },
      { key: "coating", label: "コーティング", placeholder: "例：撥水コート / なし" },
      { key: "cost", label: "費用", type: "number", placeholder: "例：2500" },
    ],
  },
  adblue: {
    label: "AdBlue補充記録",
    titlePlaceholder: "例：AdBlue補充",
    notePlaceholder: "補充量、購入場所、警告表示の有無など",
    details: [
      { key: "amount", label: "補充量", type: "number", placeholder: "例：10" },
      { key: "cost", label: "費用", type: "number", placeholder: "例：1800" },
      { key: "shop", label: "購入場所", placeholder: "例：カー用品店" },
    ],
  },
  oil: {
    label: "オイル交換・点検記録",
    titlePlaceholder: "例：エンジンオイル交換",
    notePlaceholder: "交換部品、点検内容、次回交換の目安など",
    details: [
      { key: "oilType", label: "オイル種類", placeholder: "例：DL-1 0W-30" },
      { key: "filter", label: "フィルター交換", type: "select", options: ["未選択", "あり", "なし"] },
      { key: "nextMileage", label: "次回目安距離", type: "number", placeholder: "例：55000" },
    ],
  },
  pressure: {
    label: "タイヤ空気圧メモ",
    titlePlaceholder: "例：空気圧チェック",
    notePlaceholder: "前輪、後輪、気温、積載状態など",
    details: [
      { key: "frontPressure", label: "前輪", type: "number", placeholder: "例：260" },
      { key: "rearPressure", label: "後輪", type: "number", placeholder: "例：260" },
      { key: "temperature", label: "気温", type: "number", placeholder: "例：22" },
    ],
  },
  custom: {
    label: "カスタム履歴",
    titlePlaceholder: "例：フロアマット交換",
    notePlaceholder: "メーカー、金額、取り付けメモなど",
    details: [
      { key: "part", label: "パーツ名", placeholder: "例：フロアマット" },
      { key: "maker", label: "メーカー", placeholder: "例：TRD" },
      { key: "cost", label: "費用", type: "number", placeholder: "例：12000" },
    ],
  },
  todo: {
    label: "次にやることリスト",
    titlePlaceholder: "例：ワイパーゴム交換",
    notePlaceholder: "優先度、必要な部品、予定日など",
    details: [
      { key: "priority", label: "優先度", type: "select", options: ["未設定", "高", "中", "低"] },
      { key: "dueDate", label: "予定日", type: "date" },
      { key: "cost", label: "予算", type: "number", placeholder: "例：3000" },
    ],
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
const detailFields = document.querySelector("#detail-fields");
const saveButton = document.querySelector("#save-record");
const cancelButton = document.querySelector("#cancel-edit");
const recordsList = document.querySelector("#records-list");
const latestList = document.querySelector("#latest-list");
const dashboardGrid = document.querySelector("#dashboard-grid");
const logPanel = document.querySelector("#log-panel");
const backupPanel = document.querySelector("#backup-panel");
const currentTitle = document.querySelector("#current-title");
const recordCount = document.querySelector("#record-count");
const searchInput = document.querySelector("#record-search");
const sortSelect = document.querySelector("#record-sort");
const exportButton = document.querySelector("#export-data");
const importButton = document.querySelector("#import-data");
const importFileInput = document.querySelector("#import-file");
const homeButton = document.querySelector("#home-button");
const quickAddButton = document.querySelector("#quick-add-button");
const backupButton = document.querySelector("#backup-button");
const menuButtons = document.querySelectorAll(".menu__button");

let activeCategory = "";
let records = loadRecords();
let pendingDeleteId = "";

// ページを開いた日付を最初から入力しておきます。
dateInput.value = getToday();
render();

// メニューボタンを押したときに、表示する記録カテゴリを切り替えます。
menuButtons.forEach((button) => {
  button.addEventListener("click", () => {
    openCategory(button.dataset.category);
  });
});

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
    details: collectDetailValues(),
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

cancelButton.addEventListener("click", resetForm);
searchInput.addEventListener("input", render);
sortSelect.addEventListener("change", render);
exportButton.addEventListener("click", exportRecords);
importButton.addEventListener("click", () => importFileInput.click());
importFileInput.addEventListener("change", importRecords);
homeButton.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
quickAddButton.addEventListener("click", () => openCategory(activeCategory || "wash"));
backupButton.addEventListener("click", () => backupPanel.scrollIntoView({ behavior: "smooth", block: "start" }));

function openCategory(categoryKey) {
  activeCategory = categoryKey;
  resetForm();
  render();
  logPanel.hidden = false;
  logPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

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
    const savedRecords = JSON.parse(savedText);
    return Array.isArray(savedRecords) ? savedRecords : [];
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
  renderDashboard();
  renderLatestRecords();

  if (!activeCategory) {
    logPanel.hidden = true;
    menuButtons.forEach((button) => button.classList.remove("is-active"));
    return;
  }

  const category = categories[activeCategory];
  const visibleRecords = getVisibleRecords();

  currentTitle.textContent = category.label;
  titleInput.placeholder = category.titlePlaceholder;
  noteInput.placeholder = category.notePlaceholder;
  recordCount.textContent = `${visibleRecords.length}件`;
  renderDetailFields();

  menuButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.category === activeCategory);
  });

  if (visibleRecords.length === 0) {
    recordsList.innerHTML = `<p class="empty-state">条件に合う記録がありません。<br>上のフォームから追加できます。</p>`;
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

// ホーム画面に管理状況の要点を表示します。
function renderDashboard() {
  const latestWash = getLatestByCategory("wash");
  const latestAdblue = getLatestByCategory("adblue");
  const latestOil = getLatestByCategory("oil");
  const openTodos = records.filter((record) => record.category === "todo" && !record.completed).length;

  dashboardGrid.innerHTML = [
    createDashboardItem("未完了TODO", `${openTodos}件`, openTodos ? "やることあり" : "すべて完了"),
    createDashboardItem("最新洗車", formatDashboardDate(latestWash), latestWash ? latestWash.title : "未記録"),
    createDashboardItem("AdBlue", formatDashboardDate(latestAdblue), latestAdblue ? latestAdblue.title : "未記録"),
    createDashboardItem("オイル・点検", formatDashboardDate(latestOil), latestOil ? latestOil.title : "未記録"),
  ].join("");
}

function createDashboardItem(label, value, hint) {
  return `
    <article class="dashboard-item">
      <p>${escapeHtml(label)}</p>
      <strong>${escapeHtml(value)}</strong>
      <span>${escapeHtml(hint)}</span>
    </article>
  `;
}

function getLatestByCategory(categoryKey) {
  return records
    .filter((record) => record.category === categoryKey)
    .sort((a, b) => getSortTime(b) - getSortTime(a))[0];
}

function formatDashboardDate(record) {
  return record ? formatDate(record.date) : "未記録";
}

// 現在のカテゴリに合う専用入力欄を作ります。
function renderDetailFields() {
  const fields = categories[activeCategory].details;

  detailFields.innerHTML = fields
    .map((field) => {
      if (field.type === "select") {
        const options = field.options.map((option) => `<option value="${escapeHtml(option)}">${escapeHtml(option)}</option>`).join("");
        return `
          <label>
            ${escapeHtml(field.label)}
            <select data-detail-key="${field.key}">${options}</select>
          </label>
        `;
      }

      return `
        <label>
          ${escapeHtml(field.label)}
          <input data-detail-key="${field.key}" type="${field.type || "text"}" ${field.type === "number" ? 'inputmode="numeric" min="0"' : ""} placeholder="${escapeHtml(field.placeholder || "")}" />
        </label>
      `;
    })
    .join("");
}

function collectDetailValues() {
  const details = {};

  detailFields.querySelectorAll("[data-detail-key]").forEach((field) => {
    details[field.dataset.detailKey] = field.value.trim();
  });

  return details;
}

function fillDetailValues(record) {
  renderDetailFields();

  detailFields.querySelectorAll("[data-detail-key]").forEach((field) => {
    field.value = record.details?.[field.dataset.detailKey] || "";
  });
}

function getVisibleRecords() {
  const query = searchInput.value.trim().toLowerCase();

  return records
    .filter((record) => record.category === activeCategory)
    .filter((record) => !query || getSearchText(record).includes(query))
    .sort(sortRecords);
}

function getSearchText(record) {
  return [
    record.date,
    record.mileage,
    record.title,
    record.note,
    ...Object.values(record.details || {}),
  ]
    .join(" ")
    .toLowerCase();
}

function sortRecords(a, b) {
  if (sortSelect.value === "date-asc") {
    return a.date.localeCompare(b.date);
  }

  if (sortSelect.value === "mileage-desc") {
    return Number(b.mileage || 0) - Number(a.mileage || 0);
  }

  return b.date.localeCompare(a.date);
}

// 1件分の記録カードをHTML文字列に変換します。
function createRecordHtml(record) {
  const mileageText = record.mileage ? `<span>${escapeHtml(record.mileage)} km</span>` : "";
  const detailText = createDetailHtml(record);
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
      ${detailText}
      ${noteText}
      <div class="record-card__actions">
        <button type="button" data-edit-id="${record.id}">編集</button>
        <button class="delete-button" type="button" data-delete-id="${record.id}">${deleteText}</button>
      </div>
    </article>
  `;
}

function createDetailHtml(record) {
  const fields = categories[record.category].details;
  const rows = fields
    .map((field) => {
      const value = record.details?.[field.key];
      return value ? `<span>${escapeHtml(field.label)}: ${escapeHtml(value)}</span>` : "";
    })
    .filter(Boolean)
    .join("");

  return rows ? `<div class="record-card__details">${rows}</div>` : "";
}

// 編集ボタンを押した記録をフォームに戻します。
function startEdit(id) {
  const record = records.find((item) => item.id === id);

  if (!record) {
    return;
  }

  activeCategory = record.category;
  editingIdInput.value = record.id;
  dateInput.value = record.date;
  mileageInput.value = record.mileage;
  titleInput.value = record.title;
  noteInput.value = record.note;
  saveButton.textContent = "記録を更新";
  cancelButton.hidden = false;
  logPanel.hidden = false;
  fillDetailValues(record);
  render();
  fillDetailValues(record);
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
  dateInput.value = getToday();
  saveButton.textContent = "記録を追加";
  cancelButton.hidden = true;
  if (activeCategory) {
    renderDetailFields();
  }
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

// 記録データをJSONファイルとして保存します。
function exportRecords() {
  const data = {
    app: "PRADO LOG",
    exportedAt: new Date().toISOString(),
    records,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `prado-log-backup-${getToday()}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

// JSONバックアップを読み込み、現在の記録と入れ替えます。
function importRecords() {
  const file = importFileInput.files[0];

  if (!file) {
    return;
  }

  const reader = new FileReader();

  reader.addEventListener("load", () => {
    try {
      const data = JSON.parse(reader.result);
      const importedRecords = Array.isArray(data) ? data : data.records;

      if (!Array.isArray(importedRecords)) {
        alert("読み込めるバックアップファイルではありません。");
        return;
      }

      if (!confirm("現在の記録をバックアップ内容に入れ替えますか？")) {
        return;
      }

      records = importedRecords;
      saveRecords();
      activeCategory = "";
      resetForm();
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      alert("バックアップファイルを読み込めませんでした。");
    } finally {
      importFileInput.value = "";
    }
  });

  reader.readAsText(file);
}

// 日付と更新日時を使って、新しい順に並べるための数値を作ります。
function getSortTime(record) {
  return new Date(record.updatedAt || record.date || 0).getTime();
}

function getToday() {
  return new Date().toISOString().slice(0, 10);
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
