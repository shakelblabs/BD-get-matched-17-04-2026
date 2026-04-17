$(function () {
  // Initial load
  renderLeads();
});

function renderLeads() {
  // 1. Fetch BOTH leads and members from LocalStorage
  let leads = JSON.parse(localStorage.getItem("directoryLeads")) || [];
  let members = JSON.parse(localStorage.getItem("directoryMembers")) || [];

  const container = $("#leadsContainer");

  // Check if there's a filter applied
  const filterStatus = $("#filterStatus").val();
  if (filterStatus !== "All") {
    leads = leads.filter((lead) => lead.status === filterStatus);
  }

  // 2. Clear the container
  container.empty();

  if (leads.length === 0) {
    container.append('<div class="alert alert-info">No leads found.</div>');
    return;
  }

  // 3. Loop through leads and build the UI
  leads.forEach((lead) => {
    // --- UPDATED STATUS BADGE LOGIC ---
    let statusBadge = "label-warning"; // Default for Pending
    if (lead.status === "Matched") statusBadge = "label-success";
    if (lead.status === "Completed") statusBadge = "label-info"; // Blue badge for completed

    let matchText = "0 / 5";

    // Show quota for both Matched and Completed leads
    if (
      (lead.status === "Matched" || lead.status === "Completed") &&
      lead.assignedToId
    ) {
      let assignedDoctor = members.find((m) => m.id === lead.assignedToId);

      if (assignedDoctor) {
        matchText = `${assignedDoctor.leadsReceived} / ${assignedDoctor.maxLeads}`;

        if (assignedDoctor.leadsReceived >= assignedDoctor.maxLeads) {
          matchText += " (Max)";
        }
      }
    }

    // Construct the Card HTML
    let cardHtml = `
        <div class="panel panel-default" style="box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
            
            <div class="panel-heading panel-heading-custom">
                <div class="row">
                    <div class="col-md-6">
                        <strong>Lead ID: ${lead.id}</strong>
                    </div>
                    <div class="col-md-6 text-right">
                        <div class="dropdown">
                            <button class="btn btn-default btn-xs dropdown-toggle" type="button" data-toggle="dropdown">
                                Actions <span class="caret"></span>
                            </button>
                            <ul class="dropdown-menu dropdown-menu-right">
                                <li><a href="javascript:void(0);" onclick="markComplete('${lead.id}')">Mark as Complete</a></li>     
                                <li class="divider"></li>
                                <li><a href="javascript:void(0);" class="text-danger" onclick="deleteLead('${lead.id}')">Delete Lead</a></li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>

            <div class="panel-body" style="padding: 0;">
                <div class="row" style="margin: 0;">
                    
                    <div class="col-md-3" style="background-color: #f8f9fa; padding: 15px; border-right: 1px solid #eee; height: 100%;">
                        <p><strong>Submitted:</strong><br><small class="text-muted">${lead.dateSubmitted || "N/A"}</small></p>
                        <hr style="margin: 10px 0;">
                        <p><strong>Status:</strong> <span class="label ${statusBadge} pull-right" style="font-size: 12px;">${lead.status}</span></p>
                        <p><strong>Doctor's Quota:</strong> <span class="pull-right">${matchText}</span></p>
                        <hr style="margin: 10px 0;">
                        <p style="margin-bottom: 0;"><strong>Assigned Member:</strong></p>
                        <p class="text-primary"><strong>${lead.assignedToName}</strong></p>
                    </div>

                    <div class="col-md-9" style="padding: 15px;">
                        <table class="table table-bordered" style="margin-bottom: 0;">
                            <tbody>
                                <tr>
                                    <td class="lead-label"><strong>Name</strong></td>
                                    <td>${lead.submitterName}</td>
                                </tr>
                                <tr>
                                    <td class="lead-label"><strong>Email</strong></td>
                                    <td><a href="mailto:${lead.submitterEmail}">${lead.submitterEmail}</a></td>
                                </tr>
                                <tr>
                                    <td class="lead-label"><strong>Category</strong></td>
                                    <td>${lead.category} > ${lead.subcategory}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                </div>
            </div>
        </div>
        `;

    // Inject into page
    container.append(cardHtml);
  });
}
// Utility function to clear data for testing
function clearData() {
  if (
    confirm("Are you sure you want to delete all leads and reset member data?")
  ) {
    localStorage.removeItem("directoryLeads");
    localStorage.removeItem("directoryMembers");
    location.reload();
  }
}

// Function to mark a lead as complete
function markComplete(leadId) {
  let leads = JSON.parse(localStorage.getItem("directoryLeads")) || [];
  let members = JSON.parse(localStorage.getItem("directoryMembers")) || [];
  let lead = leads.find((l) => l.id === leadId);

  if (lead && lead.status === "Matched") {
    // 1. Reduce the doctor's count (freeing a slot)
    let doctor = members.find((m) => m.id === lead.assignedToId);
    if (doctor) doctor.leadsReceived -= 1;

    // 2. Change status
    lead.status = "Completed";

    localStorage.setItem("directoryLeads", JSON.stringify(leads));
    localStorage.setItem("directoryMembers", JSON.stringify(members));

    // 3. TRIGGER AUTO-ASSIGN
    autoAssignPendingLeads();

    // 4. Refresh UI
    renderLeads();
  }
}

// Function to delete a lead
function deleteLead(leadId) {
  if (!confirm("Delete this lead?")) return;

  let leads = JSON.parse(localStorage.getItem("directoryLeads")) || [];
  let members = JSON.parse(localStorage.getItem("directoryMembers")) || [];
  let leadIndex = leads.findIndex((l) => l.id === leadId);

  if (leadIndex > -1) {
    let lead = leads[leadIndex];

    // If it was a Matched lead, free the doctor's slot
    if (lead.status === "Matched") {
      let doctor = members.find((m) => m.id === lead.assignedToId);
      if (doctor) doctor.leadsReceived -= 1;
    }

    leads.splice(leadIndex, 1);
    localStorage.setItem("directoryLeads", JSON.stringify(leads));
    localStorage.setItem("directoryMembers", JSON.stringify(members));

    // TRIGGER AUTO-ASSIGN
    autoAssignPendingLeads();

    renderLeads();
  }
}

function autoAssignPendingLeads() {
  let leads = JSON.parse(localStorage.getItem("directoryLeads")) || [];
  let members = JSON.parse(localStorage.getItem("directoryMembers")) || [];
  let updated = false;

  // Filter only the pending leads
  let pendingLeads = leads.filter((l) => l.status === "Pending");

  pendingLeads.forEach((lead) => {
    // Find a member in the same category/subcategory with a free slot
    let eligibleMember = members.find(
      (m) =>
        m.category === lead.category &&
        m.subcategory === lead.subcategory &&
        m.leadsReceived < m.maxLeads,
    );

    if (eligibleMember) {
      // Update Member count
      eligibleMember.leadsReceived += 1;
      eligibleMember.lastAssignedAt = Date.now();

      // Update Lead details
      lead.status = "Matched";
      lead.assignedToName = eligibleMember.name;
      lead.assignedToId = eligibleMember.id;

      updated = true;
      console.log(`Auto-assigned Lead ${lead.id} to ${eligibleMember.name}`);
    }
  });

  if (updated) {
    localStorage.setItem("directoryLeads", JSON.stringify(leads));
    localStorage.setItem("directoryMembers", JSON.stringify(members));
  }
}
