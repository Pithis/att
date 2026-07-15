/* Attendance Tracker - Unified JS
   Handles live clock, attendance calculations, storage, history, dashboard, and settings.
   Vanilla JavaScript only.
*/

// -------------------- Live Clock --------------------
setInterval(() => {
  const now = new Date();
  document.getElementById("current-date").textContent = now.toDateString();
  document.getElementById("current-time").textContent = now.toLocaleTimeString();
}, 1000);

// -------------------- Attendance Calculations --------------------
function calculateAttendance() {
  const punchIn = document.getElementById("punchIn").value;
  if (!punchIn) return;

  const breaks = [
    [document.getElementById("break1Out").value, document.getElementById("break1In").value],
    [document.getElementById("break2Out").value, document.getElementById("break2In").value],
    [document.getElementById("break3Out").value, document.getElementById("break3In").value]
  ];

  let totalBreakMs = 0;
  breaks.forEach(([out, inn]) => {
    if (out && inn) {
      const outDate = new Date(`1970-01-01T${out}`);
      const inDate = new Date(`1970-01-01T${inn}`);
      if (inDate > outDate) totalBreakMs += inDate - outDate;
    }
  });

  const punchDate = new Date(`1970-01-01T${punchIn}`);
  const leaveDate = new Date(punchDate.getTime() + (8*60*60*1000) + totalBreakMs);

  document.getElementById("breakTime").textContent = `${Math.floor(totalBreakMs/60000)}m`;
  document.getElementById("officeTime").textContent = `${8 + Math.floor(totalBreakMs/3600000)}h`;
  document.getElementById("leaveTime").textContent = leaveDate.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
  
  const officeEnd = new Date(`1970-01-01T22:00`);
  let timeSaved = officeEnd - leaveDate;
  if (timeSaved < 0) timeSaved = 0;
  document.getElementById("timeSaved").textContent = `${Math.floor(timeSaved/60000)}m`;

  // Countdown
  function updateCountdown() {
    const now = new Date();
    let diff = leaveDate - now;
    if (diff <= 0) {
      document.getElementById("countdown").textContent = "Congratulations! You can leave now.";
      if (Notification.permission === "granted") {
        new Notification("Attendance Tracker", { body: "You completed 8 working hours!" });
      }
      clearInterval(countdownInterval);
    } else {
      const h = Math.floor(diff/3600000);
      const m = Math.floor((diff%3600000)/60000);
      const s = Math.floor((diff%60000)/1000);
      document.getElementById("countdown").textContent = `${h}h ${m}m ${s}s`;
    }
  }
  const countdownInterval = setInterval(updateCountdown, 1000);
}

document.querySelectorAll("input").forEach(inp => inp.addEventListener("change", calculateAttendance));

// -------------------- Storage --------------------
function saveAttendance(record) {
  let data = JSON.parse(localStorage.getItem("attendance")) || [];
  data.push(record);
  // Keep only 90 days
  const cutoff = Date.now() - 90*24*60*60*1000;
  data = data.filter(r => new Date(r.date).getTime() >= cutoff);
  localStorage.setItem("attendance", JSON.stringify(data));
}

// -------------------- History --------------------
function loadHistory() {
  const data = JSON.parse(localStorage.getItem("attendance")) || [];
  const table = document.getElementById("historyTable");
  if (!table) return;
  data.forEach(r => {
    const row = table.insertRow();
    row.insertCell().textContent = r.date;
    row.insertCell().textContent = r.punchIn;
    row.insertCell().textContent = r.breakTime;
    row.insertCell().textContent = r.officeTime;
    row.insertCell().textContent = r.leaveTime;
    row.insertCell().textContent = r.timeSaved;
    row.insertCell().textContent = r.status;
  });
}

// -------------------- Dashboard --------------------
function loadDashboard() {
  const data = JSON.parse(localStorage.getItem("attendance")) || [];
  if (!data.length) return;
  document.getElementById("totalDays").textContent = data.length;
  // Example: average punch in
  const avgPunch = new Date(
    data.map(r => new Date(`1970-01-01T${r.punchIn}`))
        .reduce((a,b)=>a+b.getTime(),0)/data.length
  );
  document.getElementById("avgPunch").textContent = avgPunch.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
}

// -------------------- Settings --------------------
function loadSettings() {
  const settings = JSON.parse(localStorage.getItem("settings")) || {
    officeStart: "13:00",
    officeEnd: "22:00",
    requiredHours: 8,
    breaks: 3,
    theme: "dark",
    notifications: true
  };
  document.body.classList.toggle("light", settings.theme === "light");
}

function saveSettings(newSettings) {
  localStorage.setItem("settings", JSON.stringify(newSettings));
  loadSettings();
}

// -------------------- Init --------------------
document.addEventListener("DOMContentLoaded", () => {
  loadSettings();
  if ("Notification" in window && Notification.permission !== "granted") {
    Notification.requestPermission();
  }
});
