/* ============================================================
   TaskFlow Earn — starter app
   Real auth + real database (Firebase free tier).
   Coins are 100% real inside this app's database.
   IMPORTANT: turning coins into real cash still requires YOU
   (the admin) to manually pay the user via EasyPaisa/JazzCash/Bank
   after checking their withdrawal request — this app does not
   move real money by itself. See README.md for the ad-revenue plan.
   ============================================================ */

// ---- Sample tasks (edit / add your own here) ----
const TASKS = [
  { id: "t1", title: "Travel Destinations Reel", desc: "Watch a short travel reel", reward: 25, seconds: 40, icon: "🎥", color: "linear-gradient(135deg,#a855f7,#6d28d9)" },
  { id: "t2", title: "Product Review Video", desc: "Watch a quick product review", reward: 15, seconds: 25, icon: "▶️", color: "linear-gradient(135deg,#ff5c5c,#c92a2a)" },
  { id: "t3", title: "App Discovery Clip", desc: "Watch a short app showcase", reward: 20, seconds: 30, icon: "📱", color: "linear-gradient(135deg,#e040fb,#8e24aa)" },
  { id: "t4", title: "Exclusive Brand Partnership", desc: "Premium members only — bigger reward", reward: 100, seconds: 45, icon: "👑", color: "linear-gradient(135deg,#f0b429,#d69516)", premiumOnly: true },
];

let currentUser = null;
let currentUserData = null;
let currentView = "home";

// ---- DOM refs ----
const authScreen = document.getElementById("auth-screen");
const appShell = document.getElementById("app-shell");
const authEmail = document.getElementById("auth-email");
const authPassword = document.getElementById("auth-password");
const authError = document.getElementById("auth-error");
const authSubtitle = document.getElementById("auth-subtitle");
const authSubmitBtn = document.getElementById("auth-submit-btn");
const authToggleLink = document.getElementById("auth-toggle-link");
const authToggleText = document.getElementById("auth-toggle-text");

let isSignupMode = false;

// If someone opened the app via a shared referral link (?ref=CODE),
// pre-fill the code and switch straight to the Sign Up form.
const urlParams = new URLSearchParams(window.location.search);
const refFromUrl = urlParams.get("ref");
if (refFromUrl) {
  isSignupMode = true;
  document.getElementById("auth-referral").value = refFromUrl;
  document.getElementById("auth-referral").classList.remove("hidden");
  authSubtitle.textContent = "Create your account";
  authSubmitBtn.textContent = "Sign Up";
  authToggleText.textContent = "Already have an account?";
  authToggleLink.textContent = "Log in";
}

authToggleLink.addEventListener("click", (e) => {
  e.preventDefault();
  isSignupMode = !isSignupMode;
  authSubtitle.textContent = isSignupMode ? "Create your account" : "Log in to continue";
  authSubmitBtn.textContent = isSignupMode ? "Sign Up" : "Log In";
  authToggleText.textContent = isSignupMode ? "Already have an account?" : "No account?";
  authToggleLink.textContent = isSignupMode ? "Log in" : "Sign up";
  document.getElementById("auth-referral").classList.toggle("hidden", !isSignupMode);
  authError.textContent = "";
});

authSubmitBtn.addEventListener("click", async () => {
  const email = authEmail.value.trim();
  const password = authPassword.value;
  authError.textContent = "";
  if (!email || !password) { authError.textContent = "Please fill both fields"; return; }

  try {
    if (isSignupMode) {
      const referralInput = document.getElementById("auth-referral").value.trim().toUpperCase();
      const cred = await auth.createUserWithEmailAndPassword(email, password);
      const myReferralCode = "TF" + cred.user.uid.slice(0, 6).toUpperCase();

      let startingCoins = 0;
      let referredBy = null;

      if (referralInput) {
        const referrerSnap = await db.collection("users").where("referralCode", "==", referralInput).limit(1).get();
        if (!referrerSnap.empty) {
          const referrerDoc = referrerSnap.docs[0];
          referredBy = referrerDoc.id;
          startingCoins = 20; // bonus for the new user who used a code
          // Reward the referrer
          await db.collection("users").doc(referrerDoc.id).update({
            coins: (referrerDoc.data().coins || 0) + 50,
            referralCount: (referrerDoc.data().referralCount || 0) + 1,
            referralEarned: (referrerDoc.data().referralEarned || 0) + 50
          });
        }
      }

      await db.collection("users").doc(cred.user.uid).set({
        email, coins: startingCoins, role: "user", completedTasks: [], createdAt: Date.now(),
        referralCode: myReferralCode, referredBy, referralCount: 0, referralEarned: 0
      });
    } else {
      await auth.signInWithEmailAndPassword(email, password);
    }
  } catch (err) {
    authError.textContent = err.message;
  }
});

document.getElementById("logout-btn").addEventListener("click", () => auth.signOut());
document.getElementById("profile-btn").addEventListener("click", () => switchView("profile"));
document.getElementById("profile-refer-btn").addEventListener("click", () => switchView("refer"));
document.getElementById("refer-back-btn").addEventListener("click", () => switchView("profile"));
document.getElementById("profile-admin-btn").addEventListener("click", () => switchView("admin"));
document.getElementById("admin-back-btn").addEventListener("click", () => switchView("profile"));
document.getElementById("premium-back-btn").addEventListener("click", () => switchView("home"));

// ---- Auth state listener: drives the whole app ----
auth.onAuthStateChanged(async (user) => {
  if (user) {
    currentUser = user;
    const doc = await db.collection("users").doc(user.uid).get();
    currentUserData = doc.data();
    authScreen.classList.add("hidden");
    appShell.classList.remove("hidden");
    document.getElementById("profile-admin-btn").classList.toggle("hidden", currentUserData.role !== "admin");
    renderHeader();
    renderStreak();
    renderTasks();
    renderWallet();
    if (currentUserData.role === "admin") renderAdmin();
  } else {
    currentUser = null;
    currentUserData = null;
    appShell.classList.add("hidden");
    authScreen.classList.remove("hidden");
  }
});

// ---- Bottom nav ----
document.querySelectorAll(".nav-btn[data-view]").forEach(btn => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

function switchView(view) {
  currentView = view;
  document.querySelectorAll(".view").forEach(v => v.classList.add("hidden"));
  document.getElementById("view-" + view).classList.remove("hidden");
  document.querySelectorAll(".nav-btn[data-view]").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  if (view === "wallet") renderWallet();
  if (view === "admin") renderAdmin();
  if (view === "refer") renderRefer();
  if (view === "ranks") renderRanks();
  if (view === "games") renderGames();
  if (view === "profile") renderProfile();
  if (view === "premium") renderPremium();
}

let balanceHidden = false;

function renderHeader() {
  document.getElementById("header-coins").textContent = currentUserData.coins || 0;
  document.getElementById("home-balance-num").textContent = balanceHidden ? "••••" : (currentUserData.coins || 0);

  const namePart = (currentUserData.email || "").split("@")[0];
  document.getElementById("home-first-name").textContent = namePart;
  const welcomeEl = document.getElementById("home-welcome-name");
  if (welcomeEl) welcomeEl.textContent = `Welcome Back!`;

  // Track how many coins were earned "today" (resets the baseline once per day)
  const today = todayStr();
  if (currentUserData.todayStartDate !== today) {
    currentUserData.todayStartDate = today;
    currentUserData.todayStartCoins = currentUserData.coins || 0;
    db.collection("users").doc(currentUser.uid).update({
      todayStartDate: today,
      todayStartCoins: currentUserData.coins || 0
    });
  }
  const earnedToday = Math.max(0, (currentUserData.coins || 0) - (currentUserData.todayStartCoins || 0));
  document.getElementById("balance-today-line").textContent = `↗ +${earnedToday} (Today)`;

  const avatarHtml = (el) => {
    if (currentUserData.avatarPic) {
      el.style.backgroundImage = `url(${currentUserData.avatarPic})`;
      el.style.backgroundSize = "cover";
      el.style.backgroundPosition = "center";
      el.textContent = "";
    } else {
      el.style.backgroundImage = "none";
      el.textContent = "👤";
    }
  };
  avatarHtml(document.getElementById("profile-btn"));
  avatarHtml(document.getElementById("greeting-avatar"));

  const premiumBanner = document.getElementById("premium-banner-btn");
  if (premiumBanner) premiumBanner.classList.toggle("hidden", !!currentUserData.isPremium);
}

document.getElementById("balance-eye-btn").addEventListener("click", () => {
  balanceHidden = !balanceHidden;
  document.getElementById("home-balance-num").textContent = balanceHidden ? "••••" : (currentUserData.coins || 0);
});

document.getElementById("bell-btn").addEventListener("click", () => {
  alert("🔔 No new notifications yet — check back soon!");
});

document.getElementById("premium-banner-btn").addEventListener("click", () => switchView("premium"));

document.getElementById("hero-start-btn").addEventListener("click", () => {
  document.getElementById("tasks-section-heading").scrollIntoView({ behavior: "smooth" });
});
document.getElementById("home-withdraw-btn").addEventListener("click", () => switchView("wallet"));
document.getElementById("ig-bonus-btn").addEventListener("click", () => {
  document.getElementById("streak-card").scrollIntoView({ behavior: "smooth" });
});
document.getElementById("ig-tasks-btn").addEventListener("click", () => {
  document.getElementById("tasks-section-heading").scrollIntoView({ behavior: "smooth" });
});
document.getElementById("ig-invite-btn").addEventListener("click", () => switchView("refer"));
document.getElementById("ig-ranks-btn").addEventListener("click", () => switchView("ranks"));

// ---- DAILY LOGIN STREAK ----
const STREAK_REWARDS = [5, 10, 15, 20, 25, 30, 50]; // Day 1..7, then cycles back to Day 1

function todayStr() {
  return new Date().toISOString().slice(0, 10); // "2026-07-03"
}
function yesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

function renderStreak() {
  const streak = currentUserData.streak || 0;
  const lastCheckIn = currentUserData.lastCheckIn || null;
  const alreadyClaimedToday = lastCheckIn === todayStr();

  // What day of the 7-day cycle are we on for display purposes?
  const displayDay = alreadyClaimedToday
    ? ((streak - 1) % 7) + 1
    : (streak % 7) + 1;

  document.getElementById("streak-day-label").textContent = `Day ${displayDay} / 7`;

  const rowEl = document.getElementById("streak-days-row");
  rowEl.innerHTML = "";
  for (let i = 1; i <= 7; i++) {
    const dot = document.createElement("div");
    const isDone = i < displayDay || (i === displayDay && alreadyClaimedToday);
    const isToday = i === displayDay && !alreadyClaimedToday;
    dot.className = "streak-dot" + (isDone ? " done" : "") + (isToday ? " today" : "");
    dot.innerHTML = `<span class="streak-dot-num">${i}</span><span class="streak-dot-coin">+${STREAK_REWARDS[i - 1]}</span>`;
    rowEl.appendChild(dot);
  }

  const btn = document.getElementById("streak-claim-btn");
  if (alreadyClaimedToday) {
    btn.textContent = "✓ Claimed Today — Come back tomorrow!";
    btn.disabled = true;
    btn.classList.add("streak-claimed");
  } else {
    btn.textContent = `Claim Today's Reward (+${STREAK_REWARDS[displayDay - 1]} coins)`;
    btn.disabled = false;
    btn.classList.remove("streak-claimed");
  }
}

document.getElementById("streak-claim-btn").addEventListener("click", async () => {
  const today = todayStr();
  if (currentUserData.lastCheckIn === today) return; // already claimed

  let newStreak;
  if (currentUserData.lastCheckIn === yesterdayStr()) {
    newStreak = (currentUserData.streak || 0) + 1; // continued the streak
  } else {
    newStreak = 1; // missed a day, or first time ever — restart
  }

  const rewardIndex = ((newStreak - 1) % 7);
  const reward = STREAK_REWARDS[rewardIndex];
  const newCoins = (currentUserData.coins || 0) + reward;

  await db.collection("users").doc(currentUser.uid).update({
    coins: newCoins,
    streak: newStreak,
    lastCheckIn: today
  });

  currentUserData.coins = newCoins;
  currentUserData.streak = newStreak;
  currentUserData.lastCheckIn = today;

  renderHeader();
  renderStreak();
});

// ---- TASKS ----
function renderTasks() {
  const list = document.getElementById("task-list");
  list.innerHTML = "";
  TASKS.forEach(task => {
    const done = (currentUserData.completedTasks || []).includes(task.id);
    const locked = task.premiumOnly && !currentUserData.isPremium;
    const card = document.createElement("div");
    card.className = "task-row-card" + (locked ? " task-locked" : "");
    card.innerHTML = `
      <span class="task-icon-square" style="background:${task.color}">${locked ? "🔒" : task.icon}</span>
      <div class="task-row-info">
        <p class="task-row-title">${task.title}</p>
        <p class="task-row-desc">${locked ? "Unlock with Premium 👑" : task.desc}</p>
      </div>
      <div class="task-row-right">
        ${locked
          ? `<button class="task-unlock-btn" data-goto="premium">Unlock</button>`
          : done
            ? `<span class="task-reward-pill done">✓ Done</span>`
            : `<span class="task-reward-pill">+${task.reward} 🪙</span>`}
        ${(!locked && !done)
          ? `<button class="task-chevron-btn" data-id="${task.id}">›</button>`
          : ""}
      </div>`;
    list.appendChild(card);
  });
  list.querySelectorAll(".task-chevron-btn").forEach(btn => {
    btn.addEventListener("click", () => startTask(btn.dataset.id));
  });
  list.querySelectorAll(".task-unlock-btn").forEach(btn => {
    btn.addEventListener("click", () => switchView("premium"));
  });
}

function startTask(taskId) {
  const task = TASKS.find(t => t.id === taskId);
  const modal = document.getElementById("task-modal");
  const adSlot = document.getElementById("ad-slot");
  const timerEl = document.getElementById("task-timer");
  document.getElementById("task-modal-title").textContent = task.title;

  let remaining = task.seconds;
  timerEl.textContent = remaining;
  modal.classList.remove("hidden");
  adSlot.classList.remove("hidden"); // real AdSense ad shows here once you add your script

  const interval = setInterval(async () => {
    remaining--;
    timerEl.textContent = remaining;
    if (remaining <= 0) {
      clearInterval(interval);
      modal.classList.add("hidden");
      adSlot.classList.add("hidden");
      await completeTask(task);
    }
  }, 1000);
}

async function completeTask(task) {
  const newCoins = (currentUserData.coins || 0) + task.reward;
  const newCompleted = [...(currentUserData.completedTasks || []), task.id];
  await db.collection("users").doc(currentUser.uid).update({
    coins: newCoins,
    completedTasks: newCompleted
  });
  currentUserData.coins = newCoins;
  currentUserData.completedTasks = newCompleted;
  renderHeader();
  renderTasks();
}

// ---- WALLET ----
function renderWallet() {
  document.getElementById("wallet-coins").textContent = currentUserData.coins || 0;
  document.getElementById("wallet-pkr-note").textContent =
    "Withdrawals are reviewed manually by the admin.";
  loadMyWithdrawals();
}

document.getElementById("withdraw-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const amount = parseInt(document.getElementById("withdraw-amount").value, 10);
  const method = document.getElementById("withdraw-method").value;
  const accName = document.getElementById("withdraw-account-name").value.trim();
  const accNumber = document.getElementById("withdraw-account-number").value.trim();
  const errorEl = document.getElementById("withdraw-error");
  errorEl.textContent = "";

  if (!amount || amount <= 0) { errorEl.textContent = "Enter a valid amount"; return; }
  if (amount > (currentUserData.coins || 0)) { errorEl.textContent = "Not enough coins"; return; }

  await db.collection("withdrawals").add({
    uid: currentUser.uid,
    email: currentUserData.email,
    amount, method, accountName: accName, accountNumber: accNumber,
    status: "pending",
    createdAt: Date.now()
  });

  // Deduct coins immediately so they can't be withdrawn twice while pending
  const newCoins = currentUserData.coins - amount;
  await db.collection("users").doc(currentUser.uid).update({ coins: newCoins });
  currentUserData.coins = newCoins;

  document.getElementById("withdraw-form").reset();
  renderHeader();
  renderWallet();
});

async function loadMyWithdrawals() {
  const container = document.getElementById("my-withdrawals");
  container.innerHTML = "Loading...";
  const snap = await db.collection("withdrawals").where("uid", "==", currentUser.uid).get();
  const rows = snap.docs.map(d => d.data()).sort((a, b) => b.createdAt - a.createdAt);
  container.innerHTML = "";
  if (rows.length === 0) { container.innerHTML = `<p class="sub-note">No requests yet</p>`; return; }
  rows.forEach(w => container.appendChild(withdrawalCard(w)));
}

function withdrawalCard(w, showActions = false, docId = null) {
  const div = document.createElement("div");
  div.className = "withdrawal-card";
  div.innerHTML = `
    <div>
      <div class="wname">${w.method} • ${w.accountName}</div>
      <div class="wdetails">${w.accountNumber}</div>
      <div class="wdetails">${new Date(w.createdAt).toLocaleString()}</div>
      ${showActions ? `<div class="wdetails">${w.email}</div>` : ""}
      ${showActions && w.status === "pending"
        ? `<div class="admin-actions"><button class="approve-btn" data-id="${docId}">Mark Paid</button></div>`
        : ""}
    </div>
    <div style="text-align:right">
      <div class="wamount">-${w.amount}</div>
      <span class="status-pill status-${w.status}">${w.status}</span>
    </div>`;
  if (showActions && w.status === "pending") {
    div.querySelector(".approve-btn").addEventListener("click", () => markWithdrawalPaid(docId));
  }
  return div;
}

// ---- ADMIN ----
async function renderAdmin() {
  const statsEl = document.getElementById("admin-stats");
  const listEl = document.getElementById("admin-withdrawals");
  listEl.innerHTML = "Loading...";

  const snap = await db.collection("withdrawals").get();
  const rows = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => b.createdAt - a.createdAt);
  const pending = rows.filter(r => r.status === "pending").length;
  const completed = rows.filter(r => r.status === "completed").length;

  statsEl.innerHTML = `
    <div class="stat-box"><div class="num">${rows.length}</div><div class="lbl">TOTAL</div></div>
    <div class="stat-box"><div class="num">${pending}</div><div class="lbl">PENDING</div></div>
    <div class="stat-box"><div class="num">${completed}</div><div class="lbl">COMPLETED</div></div>`;

  listEl.innerHTML = "";
  rows.forEach(w => listEl.appendChild(withdrawalCard(w, true, w.id)));

  renderAdminPremiumRequests();
}

async function renderAdminPremiumRequests() {
  const listEl = document.getElementById("admin-premium-requests");
  listEl.innerHTML = "Loading...";
  const snap = await db.collection("premiumRequests").get();
  const rows = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => b.createdAt - a.createdAt);

  listEl.innerHTML = "";
  if (rows.length === 0) { listEl.innerHTML = `<p class="sub-note">No premium requests yet</p>`; return; }

  rows.forEach((r) => {
    const div = document.createElement("div");
    div.className = "withdrawal-card";
    div.innerHTML = `
      <div>
        <div class="wname">${r.senderName} — Rs. ${r.amount}</div>
        <div class="wdetails">Txn ID: ${r.txnId}</div>
        <div class="wdetails">${r.email}</div>
        <div class="wdetails">${new Date(r.createdAt).toLocaleString()}</div>
        ${r.status === "pending" ? `<div class="admin-actions"><button class="approve-btn" data-id="${r.id}" data-uid="${r.uid}">Approve Premium</button></div>` : ""}
      </div>
      <div style="text-align:right">
        <span class="status-pill status-${r.status === "pending" ? "pending" : "completed"}">${r.status}</span>
      </div>`;
    if (r.status === "pending") {
      div.querySelector(".approve-btn").addEventListener("click", () => approvePremium(r.id, r.uid));
    }
    listEl.appendChild(div);
  });
}

async function approvePremium(requestId, uid) {
  const sure = confirm("Have you CONFIRMED the Rs. 200 payment was actually received? Only click OK if payment is verified.");
  if (!sure) return;
  await db.collection("premiumRequests").doc(requestId).update({ status: "approved" });
  await db.collection("users").doc(uid).update({ isPremium: true });
  renderAdminPremiumRequests();
}

// ---- PROFILE ----
function renderProfile() {
  document.getElementById("profile-email").textContent = currentUserData.email || "—";
  const joined = currentUserData.createdAt ? new Date(currentUserData.createdAt).toLocaleDateString() : "—";
  document.getElementById("profile-joined").textContent = "Joined " + joined;
  document.getElementById("profile-coins").textContent = currentUserData.coins || 0;
  document.getElementById("profile-tasks").textContent = (currentUserData.completedTasks || []).length;

  const avatarEl = document.getElementById("profile-avatar");
  if (currentUserData.avatarPic) {
    avatarEl.style.backgroundImage = `url(${currentUserData.avatarPic})`;
    avatarEl.textContent = "";
  } else {
    avatarEl.style.backgroundImage = "none";
    avatarEl.textContent = "👤";
  }

  const coverEl = document.getElementById("profile-cover");
  coverEl.style.backgroundImage = currentUserData.coverPic
    ? `linear-gradient(rgba(109,91,208,.55),rgba(86,70,176,.55)), url(${currentUserData.coverPic})`
    : "";
}

// Resize + compress an image file down to a small base64 string so it fits
// comfortably inside a Firestore document (free plan, no Storage bucket needed).
function resizeImageFile(file, maxWidth, maxHeight, quality) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

document.getElementById("avatar-edit-btn").addEventListener("click", () => {
  document.getElementById("avatar-file-input").click();
});
document.getElementById("cover-edit-btn").addEventListener("click", () => {
  document.getElementById("cover-file-input").click();
});

document.getElementById("avatar-file-input").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const dataUrl = await resizeImageFile(file, 200, 200, 0.7);
  await db.collection("users").doc(currentUser.uid).update({ avatarPic: dataUrl });
  currentUserData.avatarPic = dataUrl;
  renderProfile();
  renderHeader();
});

document.getElementById("cover-file-input").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const dataUrl = await resizeImageFile(file, 800, 400, 0.6);
  await db.collection("users").doc(currentUser.uid).update({ coverPic: dataUrl });
  currentUserData.coverPic = dataUrl;
  renderProfile();
});

// ---- PREMIUM ----
async function renderPremium() {
  const activeCard = document.getElementById("premium-active-card");
  const purchaseBlock = document.getElementById("premium-purchase-block");
  const pendingNote = document.getElementById("premium-pending-note");
  const form = document.getElementById("premium-request-form");

  if (currentUserData.isPremium) {
    activeCard.classList.remove("hidden");
    purchaseBlock.classList.add("hidden");
    return;
  }
  activeCard.classList.add("hidden");
  purchaseBlock.classList.remove("hidden");

  // Check if this user already has a pending premium request
  const snap = await db.collection("premiumRequests")
    .where("uid", "==", currentUser.uid).where("status", "==", "pending").limit(1).get();

  if (!snap.empty) {
    form.classList.add("hidden");
    pendingNote.classList.remove("hidden");
  } else {
    form.classList.remove("hidden");
    pendingNote.classList.add("hidden");
  }
}

document.getElementById("premium-request-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const senderName = document.getElementById("premium-sender-name").value.trim();
  const txnId = document.getElementById("premium-txn-id").value.trim();
  const errorEl = document.getElementById("premium-request-error");
  errorEl.textContent = "";

  if (!senderName || !txnId) { errorEl.textContent = "Please fill in both fields"; return; }

  await db.collection("premiumRequests").add({
    uid: currentUser.uid,
    email: currentUserData.email,
    senderName, txnId,
    amount: 200,
    status: "pending",
    createdAt: Date.now()
  });

  document.getElementById("premium-request-form").reset();
  renderPremium();
});

// ---- MYSTERY BOX GAME ----
async function markWithdrawalPaid(docId) {
  const sure = confirm("Have you ALREADY sent the real money to this person via EasyPaisa/JazzCash/Bank? Only click OK if payment is done.");
  if (!sure) return;
  await db.collection("withdrawals").doc(docId).update({ status: "completed" });
  renderAdmin();
}

const DAILY_PLAYS_LIMIT = 3;
// Weighted reward pool: smaller amounts appear more often than big ones.
const BOX_REWARDS = [2, 3, 5, 5, 8, 10, 10, 15, 20, 50];

function getPlaysUsedToday() {
  return currentUserData.gameLastDate === todayStr() ? (currentUserData.gamePlaysToday || 0) : 0;
}

document.getElementById("mystery-box-grid").addEventListener("click", async (e) => {
  const btn = e.target.closest(".mystery-box");
  if (!btn || btn.disabled) return;

  document.querySelectorAll(".mystery-box").forEach((b) => (b.disabled = true));

  const reward = BOX_REWARDS[Math.floor(Math.random() * BOX_REWARDS.length)];
  btn.textContent = `+${reward} 🪙`;
  btn.classList.add("box-opened");

  const used = getPlaysUsedToday() + 1;
  const newCoins = (currentUserData.coins || 0) + reward;

  await db.collection("users").doc(currentUser.uid).update({
    coins: newCoins,
    gamePlaysToday: used,
    gameLastDate: todayStr()
  });
  currentUserData.coins = newCoins;
  currentUserData.gamePlaysToday = used;
  currentUserData.gameLastDate = todayStr();

  renderHeader();

  const resultEl = document.getElementById("mystery-result");
  resultEl.classList.remove("hidden");
  resultEl.textContent = `🎉 You won ${reward} coins!`;

  setTimeout(() => renderGames(), 1400);
});

// ---- SPIN WHEEL GAME ----
// Rewards laid out clockwise starting from the top (12 o'clock), matching the labels in index.html
const WHEEL_REWARDS = [5, 10, 5, 25, 5, 50, 5, 15];
let wheelCurrentRotation = 0;

function hasSpunToday() {
  return currentUserData.wheelLastDate === todayStr();
}

function renderGames() {
  // Mystery box state
  const used = getPlaysUsedToday();
  const left = Math.max(0, DAILY_PLAYS_LIMIT - used);
  document.getElementById("plays-left-num").textContent = left;
  document.getElementById("mystery-result").classList.add("hidden");

  document.querySelectorAll(".mystery-box").forEach((btn) => {
    btn.disabled = left <= 0;
    btn.classList.remove("box-opened");
    btn.textContent = "🎁";
  });

  if (left <= 0) {
    const resultEl = document.getElementById("mystery-result");
    resultEl.classList.remove("hidden");
    resultEl.textContent = "You've used all your plays for today. Come back tomorrow! ⏰";
  }

  // Spin wheel state
  const spinBtn = document.getElementById("spin-btn");
  const spinResult = document.getElementById("spin-result");
  spinResult.classList.add("hidden");
  if (hasSpunToday()) {
    spinBtn.disabled = true;
    spinBtn.textContent = "Come back tomorrow!";
  } else {
    spinBtn.disabled = false;
    spinBtn.textContent = "Spin the Wheel";
  }
}

document.getElementById("spin-btn").addEventListener("click", async () => {
  if (hasSpunToday()) return;
  const btn = document.getElementById("spin-btn");
  btn.disabled = true;

  const segmentIndex = Math.floor(Math.random() * WHEEL_REWARDS.length);
  const reward = WHEEL_REWARDS[segmentIndex];
  const segmentAngle = 360 / WHEEL_REWARDS.length;
  // Land the chosen segment under the top pointer, plus several full spins for effect
  const targetAngle = 360 * 5 + (360 - segmentIndex * segmentAngle) - segmentAngle / 2;
  wheelCurrentRotation += targetAngle;

  const wheelEl = document.getElementById("spin-wheel");
  wheelEl.style.transform = `rotate(${wheelCurrentRotation}deg)`;

  setTimeout(async () => {
    const newCoins = (currentUserData.coins || 0) + reward;
    await db.collection("users").doc(currentUser.uid).update({
      coins: newCoins,
      wheelLastDate: todayStr()
    });
    currentUserData.coins = newCoins;
    currentUserData.wheelLastDate = todayStr();
    renderHeader();

    const resultEl = document.getElementById("spin-result");
    resultEl.classList.remove("hidden");
    resultEl.textContent = `🎉 You won ${reward} coins!`;
    btn.textContent = "Come back tomorrow!";
  }, 3200);
});

// ---- REFER & EARN ----
async function renderRefer() {
  // If this user doesn't have a referral code yet (older account), generate one now.
  if (!currentUserData.referralCode) {
    const newCode = "TF" + currentUser.uid.slice(0, 6).toUpperCase();
    await db.collection("users").doc(currentUser.uid).update({
      referralCode: newCode,
      referralCount: currentUserData.referralCount || 0,
      referralEarned: currentUserData.referralEarned || 0
    });
    currentUserData.referralCode = newCode;
  }
  document.getElementById("refer-code-text").textContent = currentUserData.referralCode || "------";
  document.getElementById("refer-count").textContent = currentUserData.referralCount || 0;
  document.getElementById("refer-earned").textContent = currentUserData.referralEarned || 0;
}

document.getElementById("copy-refer-btn").addEventListener("click", () => {
  const code = currentUserData.referralCode || "";
  if (!code) return;
  navigator.clipboard.writeText(code).then(() => {
    const btn = document.getElementById("copy-refer-btn");
    const original = btn.textContent;
    btn.textContent = "Copied!";
    setTimeout(() => { btn.textContent = original; }, 1500);
  });
});

document.getElementById("share-refer-btn").addEventListener("click", async () => {
  const code = currentUserData.referralCode || "";
  if (!code) return;
  const shareUrl = `${window.location.origin}${window.location.pathname}?ref=${code}`;
  const shareText = `Join TaskFlow Earn and start earning coins for simple tasks! Use my invite link to get a bonus when you sign up:`;

  if (navigator.share) {
    try {
      await navigator.share({ title: "TaskFlow Earn", text: shareText, url: shareUrl });
    } catch (e) { /* user cancelled the share sheet, ignore */ }
  } else {
    // Fallback for browsers without native share support
    navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
    const btn = document.getElementById("share-refer-btn");
    const original = btn.textContent;
    btn.textContent = "Link copied!";
    setTimeout(() => { btn.textContent = original; }, 1500);
  }
});

// ---- RANKS / LEADERBOARD ----
async function renderRanks() {
  const list = document.getElementById("leaderboard-list");
  list.innerHTML = "Loading...";
  const snap = await db.collection("users").orderBy("coins", "desc").limit(20).get();
  const rows = snap.docs.map(d => d.data());
  list.innerHTML = "";
  if (rows.length === 0) { list.innerHTML = `<p class="sub-note">No users yet</p>`; return; }
  rows.forEach((u, i) => {
    const isMe = u.email === currentUserData.email;
    const row = document.createElement("div");
    row.className = "rank-row" + (isMe ? " rank-me" : "");
    const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`;
    row.innerHTML = `
      <span class="rank-medal">${medal}</span>
      <span class="rank-email">${u.email}${isMe ? " (You)" : ""}</span>
      <span class="rank-coins">${u.coins || 0} 🪙</span>`;
    list.appendChild(row);
  });
}
