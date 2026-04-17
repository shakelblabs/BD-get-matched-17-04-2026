$(function () {
  // 1. Initialize the Mock Database in LocalStorage
  // This runs once to set up our members if they don't already exist.
  function initDatabase() {
    if (!localStorage.getItem("directoryMembers")) {
      const initialMembers = [
        // 3 Surgeons with a max capacity of 5 leads each
        {
          id: "m1",
          name: "Dr. Smith",
          category: "Doctor",
          subcategory: "Surgeon",
          leadsReceived: 0,
          maxLeads: 5,
          lastAssignedAt: 0,
        },
        {
          id: "m2",
          name: "Dr. Jones",
          category: "Doctor",
          subcategory: "Surgeon",
          leadsReceived: 0,
          maxLeads: 5,
          lastAssignedAt: 0,
        },
        {
          id: "m3",
          name: "Dr. Patel",
          category: "Doctor",
          subcategory: "Surgeon",
          leadsReceived: 0,
          maxLeads: 5,
          lastAssignedAt: 0,
        },
      ];
      localStorage.setItem("directoryMembers", JSON.stringify(initialMembers));
    }

    // Initialize empty leads array if it doesn't exist
    if (!localStorage.getItem("directoryLeads")) {
      localStorage.setItem("directoryLeads", JSON.stringify([]));
    }
  }

  // Run initialization
  initDatabase();

  // 2. The Core Round-Robin Logic
  function processLeadAssignment(leadData) {
    // Parse the current data from JSON strings back into JavaScript objects
    let members = JSON.parse(localStorage.getItem("directoryMembers"));
    let leads = JSON.parse(localStorage.getItem("directoryLeads"));

    // Step A: Find eligible members (Matches Category/Subcategory AND leads < 5)
    let eligibleMembers = members.filter(
      (m) =>
        m.category === leadData.category &&
        m.subcategory === leadData.subcategory &&
        m.leadsReceived < m.maxLeads,
    );

    let finalStatus = "Pending";
    let assignedMember = null;

    // Step B: Assign the lead if there is an eligible member
    if (eligibleMembers.length > 0) {
      // Sort ascending by lastAssignedAt.
      // The member who waited the longest (oldest timestamp) gets the lead.
      eligibleMembers.sort((a, b) => a.lastAssignedAt - b.lastAssignedAt);

      // Select the first one in the sorted list
      let selectedMember = eligibleMembers[0];

      // Update their stats
      selectedMember.leadsReceived += 1;
      selectedMember.lastAssignedAt = Date.now(); // Current timestamp in milliseconds

      // Find this exact member in the main array and update them
      let memberIndex = members.findIndex((m) => m.id === selectedMember.id);
      members[memberIndex] = selectedMember;

      // Update lead status
      finalStatus = "Matched";
      assignedMember = selectedMember;

      console.log(
        `Matched! Lead assigned to ${assignedMember.name}. They now have ${assignedMember.leadsReceived}/5 leads.`,
      );
    } else {
      console.warn(
        `Pending! No eligible members found or all have reached their 5 lead limit.`,
      );
    }

    // Step C: Create the new lead object
    const newLead = {
      id: "LEAD-" + Math.floor(Math.random() * 10000), // Generate a random ID
      submitterName: leadData.name,
      submitterEmail: leadData.email,
      category: leadData.category,
      subcategory: leadData.subcategory,
      status: finalStatus,
      assignedToName: assignedMember ? assignedMember.name : "Unassigned",
      assignedToId: assignedMember ? assignedMember.id : null,
      dateSubmitted: new Date().toLocaleString(),
    };

    // Add to our leads array
    leads.push(newLead);

    // Step D: Save everything back to LocalStorage as JSON strings
    localStorage.setItem("directoryMembers", JSON.stringify(members));
    localStorage.setItem("directoryLeads", JSON.stringify(leads));

    return newLead;
  }

  // 3. Hooking it up to your HTML Form
  // Assuming your form has an id="getQuotesForm"
  $("#getQuotesForm").on("submit", function (e) {
    e.preventDefault(); // Prevent the page from reloading

    // Gather data from the form inputs
    const formData = {
      name: $('input[name="name"]').val(),
      email: $('input[name="email"]').val(),
      category: $("#categorySelect").val(),
      subcategory: $("#subcategorySelect").val(),
    };

    // Run the assignment logic
    const savedLead = processLeadAssignment(formData);

    // Optional: Show a success message or alert based on the result
    if (savedLead.status === "Matched") {
      alert(`Success! You have been matched with ${savedLead.assignedToName}.`);
    } else {
      alert(
        `Thanks! Your request is Pending. We will assign someone to you shortly.`,
      );
    }

    // Clear the form
    this.reset();
    $("#subcategorySelect")
      .empty()
      .append('<option value="">Select Subcategory...</option>')
      .prop("disabled", true);
  });
});
