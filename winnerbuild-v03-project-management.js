/* WinnerBuild v0.3 — project details, edit and delete
   Add this file beside index.html and include:
   <script src="./winnerbuild-v03-project-management.js"><\/script>
   immediately AFTER the existing application script. */
(function () {
  "use strict";
  let editingProjectId = null;

  const style = document.createElement("style");
  style.textContent = `
    .project-open{border:1px solid #dbe2ea;background:#f5f7fa;color:#203d5b;border-radius:7px;padding:6px 9px;font-size:11px;font-weight:700}
    .project-actions{display:flex;gap:6px;flex-wrap:wrap}
    .detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .detail-item{padding:10px;background:#f5f7fa;border-radius:9px;min-width:0}
    .detail-item small{display:block;color:#6d7b8b;font-size:10px;margin-bottom:4px}
    .detail-item strong{display:block;overflow-wrap:anywhere;font-size:12px}
    .detail-notes{white-space:pre-wrap;overflow-wrap:anywhere}
    .status.on-hold{background:#fff0ed;color:#a34b38}
    @media(max-width:760px){.detail-grid{grid-template-columns:1fr 1fr}.project-actions{min-width:105px}}
  `;
  document.head.appendChild(style);

  const detailBackdrop = document.createElement("div");
  detailBackdrop.className = "modal-backdrop";
  detailBackdrop.id = "projectDetailsModal";
  detailBackdrop.setAttribute("role", "dialog");
  detailBackdrop.setAttribute("aria-modal", "true");
  detailBackdrop.innerHTML = `
    <div class="modal">
      <div class="modal-head"><h2 id="projectDetailsTitle">Project details</h2>
      <button class="close" type="button" id="closeProjectDetails" aria-label="Close">×</button></div>
      <div id="projectDetailsBody"></div>
      <div class="form-actions">
        <button class="btn secondary" type="button" id="detailCloseButton">Close</button>
        <button class="btn primary" type="button" id="detailEditButton">Edit project</button>
      </div>
    </div>`;
  document.body.appendChild(detailBackdrop);

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, c =>
      ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function findProject(id) {
    const matches = (company().projects || []).filter(p => String(p.id) === String(id));
    return matches.length === 1 ? matches[0] : null;
  }
  function closeDetails() { detailBackdrop.classList.remove("open"); }
  function openDetails(id) {
    const p = findProject(id);
    if (!p) return;
    document.getElementById("projectDetailsTitle").textContent = p.name || "Project details";
    const fields = [
      ["Client", p.client || "Not provided"],
      ["Location", p.location || "Not provided"],
      ["Expected start", p.date || "Not set"],
      ["Contract value", money(p.value)],
      ["Status", p.status || "Not set"]
    ];
    document.getElementById("projectDetailsBody").innerHTML =
      '<div class="detail-grid">' + fields.map(([label, value]) =>
        '<div class="detail-item"><small>' + esc(label) + '</small><strong>' + esc(value) + '</strong></div>'
      ).join("") + '</div><div class="detail-item" style="margin-top:12px"><small>Project notes</small><div class="detail-notes">' +
      esc(p.notes || "No notes added.") + '</div></div>';
    document.getElementById("detailEditButton").dataset.projectId = p.id;
    detailBackdrop.classList.add("open");
  }
  function startEdit(id) {
    const p = findProject(id);
    if (!p) return;
    editingProjectId = String(p.id);
    document.getElementById("modalTitle").textContent = "Edit project";
    document.getElementById("pName").value = p.name || "";
    document.getElementById("pClient").value = p.client || "";
    document.getElementById("pLocation").value = p.location || "";
    document.getElementById("pValue").value = Number(p.value || 0);
    document.getElementById("pDate").value = p.date || "";
    document.getElementById("pStatus").value = p.status || "Planning";
    document.getElementById("pNotes").value = p.notes || "";
    closeDetails();
    document.getElementById("projectModal").classList.add("open");
    document.getElementById("pName").focus();
  }
  function linkedProjectReferences(id) {
    const c = company();
    const found = [];
    const seen = new WeakSet();
    function scan(value, path) {
      if (!value || typeof value !== "object" || seen.has(value)) return;
      seen.add(value);
      if (Array.isArray(value)) {
        value.forEach((item, index) => scan(item, path + "[" + index + "]"));
        return;
      }
      Object.keys(value).forEach(key => {
        const child = value[key];
        if ((key === "projectId" || key === "sourceProjectId") && String(child) === String(id)) {
          found.push(path);
          return;
        }
        scan(child, path ? path + "." + key : key);
      });
    }
    Object.keys(c).forEach(key => {
      // The owning project record is not a dependent reference.
      if (key !== "projects") scan(c[key], key);
    });
    return [...new Set(found)];
  }

  function deleteProject(id) {
    const matches = (company().projects || []).filter(item => String(item.id) === String(id));
    if (matches.length !== 1) {
      alert("Project deletion is blocked because its project record is missing or duplicated. Reconcile the project register first.");
      return;
    }
    const p = matches[0];
    const references = linkedProjectReferences(id);
    if (references.length) {
      const modules = [...new Set(references.map(path => path.split(".")[0].split("[")[0]))];
      alert("This project still has " + references.length + " linked record reference(s) in: " +
        modules.join(", ") + ". Reassign or formally close those records in their owning modules before deleting the project. No records were changed.");
      return;
    }
    if (!confirm('Delete "' + p.name + '"? This cannot be undone in this browser.')) return;
    company().projects = (company().projects || []).filter(item => String(item.id) !== String(id));
    save();
    closeDetails();
    render();
  }

  // Replace the project table renderer while preserving its existing search.
  window.renderProjects = function () {
    const search = (document.getElementById("projectSearch")?.value || "").toLowerCase();
    const projects = (company().projects || []).filter(p =>
      [p.name, p.client, p.location].join(" ").toLowerCase().includes(search));
    const total = document.getElementById("projectTotal");
    if (total) total.textContent = projects.length + " records";
    const tbody = document.getElementById("allProjects");
    if (!tbody) return;
    tbody.innerHTML = projects.map(p =>
      '<tr><td><strong>' + esc(p.name) + '</strong></td>' +
      '<td>' + esc(p.client || "—") + '</td><td>' + esc(p.location || "—") + '</td>' +
      '<td>' + esc(p.date || "—") + '</td><td>' + esc(money(p.value)) + '</td>' +
      '<td><span class="status ' + esc(String(p.status || "").toLowerCase().replace(" ", "-")) + '">' +
      esc(p.status || "Planning") + '</span></td><td><div class="project-actions">' +
      '<button class="project-open" type="button" data-project-action="open" data-project-id="' + esc(p.id) + '">Open</button>' +
      '<button class="project-open" type="button" data-project-action="edit" data-project-id="' + esc(p.id) + '">Edit</button>' +
      '<button class="project-open" type="button" data-project-action="delete" data-project-id="' + esc(p.id) + '">Delete</button>' +
      '</div></td></tr>'
    ).join("") || '<tr><td colspan="7" class="empty">No matching projects.</td></tr>';
    const table = tbody.closest("table");
    if (table && table.tHead && table.tHead.rows[0].cells.length === 6) {
      const th = document.createElement("th");
      th.textContent = "ACTIONS";
      table.tHead.rows[0].appendChild(th);
    }
  };

  function actionFromEvent(event) {
    const button = event.target.closest("[data-project-action]");
    if (!button) return;
    const id = button.dataset.projectId;
    const action = button.dataset.projectAction;
    if (action === "open") openDetails(id);
    if (action === "edit") startEdit(id);
    if (action === "delete") deleteProject(id);
  }
  document.getElementById("allProjects").addEventListener("click", actionFromEvent);

  // Make recent dashboard project names open the same detail view.
  const recent = document.getElementById("recentProjects");
  recent.addEventListener("click", event => {
    const row = event.target.closest("tr");
    if (!row) return;
    const rowProjectId = row.dataset.projectId;
    if (rowProjectId) {
      openDetails(rowProjectId);
      return;
    }
    const name = row.querySelector("td strong")?.textContent;
    const p = (company().projects || []).slice().reverse().find(item => item.name === name);
    if (p) openDetails(p.id);
  });
  const originalRender = window.render;
  window.render = function () {
    originalRender();
    const rows = document.querySelectorAll("#recentProjects tr");
    rows.forEach(row => {
      const name = row.querySelector("td strong")?.textContent;
      const p = (company().projects || []).slice().reverse().find(item => item.name === name);
      if (p) row.dataset.projectId = p.id;
    });
  };

  // Capture edit submissions before the original create-project handler.
  document.getElementById("projectForm").addEventListener("submit", event => {
    if (!editingProjectId) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const p = findProject(editingProjectId);
    if (!p) { editingProjectId = null; return; }
    p.name = document.getElementById("pName").value.trim();
    p.client = document.getElementById("pClient").value.trim();
    p.location = document.getElementById("pLocation").value.trim();
    p.value = Number(document.getElementById("pValue").value || 0);
    p.date = document.getElementById("pDate").value;
    p.status = document.getElementById("pStatus").value;
    p.notes = document.getElementById("pNotes").value.trim();
    editingProjectId = null;
    save();
    event.target.reset();
    document.getElementById("modalTitle").textContent = "Create project";
    closeProjectModal();
    render();
    showPanel("projects");
  }, true);

  // Ensure closing or cancelling an edit does not leave edit mode active.
  const oldClose = window.closeProjectModal;
  window.closeProjectModal = function () {
    editingProjectId = null;
    document.getElementById("modalTitle").textContent = "Create project";
    oldClose();
  };

  // A new-project action must never reopen the last project's edit values.
  const oldOpen = window.openProjectModal;
  window.openProjectModal = function () {
    editingProjectId = null;
    document.getElementById("projectForm").reset();
    document.getElementById("modalTitle").textContent = "Create project";
    oldOpen();
  };

  document.getElementById("closeProjectDetails").addEventListener("click", closeDetails);
  document.getElementById("detailCloseButton").addEventListener("click", closeDetails);
  document.getElementById("detailEditButton").addEventListener("click", event =>
    startEdit(event.currentTarget.dataset.projectId));
  detailBackdrop.addEventListener("click", event => {
    if (event.target === detailBackdrop) closeDetails();
  });

  // Make recent rows visibly interactive and refresh both lists after every render.
  const baseRender = window.render;
  window.render = function () {
    baseRender();
    document.querySelectorAll("#recentProjects tr").forEach(row => {
      if (row.dataset.projectId) row.style.cursor = "pointer";
    });
  };
  window.render();
})();