document.addEventListener("DOMContentLoaded", function () {
  const adminName = document.getElementById("adminName");
  const logoutBtn = document.getElementById("logoutBtn");
  const addPatientBtn = document.getElementById("addPatientBtn");
  const searchPatient = document.getElementById("searchPatient");
  const filterStatus = document.getElementById("filterStatus");
  const refreshBtn = document.getElementById("refreshBtn");
  const patientsTable = document.getElementById("patientsTable");
  const showingCount = document.getElementById("showingCount");
  const totalCount = document.getElementById("totalCount");
  const prevPage = document.getElementById("prevPage");
  const nextPage = document.getElementById("nextPage");

  const patientModal = document.getElementById("patientModal");
  const modalTitle = document.getElementById("modalTitle");
  const patientForm = document.getElementById("patientForm");
  const closeModal = document.getElementById("closeModal");
  const cancelBtn = document.getElementById("cancelBtn");
  const saveBtn = document.getElementById("saveBtn");
  const patientId = document.getElementById("patientId");

  const medicalHistoryModal = document.getElementById("medicalHistoryModal");
  const closeHistoryModal = document.getElementById("closeHistoryModal");
  const historyList = document.getElementById("historyList");
  const addHistoryForm = document.getElementById("addHistoryForm");
  const historyPatientId = document.getElementById("historyPatientId");

  const userData = JSON.parse(localStorage.getItem("pms_user") || "{}");

  if (!userData.success || userData.role !== "admin") {
    window.location.href = "index.html";
    return;
  }

  if (userData.name) {
    adminName.textContent = userData.name;
  }

  let currentPatients = [];
  let filteredPatients = [];
  let currentPage = 1;
  const patientsPerPage = 8;

  const makeApiCall = async (endpoint, method = "GET", data = null) => {
    try {
      const baseURL = "http://localhost:8080";
      const url = `${baseURL}${endpoint}`;

      const options = {
        method: method,
        headers: {
          "Content-Type": "application/json",
        },
      };

      if (data) {
        options.body = JSON.stringify(data);
      }

      const response = await fetch(url, options);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error("API Error:", error);
      throw error;
    }
  };

  const loadPatients = async () => {
    patientsTable.innerHTML = `
        <tr class="border-b border-gray-100">
            <td colspan="5" class="py-8 text-center text-gray-500">
                <i class="fas fa-spinner fa-spin text-2xl mb-2"></i>
                <p>Loading patients...</p>
            </td>
        </tr>
    `;

    try {
      const patients = await makeApiCall("/api/admin/patients");

      currentPatients = Array.isArray(patients)
        ? patients.map((patient) => ({
            id: parseInt(patient.id),
            name: patient.name || "",
            email: patient.email || "",
            phone: patient.phone || "Not provided",
            address: patient.address || "No address",
            date_of_birth: patient.date_of_birth || "Not specified",
            gender: patient.gender || "Not specified",
            blood_group: patient.blood_group || "Not specified",
            emergency_contact: patient.emergency_contact || "",
            status: patient.status || "active",
            created_at: patient.created_at || "",
          }))
        : [];

      applyFilters();
    } catch (error) {
      patientsTable.innerHTML = `
            <tr class="border-b border-gray-100">
                <td colspan="5" class="py-8 text-center text-red-500">
                    <i class="fas fa-exclamation-triangle text-2xl mb-2"></i>
                    <p>Failed to load patients</p>
                    <p class="text-sm">${error.message}</p>
                </td>
            </tr>
        `;
    }
  };

  const applyFilters = () => {
    let filtered = [...currentPatients];

    const searchTerm = searchPatient.value.toLowerCase();
    if (searchTerm) {
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(searchTerm) ||
          p.email.toLowerCase().includes(searchTerm)
      );
    }

    const statusFilter = filterStatus.value;
    if (statusFilter) {
      filtered = filtered.filter((p) => p.status === statusFilter);
    }

    filteredPatients = filtered;
    currentPage = 1;
    renderTable();
    updatePagination();
  };

  const renderTable = () => {
    const start = (currentPage - 1) * patientsPerPage;
    const end = start + patientsPerPage;
    const pagePatients = filteredPatients.slice(start, end);

    if (pagePatients.length === 0) {
      patientsTable.innerHTML = `
                <tr class="border-b border-gray-100">
                    <td colspan="5" class="py-8 text-center text-gray-500">
                        <i class="fas fa-user-slash text-2xl mb-2"></i>
                        <p>No patients found</p>
                    </td>
                </tr>
            `;
      return;
    }

    patientsTable.innerHTML = "";

    pagePatients.forEach((patient) => {
      const statusConfig = {
        active: { bg: "status-active", text: "text-white", label: "Active" },
        inactive: {
          bg: "status-inactive",
          text: "text-white",
          label: "Inactive",
        },
        pending: { bg: "status-pending", text: "text-white", label: "Pending" },
      };
      const status = statusConfig[patient.status] || statusConfig.pending;

      const initials = patient.name
        .split(" ")
        .map((n) => n[0])
        .join("");
      const bgColors = [
        "from-indigo-400 to-indigo-500",
        "from-emerald-400 to-emerald-500",
        "from-amber-400 to-amber-500",
        "from-rose-400 to-rose-500",
      ];
      const bgClass = bgColors[patient.id % bgColors.length];

      const row = document.createElement("tr");
      row.className = "border-b border-gray-100 hover:bg-gray-50 transition";
      row.innerHTML = `
                <td class="py-4 px-2">
                    <div class="font-mono font-bold text-gray-700">#${patient.id
                      .toString()
                      .padStart(3, "0")}</div>
                </td>
                <td class="py-4 px-2">
                    <div class="flex items-center">
                        <div class="w-10 h-10 bg-gradient-to-r ${bgClass} rounded-full flex items-center justify-center text-white font-bold mr-3">${initials}</div>
                        <div>
                            <p class="font-semibold text-gray-800">${
                              patient.name
                            }</p>
                            <p class="text-sm text-gray-600">${
                              patient.email
                            }</p>
                        </div>
                    </div>
                </td>
                <td class="py-4 px-2">
                    <p class="font-medium text-gray-800">${
                      patient.phone || "Not provided"
                    }</p>
                    <p class="text-sm text-gray-600">${
                      patient.address
                        ? `Address: ${patient.address.substring(0, 20)}...`
                        : "No address"
                    }</p>
                </td>
                <td class="py-4 px-2">
                    <span class="${status.bg} ${
        status.text
      } text-xs font-bold px-3 py-1 rounded-full">${status.label}</span>
                </td>
                <td class="py-4 px-2">
                    <div class="flex space-x-2">
                        <button class="edit-btn p-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition" data-id="${
                          patient.id
                        }">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="history-btn p-2 bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200 transition" data-id="${
                          patient.id
                        }">
                            <i class="fas fa-history"></i>
                        </button>
                        <button class="delete-btn p-2 bg-rose-100 text-rose-700 rounded-lg hover:bg-rose-200 transition" data-id="${
                          patient.id
                        }">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
      patientsTable.appendChild(row);
    });

    showingCount.textContent = Math.min(end, filteredPatients.length);
    totalCount.textContent = filteredPatients.length;

    attachRowEvents();
  };

  const updatePagination = () => {
    const totalPages = Math.ceil(filteredPatients.length / patientsPerPage);

    prevPage.disabled = currentPage === 1;
    nextPage.disabled = currentPage === totalPages || totalPages === 0;

    const pageContainer = document.querySelector(
      ".flex.items-center.space-x-1"
    );
    if (pageContainer) {
      pageContainer.innerHTML = "";

      for (let i = 1; i <= totalPages; i++) {
        const btn = document.createElement("button");
        btn.className = `page-btn w-10 h-10 rounded-lg ${
          i === currentPage
            ? "bg-indigo-600 text-white"
            : "bg-gray-100 hover:bg-gray-200 text-gray-700"
        }`;
        btn.textContent = i;
        btn.addEventListener("click", () => {
          currentPage = i;
          renderTable();
          updatePagination();
        });
        pageContainer.appendChild(btn);
      }
    }
  };

  const attachRowEvents = () => {
    document.querySelectorAll(".edit-btn").forEach((btn) => {
      btn.addEventListener("click", () =>
        editPatient(parseInt(btn.dataset.id))
      );
    });

    document.querySelectorAll(".history-btn").forEach((btn) => {
      btn.addEventListener("click", () =>
        viewMedicalHistory(parseInt(btn.dataset.id))
      );
    });

    document.querySelectorAll(".delete-btn").forEach((btn) => {
      btn.addEventListener("click", () =>
        deletePatient(parseInt(btn.dataset.id))
      );
    });
  };

  const editPatient = (id) => {
    const patient = currentPatients.find((p) => p.id === id);
    if (!patient) return;

    modalTitle.textContent = "Edit Patient";
    patientId.value = patient.id;

    document.getElementById("name").value = patient.name;
    document.getElementById("email").value = patient.email;
    document.getElementById("phone").value = patient.phone || "";
    document.getElementById("dob").value = patient.date_of_birth || "";
    document.getElementById("gender").value = patient.gender || "male";
    document.getElementById("bloodGroup").value = patient.blood_group || "";
    document.getElementById("address").value = patient.address || "";
    document.getElementById("emergencyContact").value =
      patient.emergency_contact || "";
    document.getElementById("status").value = patient.status || "active";

    patientModal.classList.remove("hidden");
  };

  const viewMedicalHistory = async (id) => {
    historyPatientId.value = id;

    // DIRECTLY SHOW YOUR TEXT MESSAGE - NO API CALL
    historyList.innerHTML = `
    <div class="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl text-center">
      <div class="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-3">
        <i class="fas fa-clipboard-list text-blue-500 text-2xl"></i>
      </div>
      <p class="text-blue-800 font-bold text-lg mb-2">Add medical history of patient</p>
      <p class="text-gray-600">Use the form below to add medical records for this patient</p>
      <div class="mt-3 text-sm text-gray-500">
        <i class="fas fa-info-circle mr-1"></i> Click "Add Record" below to start
      </div>
    </div>
  `;

    // Show the modal
    medicalHistoryModal.classList.remove("hidden");

    // Clear the add form
    document.getElementById("newDiagnosis").value = "";
    document.getElementById("newPrescription").value = "";
  };

  const deletePatient = async (id) => {
    if (
      !confirm(
        "Are you sure you want to delete this patient? This action cannot be undone."
      )
    )
      return;

    try {
      console.log("Attempting to delete patient ID:", id);

      const baseURL = "http://localhost:8080";
      const response = await fetch(`${baseURL}/api/admin/patients/${id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });

      console.log("Response status:", response.status);
      const responseText = await response.text();
      console.log("Response text:", responseText);

      let jsonResponse;
      try {
        jsonResponse = JSON.parse(responseText);
      } catch (e) {
        console.log("Failed to parse JSON:", e);
        jsonResponse = {};
      }

      if (response.ok && jsonResponse.success) {
        await loadPatients();
        alert("Patient deleted successfully!");
      } else {
        const errorMsg = jsonResponse.error || "Failed to delete patient";
        console.error("Delete error:", errorMsg);
        alert(errorMsg);
      }
    } catch (error) {
      console.error("Delete failed:", error);
      alert("Failed to delete patient. Please try again.");
    }
  };

  const openAddPatientModal = () => {
    modalTitle.textContent = "Add New Patient";
    patientId.value = "";
    patientForm.reset();

    const today = new Date().toISOString().split("T")[0];
    document.getElementById("dob").value = today;
    document.getElementById("gender").value = "male";
    document.getElementById("status").value = "active";
    document.getElementById("bloodGroup").value = "O+";

    patientModal.classList.remove("hidden");
  };

  logoutBtn.addEventListener("click", async () => {
    try {
      await makeApiCall("/api/logout", "POST");
    } catch (error) {
      console.log("Logout API call failed");
    }
    localStorage.removeItem("pms_user");
    window.location.href = "index.html";
  });

  addPatientBtn.addEventListener("click", openAddPatientModal);

  closeModal.addEventListener("click", () => {
    patientModal.classList.add("hidden");
  });

  cancelBtn.addEventListener("click", () => {
    patientModal.classList.add("hidden");
  });

  closeHistoryModal.addEventListener("click", () => {
    medicalHistoryModal.classList.add("hidden");
  });

  searchPatient.addEventListener("input", applyFilters);
  filterStatus.addEventListener("change", applyFilters);
  refreshBtn.addEventListener("click", loadPatients);

  prevPage.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderTable();
      updatePagination();
    }
  });

  nextPage.addEventListener("click", () => {
    const totalPages = Math.ceil(filteredPatients.length / patientsPerPage);
    if (currentPage < totalPages) {
      currentPage++;
      renderTable();
      updatePagination();
    }
  });

  patientForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = {
      name: document.getElementById("name").value,
      email: document.getElementById("email").value,
      phone: document.getElementById("phone").value,
      address: document.getElementById("address").value,
      password: "Patient@123",
      role: "patient",
    };

    // Add optional fields
    const dob = document.getElementById("dob").value;
    const gender = document.getElementById("gender").value;
    const bloodGroup = document.getElementById("bloodGroup").value;
    const emergencyContact = document.getElementById("emergencyContact").value;
    const status = document.getElementById("status").value;
    const medicalHistoryText = document.getElementById("medicalHistory").value;

    if (dob) formData.date_of_birth = dob;
    if (gender) formData.gender = gender;
    if (bloodGroup) formData.blood_group = bloodGroup;
    if (emergencyContact) formData.emergency_contact = emergencyContact;
    if (status) formData.status = status;

    saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Saving...';
    saveBtn.disabled = true;

    try {
      let response;
      let newPatientId;

      // Get the patient ID from the hidden input field
      const patientIdInput = document.getElementById("patientId");
      const patientIdValue = patientIdInput.value;

      if (patientIdValue) {
        // Update existing patient
        delete formData.password;
        delete formData.role;
        response = await makeApiCall(
          `/api/admin/patients/${patientIdValue}`,
          "PUT",
          formData
        );
        newPatientId = patientIdValue; // Use existing ID
      } else {
        // Create new patient
        response = await makeApiCall("/api/admin/patients", "POST", formData);
        // Get the new patient ID from response
        newPatientId = response.id || response.patientId || patientIdValue;
      }

      if (response && (response.success || response.id)) {
        // If there's medical history text, save it separately
        if (medicalHistoryText.trim()) {
          try {
            await makeApiCall("/api/admin/medical-history", "POST", {
              patient_id: newPatientId,
              diagnosis: "Initial medical history",
              treatment: medicalHistoryText,
              prescription: "",
            });
          } catch (historyError) {
            console.log(
              "Medical history save optional, continuing...",
              historyError
            );
          }
        }

        patientModal.classList.add("hidden");
        await loadPatients();

        if (!patientIdValue) {
          alert(
            "Patient added successfully! Login credentials have been sent to patient email."
          );
        } else {
          alert("Patient updated successfully!");
        }
      } else {
        throw new Error("Operation failed: " + JSON.stringify(response));
      }
    } catch (error) {
      console.error("Save failed:", error);
      alert("Failed to save patient: " + error.message);
    } finally {
      saveBtn.innerHTML = "Save Patient";
      saveBtn.disabled = false;
    }
  });

  addHistoryForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const diagnosis = document.getElementById("newDiagnosis").value;
    const prescription =
      document.getElementById("newPrescription")?.value || "";
    const patientId = historyPatientId.value;

    if (!diagnosis) {
      alert("Please enter a diagnosis");
      return;
    }

    try {
      const response = await makeApiCall("/api/admin/medical-history", "POST", {
        patient_id: patientId,
        diagnosis: diagnosis,
        prescription: prescription,
      });

      if (response.success) {
        document.getElementById("newDiagnosis").value = "";
        document.getElementById("newPrescription").value = "";

        viewMedicalHistory(parseInt(patientId));
        alert("Medical record added successfully!");
      } else {
        throw new Error("Failed to add record: " + JSON.stringify(response));
      }
    } catch (error) {
      console.error("Add history failed:", error);
      alert("Failed to add medical record: " + error.message);
    }
  });

  loadPatients();
});
