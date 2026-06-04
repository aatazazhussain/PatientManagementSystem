document.addEventListener("DOMContentLoaded", function () {
  const adminName = document.getElementById("adminName");
  const logoutBtn = document.getElementById("logoutBtn");
  const addDoctorBtn = document.getElementById("addDoctorBtn");
  const searchDoctor = document.getElementById("searchDoctor");
  const filterSpecialty = document.getElementById("filterSpecialty");
  const refreshBtn = document.getElementById("refreshBtn");
  const doctorsGrid = document.getElementById("doctorsGrid");
  const showingCount = document.getElementById("showingCount");
  const totalCount = document.getElementById("totalCount");
  const prevPage = document.getElementById("prevPage");
  const nextPage = document.getElementById("nextPage");

  const doctorModal = document.getElementById("doctorModal");
  const modalTitle = document.getElementById("modalTitle");
  const doctorForm = document.getElementById("doctorForm");
  const closeModal = document.getElementById("closeModal");
  const cancelBtn = document.getElementById("cancelBtn");
  const saveBtn = document.getElementById("saveBtn");
  const doctorId = document.getElementById("doctorId");

  const userData = JSON.parse(localStorage.getItem("pms_user") || "{}");

  if (!userData.success || userData.role !== "admin") {
    window.location.href = "index.html";
    return;
  }

  if (userData.name) {
    adminName.textContent = userData.name;
  }

  let currentDoctors = [];
  let filteredDoctors = [];
  let currentPage = 1;
  const doctorsPerPage = 6;

  const specialtyColors = {
    cardiology: "from-indigo-400 to-indigo-500",
    neurology: "from-emerald-400 to-emerald-500",
    orthopedics: "from-amber-400 to-amber-500",
    dermatology: "from-rose-400 to-rose-500",
    pediatrics: "from-purple-400 to-purple-500",
    gynecology: "from-pink-400 to-pink-500",
    psychiatry: "from-blue-400 to-blue-500",
    ophthalmology: "from-cyan-400 to-cyan-500",
    dentistry: "from-teal-400 to-teal-500",
  };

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

 const loadDoctors = async () => {
    doctorsGrid.innerHTML = `
        <div class="col-span-3 py-8 text-center text-gray-500">
            <i class="fas fa-spinner fa-spin text-2xl mb-2"></i>
            <p>Loading doctors...</p>
        </div>
    `;
    
    try {
        const doctors = await makeApiCall('/api/admin/doctors');
        
        currentDoctors = Array.isArray(doctors) ? doctors.map(doctor => ({
            id: parseInt(doctor.id),
            name: doctor.name || '',
            email: doctor.email || '',
            phone: doctor.phone || '',
            specialization: doctor.specialization || 'general',
            qualification: doctor.qualification || 'MD',
            experience_years: doctor.experience_years || 0,
            experience: doctor.experience_years || 0, // Keep both for compatibility
            consultation_fee: doctor.consultation_fee || 0,
            fee: doctor.consultation_fee || 0, // Keep both for compatibility
            bio: doctor.bio || '',
            status: doctor.status || 'active',
            color: specialtyColors[doctor.specialization] || 'from-gray-400 to-gray-500'
        })) : [];
        
        applyFilters();
    } catch (error) {
        doctorsGrid.innerHTML = `
            <div class="col-span-3 py-8 text-center text-red-500">
                <i class="fas fa-exclamation-triangle text-2xl mb-2"></i>
                <p>Failed to load doctors</p>
            </div>
        `;
    }
};     

  const applyFilters = () => {
    let filtered = [...currentDoctors];

    const searchTerm = searchDoctor.value.toLowerCase();
    if (searchTerm) {
      filtered = filtered.filter(
        (d) =>
          d.name.toLowerCase().includes(searchTerm) ||
          d.specialization.toLowerCase().includes(searchTerm)
      );
    }

    const specialtyFilter = filterSpecialty.value;
    if (specialtyFilter) {
      filtered = filtered.filter((d) => d.specialization === specialtyFilter);
    }

    filteredDoctors = filtered;
    currentPage = 1;
    renderGrid();
    updatePagination();
    updateSpecialtyStats();
  };

  const updateSpecialtyStats = () => {
    const specialties = {
      cardiology: { count: 0, icon: "fa-heart", wait: "15 mins" },
      neurology: { count: 0, icon: "fa-brain", wait: "25 mins" },
      orthopedics: { count: 0, icon: "fa-bone", wait: "20 mins" },
      dermatology: { count: 0, icon: "fa-allergies", wait: "10 mins" },
      pediatrics: { count: 0, icon: "fa-baby", wait: "15 mins" },
      gynecology: { count: 0, icon: "fa-female", wait: "30 mins" },
    };

    currentDoctors.forEach((doctor) => {
      if (specialties[doctor.specialization]) {
        specialties[doctor.specialization].count++;
      }
    });

    document.querySelectorAll(".specialty-card").forEach((card, index) => {
      const specialty = Object.keys(specialties)[index];
      if (specialty && specialties[specialty]) {
        const stat = specialties[specialty];
        card.querySelector("p:nth-child(1)").textContent =
          specialty.charAt(0).toUpperCase() + specialty.slice(1);
        card.querySelector("p:nth-child(2)").textContent = `${
          stat.count
        } Doctor${stat.count !== 1 ? "s" : ""}`;
        card.querySelector(
          ".text-sm"
        ).innerHTML = `<i class="fas fa-user-clock mr-2"></i>Avg wait: ${stat.wait}`;
      }
    });
  };

  const renderGrid = () => {
    const start = (currentPage - 1) * doctorsPerPage;
    const end = start + doctorsPerPage;
    const pageDoctors = filteredDoctors.slice(start, end);

    if (pageDoctors.length === 0) {
      doctorsGrid.innerHTML = `
                <div class="col-span-3 py-8 text-center text-gray-500">
                    <i class="fas fa-user-md text-2xl mb-2"></i>
                    <p>No doctors found</p>
                </div>
            `;
      return;
    }

    doctorsGrid.innerHTML = "";

   pageDoctors.forEach(doctor => {
        const initials = doctor.name.split(' ').map(n => n[0]).join('');
        const feeFormatted = parseFloat(doctor.consultation_fee || doctor.fee || 0).toFixed(2);
        const expYears = doctor.experience_years || doctor.experience || 0;
        
        const card = document.createElement('div');
        card.className = 'doctor-card bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-2xl p-6 text-center';
        card.innerHTML = `
            <div class="w-20 h-20 bg-gradient-to-r ${doctor.color} rounded-full mx-auto mb-4 flex items-center justify-center text-white text-2xl font-bold">${initials}</div>
            <h3 class="text-xl font-bold text-gray-800 mb-1">${doctor.name}</h3>
            <p class="text-indigo-600 font-semibold mb-3">${doctor.specialization.charAt(0).toUpperCase() + doctor.specialization.slice(1)}</p>
            <div class="flex items-center justify-center text-gray-600 mb-2">
                <i class="fas fa-graduation-cap mr-2"></i>
                <span>${doctor.qualification}</span>
            </div>
            <div class="flex items-center justify-center text-gray-600 mb-4">
                <i class="fas fa-briefcase mr-2"></i>
                <span>${expYears} years exp • $${feeFormatted}</span>
            </div>
            <div class="flex justify-center space-x-3">
                <button class="edit-doc-btn p-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition" data-id="${doctor.id}">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="delete-doc-btn p-2 bg-rose-100 text-rose-700 rounded-lg hover:bg-rose-200 transition" data-id="${doctor.id}">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        doctorsGrid.appendChild(card);
    });
    showingCount.textContent = Math.min(end, filteredDoctors.length);
    totalCount.textContent = filteredDoctors.length;

    attachCardEvents();
  };

  const updatePagination = () => {
    const totalPages = Math.ceil(filteredDoctors.length / doctorsPerPage);

    prevPage.disabled = currentPage === 1;
    nextPage.disabled = currentPage === totalPages || totalPages === 0;

    const pageContainer = document.querySelector(
      ".flex.items-center.space-x-1"
    );
    if (pageContainer) {
      pageContainer.innerHTML = "";

      const startPage = Math.max(1, currentPage - 1);
      const endPage = Math.min(totalPages, currentPage + 1);

      for (let i = startPage; i <= endPage; i++) {
        const btn = document.createElement("button");
        btn.className = `page-btn w-10 h-10 rounded-lg ${
          i === currentPage
            ? "bg-indigo-600 text-white"
            : "bg-gray-100 hover:bg-gray-200 text-gray-700"
        }`;
        btn.textContent = i;
        btn.addEventListener("click", () => {
          currentPage = i;
          renderGrid();
          updatePagination();
        });
        pageContainer.appendChild(btn);
      }
    }
  };

  const attachCardEvents = () => {
    document.querySelectorAll(".edit-doc-btn").forEach((btn) => {
      btn.addEventListener("click", () => editDoctor(parseInt(btn.dataset.id)));
    });

    document.querySelectorAll(".delete-doc-btn").forEach((btn) => {
      btn.addEventListener("click", () =>
        deleteDoctor(parseInt(btn.dataset.id))
      );
    });
  };

  const editDoctor = (id) => {
    const doctor = currentDoctors.find((d) => d.id === id);
    if (!doctor) return;

    modalTitle.textContent = "Edit Doctor";
    doctorId.value = doctor.id;

    document.getElementById("name").value = doctor.name;
    document.getElementById("email").value = doctor.email || "";
    document.getElementById("phone").value = doctor.phone || "";
    document.getElementById("specialization").value = doctor.specialization;
    document.getElementById("qualification").value = doctor.qualification || "";
        document.getElementById("experience").value = 
        (doctor.experience_years !== undefined) ? doctor.experience_years : 
        (doctor.experience !== undefined) ? doctor.experience : 0;
        document.getElementById("fee").value = 
        (doctor.consultation_fee !== undefined) ? doctor.consultation_fee : 
        (doctor.fee !== undefined) ? doctor.fee : 0.0;
    
    document.getElementById("bio").value = doctor.bio || "";

    console.log("Editing doctor:", doctor);
    console.log("Experience years:", doctor.experience_years);
    console.log("Experience (legacy):", doctor.experience);
    console.log("Consultation fee:", doctor.consultation_fee);
    console.log("Fee (legacy):", doctor.fee);

    doctorModal.classList.remove("hidden");
};

  const deleteDoctor = async (id) => {
    if (
      !confirm(
        "Are you sure you want to delete this doctor? This will also remove their appointment slots."
      )
    )
      return;

    try {
      await makeApiCall(`/api/admin/doctors/${id}`, "DELETE");
      await loadDoctors();
      alert("Doctor deleted successfully!");
    } catch (error) {
      console.error("Delete failed:", error);
      alert("Failed to delete doctor");
    }
  };

  const openAddDoctorModal = () => {
    modalTitle.textContent = "Add New Doctor";
    doctorId.value = "";
    doctorForm.reset();

    const daysSelect = document.getElementById("availableDays");
    Array.from(daysSelect.options).forEach((option) => {
      option.selected = ["monday", "wednesday", "friday"].includes(
        option.value
      );
    });

    doctorModal.classList.remove("hidden");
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

  addDoctorBtn.addEventListener("click", openAddDoctorModal);

  closeModal.addEventListener("click", () => {
    doctorModal.classList.add("hidden");
  });

  cancelBtn.addEventListener("click", () => {
    doctorModal.classList.add("hidden");
  });

  searchDoctor.addEventListener("input", applyFilters);
  filterSpecialty.addEventListener("change", applyFilters);
  refreshBtn.addEventListener("click", loadDoctors);

  prevPage.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderGrid();
      updatePagination();
    }
  });

  nextPage.addEventListener("click", () => {
    const totalPages = Math.ceil(filteredDoctors.length / doctorsPerPage);
    if (currentPage < totalPages) {
      currentPage++;
      renderGrid();
      updatePagination();
    }
  });

  doctorForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = {
    name: document.getElementById('name').value,
    email: document.getElementById('email').value,
    phone: document.getElementById('phone').value,
    specialization: document.getElementById('specialization').value,
    qualification: document.getElementById('qualification').value,
    experienceYears: parseInt(document.getElementById('experience').value) || 0,
consultationFee: parseFloat(document.getElementById('fee').value) || 0.0,
    bio: document.getElementById('bio').value
};
    
    saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Saving...';
    saveBtn.disabled = true;
    
    try {
        let response;
        
        if (doctorId.value) {
            // Update existing doctor - remove password field
            delete formData.password;
            response = await makeApiCall(`/api/admin/doctors/${doctorId.value}`, 'PUT', formData);
        } else {
            // Create new doctor - add status field
            formData.status = 'active';
            response = await makeApiCall('/api/admin/doctors', 'POST', formData);
        }
        
        if (response && (response.success || response.id)) {
            doctorModal.classList.add('hidden');
            await loadDoctors();
            
            if (!doctorId.value) {
                alert('Doctor added successfully!');
            } else {
                alert('Doctor updated successfully!');
            }
        } else {
            throw new Error('Operation failed: ' + JSON.stringify(response));
        }
    } catch (error) {
        console.error('Save failed:', error);
        alert('Failed to save doctor: ' + error.message);
    } finally {
        saveBtn.innerHTML = 'Save Doctor';
        saveBtn.disabled = false;
    }
});
  loadDoctors();
});
