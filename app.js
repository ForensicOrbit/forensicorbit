const SUBJECTS = ["DNA","Biology","Chemistry","Biotechnology","Crime Scene","Cyber Expert"];
let jobs = [], activeSubject = "";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

function daysLeft(deadline){
  if(!deadline) return null;
  const today = new Date(); today.setHours(0,0,0,0);
  const d = new Date(deadline + "T00:00:00");
  return Math.round((d - today) / 86400000);
}
function fmtDate(deadline){
  if(!deadline) return "Last date not stated";
  return new Date(deadline + "T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
}
function card(j){
  const dl = daysLeft(j.deadline);
  const dlText = j.deadline
    ? `Last date: ${fmtDate(j.deadline)}${dl !== null ? ` · ${dl < 0 ? "closed" : dl === 0 ? "last date is today!" : dl + " days left"}` : ""}`
    : "Last date not stated — check the official page";
  const detail = (label, val) => val ? `<p class="detail"><b>${label}:</b> ${esc(val)}</p>` : "";
  return `<article class="card">
    <h2>${esc(j.title)}</h2>
    <p class="org">${esc(j.org)}</p>
    <p class="meta">📍 ${esc(j.location)}${j.vacancies ? " · " + esc(j.vacancies) : ""}</p>
    <div class="labels">
      <span class="label ${esc(j.status)}">${j.status === "open" ? "Verified open" : "Verify first"}</span>
      <span class="label">${esc(j.sector)}</span>
      <span class="label">${esc(j.employmentType)}</span>
      ${(j.subjects||[]).map(s=>`<span class="label subject">${esc(s)}</span>`).join("")}
    </div>
    <p class="deadline ${dl !== null && dl <= 7 && dl >= 0 ? "soon" : ""}">⏰ ${esc(dlText)}</p>
    ${j.postedOn ? `<p class="detail"><b>Posted:</b> ${esc(fmtDate(j.postedOn))}</p>` : ""}
    ${detail("Qualification", j.qualification)}
    ${detail("Experience", j.experience)}
    ${detail("Salary", j.salary)}
    <a class="apply" href="${esc(j.applyUrl || j.sourceUrl)}" target="_blank" rel="noopener noreferrer">Apply / Official Page →</a>
    <p class="source">Source: ${j.sourceUrl ? `<a href="${esc(j.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(j.sourceName)}</a>` : esc(j.sourceName)}</p>
  </article>`;
}
function render(){
  const q = $("search").value.trim().toLowerCase();
  const type = $("typeFilter").value, sector = $("sectorFilter").value, status = $("statusFilter").value;
  const list = jobs.filter(j =>
    (!activeSubject || (j.subjects||[]).includes(activeSubject)) &&
    (!type || j.employmentType === type) &&
    (!sector || j.sector === sector) &&
    (!status || j.status === status) &&
    (!q || [j.title,j.org,j.location,(j.subjects||[]).join(" ")].join(" ").toLowerCase().includes(q))
  );
  $("jobs").innerHTML = list.map(card).join("");
  $("empty").hidden = list.length > 0;
  $("count").textContent = `Showing ${list.length} vacancies (total ${jobs.length})`;
}
function chips(){
  const counts = {};
  jobs.forEach(j => (j.subjects||[]).forEach(s => counts[s] = (counts[s]||0)+1));
  $("subjectChips").innerHTML =
    `<button class="chip ${!activeSubject?"active":""}" data-s="">All subjects (${jobs.length})</button>` +
    SUBJECTS.map(s => `<button class="chip ${activeSubject===s?"active":""}" data-s="${esc(s)}">${esc(s)} (${counts[s]||0})</button>`).join("");
  document.querySelectorAll(".chip").forEach(b => b.addEventListener("click", () => { activeSubject = b.dataset.s; chips(); render(); }));
}
function stats(updatedAt){
  const soon = jobs.filter(j => { const d = daysLeft(j.deadline); return d !== null && d >= 0 && d <= 7; }).length;
  $("stats").innerHTML = [
    [jobs.length, "Total vacancies"],
    [jobs.filter(j=>j.status==="open").length, "Verified open"],
    [soon, "Closing in 7 days"],
    [jobs.filter(j=>j.sector==="Government").length, "Government"],
    [jobs.filter(j=>j.sector==="Private").length, "Private"],
  ].map(([n,l]) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`).join("");
  if(updatedAt) $("updated").textContent = "Last updated: " + new Date(updatedAt).toLocaleString("en-IN",{day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"});
}
async function load(){
  try{
    const res = await fetch("jobs.json?v=" + Date.now(), {cache:"no-store"});
    if(!res.ok) throw new Error(res.status);
    const data = await res.json();
    jobs = (data.jobs || []).filter(j => { const d = daysLeft(j.deadline); return d === null || d >= 0; });
    // Latest first: newest vacancy on top (by posted date, then when it was added/checked)
    const recency = j => (j.postedOn || (j.lastCheckedAt || "").slice(0,10) || "0000-00-00");
    jobs.sort((a,b) => recency(b).localeCompare(recency(a)) || (b.lastCheckedAt||"").localeCompare(a.lastCheckedAt||""));
    stats(data.updatedAt); chips(); render();
  }catch(e){
    console.error(e);
    $("error").hidden = false;
  }
}
["search","typeFilter","sectorFilter","statusFilter"].forEach(id => $(id).addEventListener("input", render));
load();
setInterval(load, 10 * 60 * 1000); // refresh data every 10 minutes on an open page
