const googleSheetsUrl =
  "https://script.google.com/macros/s/AKfycbxOGPXIYkIZ1qXJ-ay8nkpQYY4W5A1_ZP51dN_jnGwVOZhlfFobcVpp0QSFMZSXaY6Xfg/exec";

const audio = new Audio("RINGTONE/RINGTONE.mp3"); // Ringtone for new data
const tableBody = document.querySelector("#dataGrid tbody");
const rowModal = document.getElementById("rowModal");
const closeRowModalBtn = document.getElementById("closeRowModalBtn");
const rowDataContainer = document.getElementById("rowDataContainer");

let lastRowCount = 0;

let isSearching = false;
const AUTO_REFRESH_INTERVAL = 5000;

// ===== Load Data =====
async function loadDataFromSheet() {
  try {
    const res = await fetch(googleSheetsUrl);
    const rows = await res.json();

    if (!rows || rows.length === 0) return;

    // Sort by latest date first
    rows.sort((a, b) => parseDate(b["DATE RECEIVED OD"]) - parseDate(a["DATE RECEIVED OD"]));

    // Detect new data
    if (rows.length > lastRowCount) {
      audio.play().catch(() => console.log("Audio play blocked"));
      showNotification("New data received!");
    }
    lastRowCount = rows.length;

    // Clear table
    tableBody.innerHTML = "";

    // Render table rows
    rows.forEach((d, index) => {
      const tr = document.createElement("tr");

      tr.innerHTML = `
        <td>${index + 1}</td>
        <td>${d["SERIAL NUMBER"] || "-"}</td>
        <td>${d["CLIENT"] || "-"}</td>
        <td>${d["GENDER"] || "-"}</td>
        <td>${d["TYPE OF DOCUMENT"] || "-"}</td>
        <td>${d["DOCUMENT"] || "-"}</td>
        <td>${d["OUTCOME"] || "-"}</td>
        <td>${d["PERSONNEL IN-CHARGE"] || "-"}</td>
        <td>${d["REMARKS"] || "-"}</td>
        <td>${formatDateTime(d["DATE RECEIVED OD"])}</td>
        <td>${formatDateTime(d["DATE ROUTED TO PENRO"])}</td>
        <td>${formatDateTime(d["DATE RELEASED PENRO"])}</td>
        <td>${d["DIVISION"] || "-"}</td>
        <td>${formatDateTime(d["DATE RELEASED"])}</td>
        <td>${d["FILE URL"] || "-"}</td>
        <td><button class="open-btn" data-file="${d["FILE URL"] || ""}">Open</button></td>
      `;

      // Highlight new row
      if (index >= lastRowCount) {
        tr.classList.add("new-row");
        setTimeout(() => tr.classList.remove("new-row"), 5000);
      }

      tableBody.appendChild(tr);
    });

    setupRowEvents(); // Attach click events after rendering
  } catch (error) {
    console.error("Failed to load data:", error);
  }
}

// ===== Row Events =====
function setupRowEvents() {
  // Open file buttons
  document.querySelectorAll(".open-btn").forEach(btn => {
    btn.addEventListener("click", e => {
      const fileIdOrUrl = e.target.dataset.file;
      if (!fileIdOrUrl || fileIdOrUrl === "-") {
        alert("No file available for this record.");
        return;
      }
      let url = fileIdOrUrl.startsWith("http")
        ? fileIdOrUrl
        : `https://drive.google.com/file/d/${fileIdOrUrl}/view`;
      window.open(url, "_blank");
    });
  });

  // Row click
  tableBody.querySelectorAll("tr").forEach(tr => {
    tr.addEventListener("click", e => {
      if (e.target.tagName.toLowerCase() === "button") return; // ignore buttons

      const cells = tr.querySelectorAll("td");
      const rowData = {
        serialNumber: cells[1].innerText,
        client: cells[2].innerText,
        gender: cells[3].innerText,
        typeOfDoc: cells[4].innerText,
        document: cells[5].innerText,
        dateReceivedOD: cells[9].innerText,
        dateRoutedPenro: cells[10].innerText,
        dateReleasedPenro: cells[11].innerText,
        division: cells[12].innerText,
        dateReleased: cells[13].innerText,
        outcome: cells[6].innerText,
        personnel: cells[7].innerText,
        remarks: cells[8].innerText,
        fileUrl: cells[14].innerText
      };

      // Show row modal
      rowDataContainer.innerHTML = `
        <p><strong>SERIAL NO.:</strong> ${rowData.serialNumber}</p>
        <p><strong>CLIENT:</strong> ${rowData.client}</p>
        <p><strong>GENDER:</strong> ${rowData.gender}</p>
        <p><strong>TYPE OF DOCUMENT:</strong> ${rowData.typeOfDoc}</p>
        <p><strong>DOCUMENT:</strong> ${rowData.document}</p>
        <p><strong>DATE RECEIVED OD:</strong> ${rowData.dateReceivedOD}</p>
        <p><strong>DATE ROUTED TO PENRO:</strong> ${rowData.dateRoutedPenro}</p>
        <p><strong>DATE RELEASED TO PENRO:</strong> ${rowData.dateReleasedPenro}</p>
        <p><strong>DIVISION:</strong> ${rowData.division}</p>
        <p><strong>DATE RELEASED:</strong> ${rowData.dateReleased}</p>
        <p><strong>OUTCOME:</strong> ${rowData.outcome}</p>
        <p><strong>PERSONNEL IN-CHARGED:</strong> ${rowData.personnel}</p>
        <p><strong>REMARKS:</strong> ${rowData.remarks}</p>
        <p><strong>File URL:</strong> ${rowData.fileUrl}</p>
      `;
      rowModal.classList.add("show");
    });
  });
}

// ===== Close Modal =====
closeRowModalBtn.addEventListener("click", () => {
  rowModal.classList.remove("show");
});

// ===== Filter/Search =====
function filterTable() {
  const searchBox = document.getElementById("searchBox");
  const searchValue = searchBox.value.toLowerCase();
  const rows = Array.from(tableBody.rows);

  isSearching = searchValue.length > 0; // 👈 important

  let visibleIndex = 1;

  rows.forEach(row => {
    const matches = row.innerText.toLowerCase().includes(searchValue);
    row.style.display = matches ? "" : "none";

    if (matches) {
      row.cells[0].innerText = visibleIndex++;
    }
  });
}


// ===== Auto Refresh =====
function startAutoUpdate() {
  setInterval(() => {
    if (!isSearching) {
      loadDataFromSheet();
    }
  }, AUTO_REFRESH_INTERVAL);
}
// ===== Parse & Format Dates =====
function parseDate(value) {
  if (!value) return new Date(0);
  const parsed = new Date(value);
  if (!isNaN(parsed)) return parsed;
  const parts = value.match(/(\d+)/g);
  if (!parts) return new Date(0);
  const [month, day, year, hour = 0, min = 0] = parts;
  return new Date(year, month - 1, day, hour, min);
}

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (isNaN(date)) return "-";
  let day = String(date.getDate()).padStart(2, "0");
  let month = String(date.getMonth() + 1).padStart(2, "0");
  let year = date.getFullYear();
  let hours = date.getHours();
  let minutes = String(date.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${day}/${month}/${year} - ${hours}:${minutes}${ampm}`;
}

// ===== Notification =====
function showNotification(message) {
  const notif = document.createElement("div");
  notif.innerText = message;
  notif.style.cssText = `
    position:fixed; top:20px; right:20px;
    background:#4CAF50; color:#fff;
    padding:12px 20px; border-radius:8px;
    box-shadow:0 4px 6px rgba(0,0,0,0.2);
    z-index:9999; font-family:Arial,sans-serif;
    font-size:14px; opacity:0; transition:opacity 0.5s;
  `;
  document.body.appendChild(notif);
  setTimeout(() => (notif.style.opacity = 1), 50);
  setTimeout(() => { notif.style.opacity = 0; setTimeout(() => notif.remove(), 500); }, 4000);
}

// ===== Init =====
document.addEventListener("DOMContentLoaded", () => {
  loadDataFromSheet();
  startAutoUpdate();
});