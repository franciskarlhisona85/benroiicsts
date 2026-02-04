// ===== CONFIG =====
const googleSheetsUrl = "https://script.google.com/macros/s/AKfycbzOz9eoqZcjOCvKrqVR8slN05lf1hDFCg5obpp3CLHanb9xgYUB9Pdtz2ALREBvmO9-TQ/exec";

const cancelBtn = document.querySelector(".btn.cancel");
const saveBtn = document.getElementById("saveBtn");
const toast = document.getElementById("toast");
const dataGrid = document.getElementById("dataGrid").querySelector("tbody");

let currentEditingRow = null; // Track row being edited

// ===== COLLECT FORM DATA =====
function collectFormData() {
  const fileInput = document.getElementById("fileInput");
  const files = Array.from(fileInput.files);

  return {
    serial: generateSerial(),
    client: document.getElementById("client").value,
    gender: document.getElementById("GENDER").value,
    typeOfDocument: document.getElementById("TYPEOFDOCUMENT").value,
    document: document.getElementById("document").value,
    dateReceivedOD: document.getElementById("dateReceivedOD").value,
    dateRoutedPenro: document.getElementById("dateRoutedPenro").value,
    dateReleasedPenro: document.getElementById("dateReleasedPenro").value,
    division: document.getElementById("division").value,
    dateReleased: document.getElementById("dateReleased").value,
    receivedBy: document.getElementById("personnel").value,
    files: files,
    fileUrls: []
  };
}

// ===== CLEAR FORM =====
function clearForm() {
  document.querySelectorAll("input").forEach(input => (input.value = ""));
  document.getElementById("fileInput").value = "";
}

// ===== SEND SINGLE ROW TO GOOGLE SHEETS =====
async function sendRowToGoogleSheets(d) {
  const filesBase64 = await Promise.all(



    
    d.files.map(
      file =>
        new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve({ name: file.name, base64: reader.result });
          reader.onerror = err => reject(err);
          reader.readAsDataURL(file);
        })
    )
  );

  const payload = { ...d, files: filesBase64 };

  const res = await fetch(googleSheetsUrl, {
    method: "POST",
    body: JSON.stringify(payload)
  });

  const result = await res.json();

  if (result.status === "success") {
    d.fileUrls = result.fileUrls || [];
    return d.fileUrls;
  } else {
    throw new Error(result.message || "Unknown error");
  }
}

// ===== POPULATE FORM FOR EDITING =====
function populateForm(d) {
  document.getElementById("client").value = d.client;
  document.getElementById("GENDER").value = d.gender;
  document.getElementById("TYPEOFDOCUMENT").value = d.typeOfDocument;
  document.getElementById("document").value = d.document;
  document.getElementById("dateReceivedOD").value = d.dateReceivedOD;
  document.getElementById("dateRoutedPenro").value = d.dateRoutedPenro;
  document.getElementById("dateReleasedPenro").value = d.dateReleasedPenro;
  document.getElementById("division").value = d.division;
  document.getElementById("dateReleased").value = d.dateReleased;
  document.getElementById("personnel").value = d.receivedBy;
}

// ===== ADD ROW TO TABLE =====
function addRowToTable(d) {
  const table = document.getElementById("dataGrid");
  const tbody = table.tBodies[0] || table.createTBody();
  const row = tbody.insertRow();
  populateRow(row, d);
}

// ===== UPDATE EXISTING ROW =====
function updateRow(row, d) {
  populateRow(row, d);
}

// ===== POPULATE ROW WITH DATA & BUTTONS =====
function populateRow(row, d) {
  row.innerHTML = "";

  row.insertCell().textContent = d.serial || "";
  row.insertCell().textContent = d.client;
  row.insertCell().textContent = d.gender;
  row.insertCell().textContent = d.typeOfDocument;
  row.insertCell().textContent = d.document;
  row.insertCell().textContent = d.dateReceivedOD;
  row.insertCell().textContent = d.dateRoutedPenro;
  row.insertCell().textContent = d.dateReleasedPenro;
  row.insertCell().textContent = d.division;
  row.insertCell().textContent = d.dateReleased;
  row.insertCell().textContent = d.receivedBy;

  row.insertCell().textContent =
    d.files.length
      ? d.files.map(f => f.name).join(", ")
      : d.fileUrls.length
      ? d.fileUrls.map(url => url.split("/").pop()).join(", ")
      : "-";

  const actionCell = row.insertCell();

  const openBtn = document.createElement("button");
  openBtn.textContent = "OPEN";
  openBtn.className = "table-btn open-btn";
  openBtn.onclick = () => {
    if (d.fileUrls.length) {
      d.fileUrls.forEach(url => window.open(url, "_blank"));
    } else if (d.files.length) {
      d.files.forEach(f => window.open(URL.createObjectURL(f), "_blank"));
    } else {
      alert("No file to open");
    }
  };

  const updateBtn = document.createElement("button");
  updateBtn.textContent = "UPDATE";
  updateBtn.className = "table-btn edit-btn";
  updateBtn.onclick = () => {
    currentEditingRow = row;
    populateForm(d);
  };

  const deleteBtn = document.createElement("button");
  deleteBtn.textContent = "DELETE";
  deleteBtn.className = "table-btn delete-btn";
  deleteBtn.onclick = () => row.remove();

  const sendBtn = document.createElement("button");
sendBtn.textContent = "SEND";
sendBtn.className = "table-btn send-btn";
sendBtn.onclick = () => {
  sendBtn.disabled = true;
  const savingPromise = sendRowToGoogleSheets(d);
  
  // Use your custom toast notification
  showSaveNotification(row, d.files.map(f => f.name), savingPromise);

  savingPromise.finally(() => (sendBtn.disabled = false));
  };

  actionCell.append(openBtn, updateBtn, deleteBtn, sendBtn);
}

// ===== SAVE BUTTON HANDLER =====
saveBtn.addEventListener("click", function () {
  const data = collectFormData();

  if (currentEditingRow) {
    updateRow(currentEditingRow, data);
    currentEditingRow = null;
  } else {
    addRowToTable(data);
  }

  clearForm();
});

// ===== CANCEL BUTTON =====
cancelBtn.addEventListener("click", function (e) {
  e.preventDefault();

  document.querySelectorAll("input[type='text']").forEach(i => (i.value = ""));
  document
    .querySelectorAll("input[type='date'], input[type='time'], input[type='datetime-local']")
    .forEach(i => (i.value = ""));
  document.querySelectorAll("select").forEach(i => (i.selectedIndex = 0));

  const fileInput = document.getElementById("fileInput");
  if (fileInput) fileInput.value = "";

  document.querySelectorAll(".flatpickr").forEach(p => {
    if (p._flatpickr) p._flatpickr.clear();
  });

  currentEditingRow = null;
});

// ===== FILTER =====
function filterTable() {
  const searchValue = document.getElementById("searchBox").value.toLowerCase();
  const rows = document.getElementById("dataGrid").tBodies[0].rows;

  for (let i = 0; i < rows.length; i++) {
    rows[i].style.display = rows[i].innerText
      .toLowerCase()
      .includes(searchValue)
      ? ""
      : "none";
  }
}

// ===== SERIAL GENERATOR =====
function generateSerial() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let serial = "";

  for (let i = 0; i < 7; i++) {
    serial += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return serial;
}






function showSaveNotification(rowToRemove, fileNames = [], savingPromise) {
  const modal = document.getElementById("saveNotification");
  const spinner = modal.querySelector(".spinner");
  const checkmark = modal.querySelector(".checkmark");
  const message = modal.querySelector(".message");
  const okBtn = modal.querySelector("#notificationOkBtn");

  // Reset modal state
  spinner.style.display = "block";
  checkmark.style.opacity = 0;
  message.textContent = "Sending...";
  modal.classList.add("show");
  okBtn.style.display = "none";

  // Wait for the saving promise
  savingPromise.then(result => {
    spinner.style.display = "none";
    checkmark.style.opacity = 1;
    message.textContent = "Send Successfully";
    okBtn.style.display = "block";
  }).catch(err => {
    spinner.style.display = "none";
    checkmark.style.opacity = 0;
    message.textContent = "Failed to send!\n" + err.message;
    okBtn.style.display = "block";
  });

  // OK button closes modal and optionally removes row
  okBtn.onclick = () => {
    modal.classList.remove("show");
    if (rowToRemove) rowToRemove.remove();
  };
}