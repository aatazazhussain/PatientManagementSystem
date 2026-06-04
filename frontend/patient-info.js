document.addEventListener("DOMContentLoaded", function () {
  const logoutBtn = document.getElementById("logoutBtn");
  const sidebarPatientName = document.getElementById("sidebarPatientName");
  const patientName = document.getElementById("patientName");
  const editProfileBtn = document.getElementById("editProfileBtn");
  const tabBtns = document.querySelectorAll(".tab-btn");
  const tabContents = document.querySelectorAll(".tab-content");

  const detailName = document.getElementById("detailName");
  const detailDob = document.getElementById("detailDob");
  const detailGender = document.getElementById("detailGender");
  const detailBlood = document.getElementById("detailBlood");
  const detailEmail = document.getElementById("detailEmail");
  const detailPhone = document.getElementById("detailPhone");
  const detailAddress = document.getElementById("detailAddress");

  const emergencyName = document.getElementById("emergencyName");
  const emergencyRelation = document.getElementById("emergencyRelation");
  const emergencyPhone = document.getElementById("emergencyPhone");
  const editEmergencyBtn = document.querySelector(".edit-emergency-btn");

  const allergyCount = document.getElementById("allergyCount");
  const conditionCount = document.getElementById("conditionCount");
  const medicationCount = document.getElementById("medicationCount");
  const surgeryCount = document.getElementById("surgeryCount");
  const lastCheckup = document.getElementById("lastCheckup");
  const lastDoctor = document.getElementById("lastDoctor");

  const downloadRecordsBtn = document.getElementById("downloadRecordsBtn");
  const shareRecordsBtn = document.getElementById("shareRecordsBtn");
  const addMedicalRecordBtn = document.getElementById("addMedicalRecordBtn");
  const browseFilesBtn = document.getElementById("browseFilesBtn");
  const documentUpload = document.getElementById("documentUpload");

  const medicalHistoryList = document.getElementById("medicalHistoryList");
  const allergiesList = document.getElementById("allergiesList");
  const medicationsList = document.getElementById("medicationsList");

  const editModal = document.getElementById("editModal");
  const closeEditModal = document.getElementById("closeEditModal");
  const cancelEditBtn = document.getElementById("cancelEditBtn");
  const editForm = document.getElementById("editForm");
  const saveEditBtn = document.getElementById("saveEditBtn");

  const emergencyModal = document.getElementById("emergencyModal");
  const closeEmergencyModal = document.getElementById("closeEmergencyModal");
  const cancelEmergencyBtn = document.getElementById("cancelEmergencyBtn");
  const emergencyForm = document.getElementById("emergencyForm");
  const saveEmergencyBtn = document.getElementById("saveEmergencyBtn");

  const medicalModal = document.getElementById("medicalModal");
  const closeMedicalModal = document.getElementById("closeMedicalModal");
  const cancelMedicalBtn = document.getElementById("cancelMedicalBtn");
  const medicalForm = document.getElementById("medicalForm");
  const saveMedicalBtn = document.getElementById("saveMedicalBtn");

  const API_BASE_URL = "http://localhost:8080";
  const userData = JSON.parse(localStorage.getItem("pms_user") || "{}");

  if (!userData.success || userData.role !== "patient") {
    window.location.href = "index.html";
    return;
  }

  let patientProfile = null;
  let medicalHistory = [];

  async function makeRequest(endpoint, method = "GET", data = null) {
    const url = `${API_BASE_URL}${endpoint}`;
    const options = {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    };

    if (data) {
      options.body = JSON.stringify(data);
    }

    try {
      const response = await fetch(url, options);

      if (response.status === 401) {
        localStorage.removeItem("pms_user");
        window.location.href = "index.html";
        return null;
      }

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      if (method === "DELETE" && response.status === 204) {
        return { success: true };
      }

      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        return await response.json();
      } else {
        return await response.text();
      }
    } catch (error) {
      console.error("API Request failed:", error);
      throw error;
    }
  }

  const loadPatientInfo = async () => {
    try {
      const profileResponse = await makeRequest("/api/patient/profile", "GET");
      console.log("DEBUG: Profile response:", profileResponse); // ADD THIS LINE

      const medicalHistoryResponse = await makeRequest(
        "/api/patient/medical-history",
        "GET"
      );
      console.log("DEBUG: Medical history:", medicalHistoryResponse); // ADD THIS LINE

      if (profileResponse && profileResponse.id) {
        patientProfile = profileResponse;
        medicalHistory = medicalHistoryResponse || [];
        updatePatientDisplay();
      }
    } catch (error) {
      console.error("Failed to load patient info");
      alert("Failed to load patient information. Please try again.");
    }
  };

  const updatePatientDisplay = () => {
    if (!patientProfile) return;

    sidebarPatientName.textContent = patientProfile.name || "Patient";
    patientName.textContent = patientProfile.name || "Patient";

    detailName.textContent = patientProfile.name || "Not set";
    detailDob.textContent = patientProfile.date_of_birth
      ? formatDate(patientProfile.date_of_birth)
      : "Not set";
    detailGender.textContent = patientProfile.gender
      ? patientProfile.gender.charAt(0).toUpperCase() +
        patientProfile.gender.slice(1)
      : "Not set";
    detailBlood.textContent = patientProfile.blood_group || "Not set";
    detailEmail.textContent = patientProfile.email || "Not set";
    detailPhone.textContent = patientProfile.phone || "Not set";
    detailAddress.textContent = patientProfile.address || "Not set";

    emergencyName.textContent = "Not set";
    emergencyRelation.textContent = "Not set";
    emergencyPhone.textContent = "Not set";

    allergyCount.textContent = "0";
    conditionCount.textContent = "0";
    medicationCount.textContent = medicalHistory ? medicalHistory.length : "0";
    surgeryCount.textContent = "0";
    lastCheckup.textContent = "No data";
    lastDoctor.textContent = "No data";

    renderMedicalHistory();
    renderAllergies();
    renderMedications();
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "Not set";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const renderMedicalHistory = () => {
    medicalHistoryList.innerHTML = "";

    if (!medicalHistory || medicalHistory.length === 0) {
      medicalHistoryList.innerHTML =
        '<div class="p-4 text-center text-gray-500">No medical history records</div>';
      return;
    }

    medicalHistory.forEach((record) => {
      const borderColor =
        record.type === "consultation"
          ? "border-emerald-500 bg-emerald-50"
          : record.type === "test_result"
          ? "border-blue-500 bg-blue-50"
          : record.type === "prescription"
          ? "border-purple-500 bg-purple-50"
          : "border-gray-500 bg-gray-50";

      const html = `
                <div class="medical-record p-5 border-l-4 ${borderColor} rounded-r-xl">
                    <div class="flex justify-between items-start mb-3">
                        <div>
                            <p class="font-bold text-gray-800">${
                              record.diagnosis || "Medical Record"
                            }</p>
                            <p class="text-sm text-gray-600">${
                              record.doctor || "Doctor"
                            } • ${record.specialty || "Specialty"}</p>
                        </div>
                        <span class="text-sm text-gray-500">${formatDate(
                          record.date_recorded
                        )}</span>
                    </div>
                    <p class="text-gray-700 mb-3">${
                      record.diagnosis || "No diagnosis information"
                    }</p>
                    ${
                      record.treatment
                        ? `<p class="text-gray-600 text-sm mb-3">Treatment: ${record.treatment}</p>`
                        : ""
                    }
                    ${
                      record.prescription
                        ? `<p class="text-gray-600 text-sm mb-3"><i>Prescription: ${record.prescription}</i></p>`
                        : ""
                    }
                    <div class="flex flex-wrap gap-2">
                        <span class="bg-white text-gray-800 border border-gray-300 text-xs px-3 py-1 rounded-full">${
                          record.diagnosis || "Record"
                        }</span>
                        ${
                          record.prescription
                            ? `<span class="bg-white text-gray-800 border border-gray-300 text-xs px-3 py-1 rounded-full">Prescribed</span>`
                            : ""
                        }
                    </div>
                </div>
            `;
      medicalHistoryList.innerHTML += html;
    });
  };

  const renderAllergies = () => {
    allergiesList.innerHTML = "";

    allergiesList.innerHTML = `
            <span class="bg-gray-100 text-gray-800 px-3 py-2 rounded-xl">No allergies recorded</span>
        `;
  };

  const renderMedications = () => {
    medicationsList.innerHTML = "";

    if (!medicalHistory || medicalHistory.length === 0) {
      medicationsList.innerHTML =
        '<div class="p-4 text-center text-gray-500">No medications recorded</div>';
      return;
    }

    medicalHistory
      .filter(
        (record) => record.prescription && record.prescription.trim() !== ""
      )
      .forEach((record) => {
        const html = `
                <div class="flex items-center justify-between p-3 bg-blue-50 rounded-xl">
                    <div>
                        <p class="font-semibold text-gray-800">${
                          record.prescription
                        }</p>
                        <p class="text-sm text-gray-600">Prescribed medication</p>
                    </div>
                    <span class="text-sm text-gray-500">${formatDate(
                      record.date_recorded
                    )}</span>
                </div>
            `;
        medicationsList.innerHTML += html;
      });

    if (medicationsList.innerHTML === "") {
      medicationsList.innerHTML =
        '<div class="p-4 text-center text-gray-500">No medications recorded</div>';
    }
  };

  const renderDocuments = () => {
    const documentsContainer = document.querySelector("#documentsTab .grid");
    if (!documentsContainer) return;

    documentsContainer.innerHTML =
      '<div class="p-4 text-center text-gray-500">No documents uploaded</div>';
  };

  const attachDocumentEvents = () => {
    document.querySelectorAll(".download-doc-btn").forEach((btn) => {
      btn.addEventListener("click", function () {
        alert("Document download functionality not available");
      });
    });
  };

  const switchTab = (tabName) => {
    tabBtns.forEach((btn) => {
      btn.classList.remove("tab-active");
      if (btn.dataset.tab === tabName) {
        btn.classList.add("tab-active");
      }
    });

    tabContents.forEach((content) => {
      content.classList.add("hidden");
      if (content.id === `${tabName}Tab`) {
        content.classList.remove("hidden");
      }
    });
  };

  const openEditModal = () => {
    if (!patientProfile) return;

    document.getElementById("editName").value = patientProfile.name || "";
    document.getElementById("editDob").value =
      patientProfile.date_of_birth || ""; // FIXED: dob -> date_of_birth
    document.getElementById("editGender").value = patientProfile.gender || "";
    document.getElementById("editBlood").value =
      patientProfile.blood_group || "";
    document.getElementById("editEmail").value = patientProfile.email || "";
    document.getElementById("editPhone").value = patientProfile.phone || "";
    document.getElementById("editAddress").value = patientProfile.address || "";

    editModal.classList.remove("hidden");
  };

  const openEmergencyModal = () => {
    document.getElementById("emergencyEditName").value = "";
    document.getElementById("emergencyEditRelation").value = "";
    document.getElementById("emergencyEditPhone").value = "";

    emergencyModal.classList.remove("hidden");
  };

  const openMedicalModal = () => {
    medicalForm.reset();
    const today = new Date().toISOString().split("T")[0];
    document.getElementById("medicalDate").value = today;

    medicalModal.classList.remove("hidden");
  };

  logoutBtn.addEventListener("click", async () => {
    try {
      await makeRequest("/api/logout", "POST");
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      localStorage.removeItem("pms_user");
      window.location.href = "index.html";
    }
  });

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      switchTab(btn.dataset.tab);
    });
  });

  editProfileBtn.addEventListener("click", openEditModal);
  editEmergencyBtn.addEventListener("click", openEmergencyModal);
  addMedicalRecordBtn.addEventListener("click", openMedicalModal);

  browseFilesBtn.addEventListener("click", () => {
    documentUpload.click();
  });

  documentUpload.addEventListener("change", function () {
    if (this.files.length > 0) {
      const file = this.files[0];
      alert(
        `File "${file.name}" would be uploaded (upload functionality requires backend implementation)`
      );
      this.value = "";
    }
  });

  downloadRecordsBtn.addEventListener("click", () => {
    alert("Download functionality requires backend implementation");
  });

  shareRecordsBtn.addEventListener("click", () => {
    alert("Share functionality requires backend implementation");
  });

  closeEditModal.addEventListener("click", () => {
    editModal.classList.add("hidden");
  });

  cancelEditBtn.addEventListener("click", () => {
    editModal.classList.add("hidden");
  });

  closeEmergencyModal.addEventListener("click", () => {
    emergencyModal.classList.add("hidden");
  });

  cancelEmergencyBtn.addEventListener("click", () => {
    emergencyModal.classList.add("hidden");
  });

  closeMedicalModal.addEventListener("click", () => {
    medicalModal.classList.add("hidden");
  });

  cancelMedicalBtn.addEventListener("click", () => {
    medicalModal.classList.add("hidden");
  });

  editForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const updatedInfo = {
      name: document.getElementById("editName").value,
      date_of_birth: document.getElementById("editDob").value, // FIXED: dob -> date_of_birth
      gender: document.getElementById("editGender").value,
      blood_group: document.getElementById("editBlood").value,
      email: document.getElementById("editEmail").value,
      phone: document.getElementById("editPhone").value,
      address: document.getElementById("editAddress").value,
    };

    saveEditBtn.innerHTML =
      '<i class="fas fa-spinner fa-spin mr-2"></i> Saving...';
    saveEditBtn.disabled = true;

    try {
      const response = await makeRequest(
        "/api/patient/profile",
        "PUT",
        updatedInfo
      );
      if (response && response.success) {
        await loadPatientInfo();
        editModal.classList.add("hidden");
        alert("Profile updated successfully!");
      } else {
        throw new Error("Update failed");
      }
    } catch (error) {
      alert("Failed to update profile");
    } finally {
      saveEditBtn.innerHTML = "Save Changes";
      saveEditBtn.disabled = false;
    }
  });

  emergencyForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const updatedInfo = {
      emergency_contact: JSON.stringify({
        name: document.getElementById("emergencyEditName").value,
        relation: document.getElementById("emergencyEditRelation").value,
        phone: document.getElementById("emergencyEditPhone").value,
      }),
    };

    saveEmergencyBtn.innerHTML =
      '<i class="fas fa-spinner fa-spin mr-2"></i> Saving...';
    saveEmergencyBtn.disabled = true;

    try {
      const response = await makeRequest(
        "/api/patient/profile",
        "PUT",
        updatedInfo
      );
      if (response && response.success) {
        await loadPatientInfo();
        emergencyModal.classList.add("hidden");
        alert("Emergency contact updated successfully!");
      } else {
        throw new Error("Update failed");
      }
    } catch (error) {
      alert("Failed to update emergency contact");
    } finally {
      saveEmergencyBtn.innerHTML = "Save Contact";
      saveEmergencyBtn.disabled = false;
    }
  });

  medicalForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const medicalData = {
      diagnosis: document.getElementById("medicalDescription").value,
      treatment: "",
      prescription: document.getElementById("medicalNotes").value,
    };

    saveMedicalBtn.innerHTML =
      '<i class="fas fa-spinner fa-spin mr-2"></i> Adding...';
    saveMedicalBtn.disabled = true;

    try {
      const response = await makeRequest(
        "/api/patient/medical-history",
        "POST",
        medicalData
      );
      if (response && response.success) {
        await loadPatientInfo();
        medicalModal.classList.add("hidden");
        switchTab("medical");
        alert("Medical record added successfully!");
      } else {
        throw new Error("Add failed");
      }
    } catch (error) {
      alert("Failed to add medical record");
    } finally {
      saveMedicalBtn.innerHTML = "Add Record";
      saveMedicalBtn.disabled = false;
    }
  });

  loadPatientInfo();

  const today = new Date().toISOString().split("T")[0];
  document.getElementById("medicalDate").value = today;
});
