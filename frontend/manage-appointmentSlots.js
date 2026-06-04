document.addEventListener("DOMContentLoaded", function () {
  const adminName = document.getElementById("adminName");
  const logoutBtn = document.getElementById("logoutBtn");
  const addSlotBtn = document.getElementById("addSlotBtn");
  const prevWeek = document.getElementById("prevWeek");
  const nextWeek = document.getElementById("nextWeek");
  const currentWeek = document.getElementById("currentWeek");
  const filterDoctor = document.getElementById("filterDoctor");
  const timeSlots = document.getElementById("timeSlots");
  const appointmentsTable = document.getElementById("appointmentsTable");

  const availableCount = document.getElementById("availableCount");
  const bookedCount = document.getElementById("bookedCount");
  const emergencyCount = document.getElementById("emergencyCount");
  const cancelledCount = document.getElementById("cancelledCount");
  const totalSlots = document.getElementById("totalSlots");

  const calendarDays = document.querySelectorAll(".calendar-day");

  const slotModal = document.getElementById("slotModal");
  const modalTitle = document.getElementById("modalTitle");
  const slotForm = document.getElementById("slotForm");
  const closeModal = document.getElementById("closeModal");
  const cancelBtn = document.getElementById("cancelBtn");
  const saveBtn = document.getElementById("saveBtn");
  const slotId = document.getElementById("slotId");

  const bulkModal = document.getElementById("bulkModal");
  const bulkSlotsBtn = document.getElementById("bulkSlotsBtn");
  const importSlotsBtn = document.getElementById("importSlotsBtn");
  const closeBulkModal = document.getElementById("closeBulkModal");
  const cancelBulkBtn = document.getElementById("cancelBulkBtn");
  const generateBulkBtn = document.getElementById("generateBulkBtn");
  const addTimeSlot = document.getElementById("addTimeSlot");
  const bulkPreview = document.getElementById("bulkPreview");

  const userData = JSON.parse(localStorage.getItem("pms_user") || "{}");

  if (!userData.success || userData.role !== "admin") {
    window.location.href = "index.html";
    return;
  }

  if (userData.name) {
    adminName.textContent = userData.name;
  }

  let currentSlots = [];
  let currentAppointments = [];
  let currentDoctors = [];
  let selectedDate = new Date().toISOString().split("T")[0];
  let currentWeekStart = new Date();
  currentWeekStart.setDate(
    currentWeekStart.getDate() - currentWeekStart.getDay()
  );

  const makeApiCall = async (endpoint, method = "GET", data = null) => {
    try {
      const baseURL = "http://localhost:8080";
      const url = `${baseURL}${endpoint}`;

      console.log(`API CALL: ${method} ${url}`); // ADD THIS
      if (data) console.log("Request data:", data); // ADD THIS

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
      console.log(`API RESPONSE: ${response.status} ${response.statusText}`); // ADD THIS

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
    try {
      const doctors = await makeApiCall("/api/admin/doctors");
      currentDoctors = Array.isArray(doctors) ? doctors : [];

      filterDoctor.innerHTML = '<option value="">All Doctors</option>';

      const slotDoctorSelect = document.getElementById("doctorId");
      const bulkDoctorSelect = document.getElementById("bulkDoctorId");

      slotDoctorSelect.innerHTML = '<option value="">Select Doctor</option>';
      bulkDoctorSelect.innerHTML = '<option value="">Select Doctor</option>';

      currentDoctors.forEach((doctor) => {
        const option = document.createElement("option");
        option.value = doctor.id;
        option.textContent = doctor.name;
        filterDoctor.appendChild(option.cloneNode(true));

        const slotOption = option.cloneNode(true);
        slotDoctorSelect.appendChild(slotOption);

        const bulkOption = option.cloneNode(true);
        bulkDoctorSelect.appendChild(bulkOption);
      });
    } catch (error) {
      console.error("Failed to load doctors:", error);
    }
  };

  const loadSlots = async () => {
    try {
      await loadDoctors();

      const slots = await makeApiCall("/api/admin/slots");
      console.log("Loaded slots:", slots); // ADD THIS LINE
      currentSlots = Array.isArray(slots) ? slots : [];

      // Check if slot ID 7 exists
      const slot7 = currentSlots.find((s) => s.id == 7);
      console.log("Slot 7 exists?", slot7); // ADD THIS LINE

      updateStatistics();
      renderTimeSlots();
    } catch (error) {
      console.error("Failed to load data:", error);
    }
  };

  const loadAppointments = async () => {
    try {
      const appointments = await makeApiCall("/api/admin/appointments");
      currentAppointments = Array.isArray(appointments) ? appointments : [];
      renderAppointmentsTable();
    } catch (error) {
      console.error("Failed to load appointments:", error);
    }
  };

  const updateStatistics = () => {
    const available = currentSlots.filter(
      (s) => s.status === "available"
    ).length;
    const booked = currentSlots.filter((s) => s.status === "booked").length;
    const emergency = currentSlots.filter(
      (s) => s.status === "emergency"
    ).length;
    const cancelled = currentSlots.filter(
      (s) => s.status === "cancelled"
    ).length;
    const total = currentSlots.length;

    availableCount.textContent = available;
    bookedCount.textContent = booked;
    emergencyCount.textContent = emergency;
    cancelledCount.textContent = cancelled;
    totalSlots.textContent = total;
  };

  const renderTimeSlots = () => {
    const doctorFilter = filterDoctor.value;
    const dateSlots = currentSlots.filter(
      (slot) =>
        slot.slot_date === selectedDate &&
        (!doctorFilter || slot.doctor_id == doctorFilter)
    );

    if (dateSlots.length === 0) {
      timeSlots.innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <i class="fas fa-calendar-times text-3xl mb-2"></i>
                    <p>No slots available for selected date</p>
                </div>
            `;
      return;
    }

    timeSlots.innerHTML = "";

    dateSlots
      .sort((a, b) => a.start_time.localeCompare(b.start_time))
      .forEach((slot) => {
        const statusConfig = {
          available: {
            bg: "bg-emerald-50",
            border: "border-emerald-500",
            text: "Available",
            icon: "fa-check-circle",
          },
          booked: {
            bg: "bg-amber-50",
            border: "border-amber-500",
            text: "Booked",
            icon: "fa-user-clock",
          },
          cancelled: {
            bg: "bg-gray-100",
            border: "border-gray-500",
            text: "Cancelled",
            icon: "fa-ban",
          },
          emergency: {
            bg: "bg-rose-50",
            border: "border-rose-500",
            text: "Emergency",
            icon: "fa-exclamation-triangle",
          },
        };
        const status = statusConfig[slot.status] || statusConfig.available;

        const slotDiv = document.createElement("div");
        slotDiv.className = `flex items-center justify-between p-4 ${status.bg} border-l-4 ${status.border} rounded-r-xl`;
        slotDiv.innerHTML = `
                <div class="flex items-center">
                    <div class="w-10 h-10 bg-gradient-to-r from-indigo-400 to-indigo-500 rounded-full flex items-center justify-center text-white mr-4">
                        <i class="fas ${status.icon}"></i>
                    </div>
                    <div>
                        <p class="font-semibold">${slot.start_time} - ${slot.end_time}</p>
                        <p class="text-sm text-gray-600">${slot.doctor_name} • ${status.text}</p>
                    </div>
                </div>
                <div class="flex space-x-2">
                    <button class="p-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition edit-slot-btn" data-id="${slot.id}">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="p-2 bg-rose-100 text-rose-700 rounded-lg hover:bg-rose-200 transition delete-slot-btn" data-id="${slot.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
        timeSlots.appendChild(slotDiv);
        setTimeout(() => {
          attachSlotEvents();
        }, 100);
      });

    attachSlotEvents();
  };

  const renderAppointmentsTable = () => {
    if (currentAppointments.length === 0) {
      appointmentsTable.innerHTML = `
            <tr class="border-b border-gray-100">
                <td colspan="6" class="py-8 text-center text-gray-500">
                    <i class="fas fa-calendar-check text-2xl mb-2"></i>
                    <p>No upcoming appointments</p>
                </td>
            </tr>
        `;
      return;
    }

    appointmentsTable.innerHTML = "";

    currentAppointments.forEach((apt) => {
      const statusConfig = {
        pending: {
          color: "text-amber-600",
          bg: "bg-amber-100",
          label: "Pending",
        },
        confirmed: {
          color: "text-emerald-600",
          bg: "bg-emerald-100",
          label: "Confirmed",
        },
        completed: {
          color: "text-blue-600",
          bg: "bg-blue-100",
          label: "Completed",
        },
        cancelled: {
          color: "text-gray-600",
          bg: "bg-gray-100",
          label: "Cancelled",
        },
      };
      const status = statusConfig[apt.status] || statusConfig.pending;

      const typeConfig = {
        normal: {
          color: "text-blue-600",
          bg: "bg-blue-100",
          label: "Normal",
        },
        emergency: {
          color: "text-rose-600",
          bg: "bg-rose-100",
          label: "Emergency",
        },
      };
      const type = typeConfig[apt.type] || typeConfig.normal;

      // Create status dropdown
      const statusDropdown = `
            <select class="status-dropdown w-full px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition text-sm bg-white" 
                    data-id="${apt.id}">
                <option value="pending" ${
                  apt.status === "pending" ? "selected" : ""
                }>Pending</option>
                <option value="confirmed" ${
                  apt.status === "confirmed" ? "selected" : ""
                }>Confirmed</option>
                <option value="completed" ${
                  apt.status === "completed" ? "selected" : ""
                }>Completed</option>
                <option value="cancelled" ${
                  apt.status === "cancelled" ? "selected" : ""
                }>Cancelled</option>
            </select>
        `;

      const row = document.createElement("tr");
      row.className = "border-b border-gray-100 hover:bg-gray-50 transition";
      row.innerHTML = `
            <td class="py-4 px-2">
                <p class="font-semibold text-gray-800">${
                  apt.patient_name || "Unknown Patient"
                }</p>
                <p class="text-xs text-gray-500">ID: ${
                  apt.patient_id || "N/A"
                }</p>
            </td>
            <td class="py-4 px-2">
                <p class="font-medium text-gray-800">${
                  apt.doctor_name || "Unknown Doctor"
                }</p>
                <p class="text-xs text-gray-600">${apt.specialization || ""}</p>
            </td>
            <td class="py-4 px-2">
                <p class="font-medium text-gray-800">${
                  apt.slot_date || "Unknown Date"
                }</p>
                <p class="text-sm text-gray-600">${apt.start_time || ""} - ${
        apt.end_time || ""
      }</p>
            </td>
            <td class="py-4 px-2">
                <span class="${type.bg} ${
        type.color
      } text-xs font-bold px-3 py-1 rounded-full">${type.label}</span>
            </td>
            <td class="py-4 px-2">
                ${statusDropdown}
            </td>
            <td class="py-4 px-2">
                <div class="flex space-x-2">
                    <button class="manage-appointment-btn p-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition" 
                            data-id="${apt.id}" title="Manage Appointment">
                        <i class="fas fa-cog"></i>
                    </button>
                    <button class="view-details-btn p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition" 
                            data-id="${apt.id}" title="View Details">
                        <i class="fas fa-eye"></i>
                    </button>
                </div>
            </td>
        `;
      appointmentsTable.appendChild(row);
    });
    attachAppointmentEventListeners();
  };
  const attachAppointmentEventListeners = () => {
    // Status dropdown change events
    document.querySelectorAll(".status-dropdown").forEach((dropdown) => {
      dropdown.addEventListener("change", async function () {
        const appointmentId = this.dataset.id;
        const newStatus = this.value;

        // Show confirmation
        if (confirm(`Change appointment status to "${newStatus}"?`)) {
          try {
            // Update button appearance
            this.disabled = true;
            const originalValue = this.value;

            const response = await makeApiCall(
              `/api/admin/appointments/${appointmentId}/status`,
              "PUT",
              {
                status: newStatus,
              }
            );

            if (response && response.success) {
              // Show success feedback
              this.style.backgroundColor = "#D1FAE5"; // Light green
              setTimeout(() => {
                this.style.backgroundColor = "";
              }, 1000);

              // Reload appointments to reflect changes
              await loadAppointments();
            } else {
              throw new Error("Update failed");
            }
          } catch (error) {
            console.error("Failed to update status:", error);
            alert("Failed to update appointment status");
            // Reload to show correct status
            await loadAppointments();
          }
        } else {
          // If cancelled, reload to reset dropdown
          await loadAppointments();
        }
      });
    });

    // Manage appointment button
    document.querySelectorAll(".manage-appointment-btn").forEach((btn) => {
      btn.addEventListener("click", function () {
        const appointmentId = this.dataset.id;
        const appointment = currentAppointments.find(
          (a) => a.id == appointmentId
        );

        if (appointment) {
          // Open a modal with more options
          openAppointmentManagementModal(appointment);
        }
      });
    });

    // View details button
    document.querySelectorAll(".view-details-btn").forEach((btn) => {
      btn.addEventListener("click", function () {
        const appointmentId = this.dataset.id;
        const appointment = currentAppointments.find(
          (a) => a.id == appointmentId
        );

        if (appointment) {
          alert(
            `Appointment Details:\n\n` +
              `Patient: ${appointment.patient_name}\n` +
              `Doctor: ${appointment.doctor_name}\n` +
              `Date: ${appointment.slot_date}\n` +
              `Time: ${appointment.start_time} - ${appointment.end_time}\n` +
              `Type: ${appointment.type}\n` +
              `Status: ${appointment.status}\n` +
              `Notes: ${appointment.notes || "None"}`
          );
        }
      });
    });
  };
  const attachSlotEvents = () => {
    document.querySelectorAll(".edit-slot-btn").forEach((btn) => {
      btn.addEventListener("click", () => editSlot(parseInt(btn.dataset.id)));
    });

    document.querySelectorAll(".delete-slot-btn").forEach((btn) => {
      btn.addEventListener("click", () => deleteSlot(parseInt(btn.dataset.id)));
    });
  };

  const editSlot = (id) => {
    // Search in ALL slots, not filtered by date
    const slot = currentSlots.find((s) => s.id == id); // Use == not ===

    if (!slot) {
      console.error("Slot not found in currentSlots:", id);
      console.error(
        "Available slot IDs:",
        currentSlots.map((s) => s.id)
      );
      alert("Slot not found. It might be for a different date.");
      return;
    }

    console.log("Found slot for editing:", slot);

    modalTitle.textContent = "Edit Appointment Slot";
    slotId.value = slot.id;

    document.getElementById("doctorId").value = slot.doctor_id || slot.doctorId;
    document.getElementById("slotDate").value = slot.slot_date;
    document.getElementById("startTime").value = slot.start_time;
    document.getElementById("endTime").value = slot.end_time;
    document.getElementById("duration").value = 30;
    document.getElementById("maxPatients").value = slot.max_patients || 1;
    document.getElementById("status").value = slot.status || "available";

    slotModal.classList.remove("hidden");
  };
  const deleteSlot = async (id) => {
    if (
      !confirm(
        "Are you sure you want to delete this slot? This cannot be undone."
      )
    )
      return;

    try {
      await makeApiCall(`/api/admin/slots/${id}`, "DELETE");
      await loadSlots();
      alert("Slot deleted successfully!");
    } catch (error) {
      console.error("Delete failed:", error);
      alert("Failed to delete slot");
    }
  };

  const openAddSlotModal = () => {
    modalTitle.textContent = "Create Appointment Slot";
    slotId.value = "";
    slotForm.reset();

    document.getElementById("slotDate").value = selectedDate;
    document.getElementById("startTime").value = "09:00";
    document.getElementById("endTime").value = "09:30";
    document.getElementById("duration").value = 30;
    document.getElementById("maxPatients").value = 1;
    document.getElementById("status").value = "available";

    slotModal.classList.remove("hidden");
  };

  const openBulkModal = () => {
    const today = new Date().toISOString().split("T")[0];
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    const nextWeekStr = nextWeek.toISOString().split("T")[0];

    document.getElementById("bulkStartDate").value = today;
    document.getElementById("bulkEndDate").value = nextWeekStr;
    document.getElementById("bulkDoctorId").value = "";
    document.getElementById("bulkDuration").value = "30";

    bulkModal.classList.remove("hidden");
    updateBulkPreview();
  };

  const updateBulkPreview = () => {
    const startDate = document.getElementById("bulkStartDate").value;
    const endDate = document.getElementById("bulkEndDate").value;
    const doctorId = document.getElementById("bulkDoctorId").value;

    if (startDate && endDate && doctorId) {
      const doctor = currentDoctors.find((d) => d.id == doctorId);
      const doctorName = doctor ? doctor.name : "Unknown Doctor";
      bulkPreview.textContent = `Will create slots for ${doctorName} from ${startDate} to ${endDate}`;
    } else {
      bulkPreview.textContent =
        "Will create slots for selected days between dates";
    }
  };

  const updateWeekDisplay = () => {
    const weekEnd = new Date(currentWeekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    const options = { month: "short", day: "numeric" };
    const startStr = currentWeekStart.toLocaleDateString("en-US", options);
    const endStr = weekEnd.toLocaleDateString("en-US", options);
    const year = weekEnd.getFullYear();

    currentWeek.textContent = `${startStr} - ${endStr}, ${year}`;

    calendarDays.forEach((day, index) => {
      const date = new Date(currentWeekStart);
      date.setDate(date.getDate() + index);
      const dateStr = date.toISOString().split("T")[0];
      const dayNum = date.getDate();

      day.textContent = dayNum;
      day.dataset.date = dateStr;

      day.classList.remove(
        "selected",
        "bg-gradient-to-r",
        "from-indigo-50",
        "to-indigo-100"
      );

      if (dateStr === selectedDate) {
        day.classList.add(
          "selected",
          "bg-gradient-to-r",
          "from-indigo-50",
          "to-indigo-100"
        );
      } else {
        day.className =
          "calendar-day text-center p-4 bg-gray-50 rounded-xl cursor-pointer";
      }

      if (dateStr === new Date().toISOString().split("T")[0]) {
        day.classList.add("font-bold", "text-indigo-600");
      }
    });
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

  addSlotBtn.addEventListener("click", openAddSlotModal);
  bulkSlotsBtn.addEventListener("click", openBulkModal);

  importSlotsBtn.addEventListener("click", () => {
    alert("Import feature would be implemented with file upload");
  });

  closeModal.addEventListener("click", () => {
    slotModal.classList.add("hidden");
  });

  cancelBtn.addEventListener("click", () => {
    slotModal.classList.add("hidden");
  });

  closeBulkModal.addEventListener("click", () => {
    bulkModal.classList.add("hidden");
  });

  cancelBulkBtn.addEventListener("click", () => {
    bulkModal.classList.add("hidden");
  });

  calendarDays.forEach((day) => {
    day.addEventListener("click", () => {
      selectedDate = day.dataset.date;
      updateWeekDisplay();
      renderTimeSlots();
    });
  });

  prevWeek.addEventListener("click", () => {
    currentWeekStart.setDate(currentWeekStart.getDate() - 7);
    updateWeekDisplay();
  });

  nextWeek.addEventListener("click", () => {
    currentWeekStart.setDate(currentWeekStart.getDate() + 7);
    updateWeekDisplay();
  });

  filterDoctor.addEventListener("change", renderTimeSlots);

  addTimeSlot.addEventListener("click", () => {
    const timeContainer = document.querySelector("#bulkModal .space-y-3");
    const newTimeDiv = document.createElement("div");
    newTimeDiv.className = "flex items-center space-x-2";
    newTimeDiv.innerHTML = `
            <input type="time" value="10:00" class="flex-1 px-3 py-2 border border-gray-300 rounded">
            <span>to</span>
            <input type="time" value="10:30" class="flex-1 px-3 py-2 border border-gray-300 rounded">
            <button type="button" class="text-rose-500 hover:text-rose-700 remove-time">
                <i class="fas fa-times"></i>
            </button>
        `;
    timeContainer.insertBefore(newTimeDiv, addTimeSlot);

    newTimeDiv
      .querySelector(".remove-time")
      .addEventListener("click", function () {
        newTimeDiv.remove();
      });
  });

  document.addEventListener("click", function (e) {
    if (e.target.classList.contains("remove-time")) {
      e.target.closest(".flex.items-center.space-x-2").remove();
    }
  });

  document
    .getElementById("bulkStartDate")
    .addEventListener("change", updateBulkPreview);
  document
    .getElementById("bulkEndDate")
    .addEventListener("change", updateBulkPreview);
  document
    .getElementById("bulkDoctorId")
    .addEventListener("change", updateBulkPreview);

  generateBulkBtn.addEventListener("click", async () => {
    console.log("Bulk generation button clicked");

    try {
      // Make sure we can access the modal
      if (!bulkModal || bulkModal.classList.contains("hidden")) {
        console.error("Cannot access bulk modal - it might be hidden");
        alert("Please open the bulk modal first");
        return;
      }

      const doctorId = document.getElementById("bulkDoctorId").value;
      const startDate = document.getElementById("bulkStartDate").value;
      const endDate = document.getElementById("bulkEndDate").value;

      console.log("Doctor ID:", doctorId, "Start:", startDate, "End:", endDate);

      // Validate required fields
      if (!doctorId || doctorId.trim() === "" || doctorId === "Choose Doctor") {
        alert("Please select a doctor");
        document.getElementById("bulkDoctorId").focus();
        return;
      }

      if (!startDate) {
        alert("Please select a start date");
        document.getElementById("bulkStartDate").focus();
        return;
      }

      if (!endDate) {
        alert("Please select an end date");
        document.getElementById("bulkEndDate").focus();
        return;
      }

      // Validate date range
      const start = new Date(startDate);
      const end = new Date(endDate);

      if (start > end) {
        alert("End date must be after start date");
        return;
      }

      // Get working days
      const workingDays = Array.from(
        bulkModal.querySelectorAll('input[type="checkbox"]:checked')
      ).map((cb) => cb.value);

      console.log("Working days:", workingDays);

      if (workingDays.length === 0) {
        alert("Please select at least one working day");
        return;
      }

      // Get time slots - with better error handling
      const timeSlotDivs = bulkModal.querySelectorAll(
        ".flex.items-center.space-x-2"
      );
      console.log("Found time slot containers:", timeSlotDivs.length);

      if (timeSlotDivs.length === 0) {
        alert(
          'No time slots found. Please add time slots using the "Add Another Time Slot" button.'
        );
        return;
      }

      const timeSlots = [];
      let hasInvalidTimeSlot = false;

      timeSlotDivs.forEach((div, index) => {
        console.log(`Processing div ${index}:`, div);

        // Get time inputs - be specific
        const inputs = div.querySelectorAll('input[type="time"]');
        console.log(`Div ${index} has ${inputs.length} time inputs`);

        if (inputs.length >= 2) {
          const startTime = inputs[0].value;
          const endTime = inputs[1].value;

          // Validate time slot
          if (!startTime || !endTime) {
            alert(
              `Time slot ${
                index + 1
              } is incomplete. Please fill both start and end times.`
            );
            hasInvalidTimeSlot = true;
            return;
          }

          if (startTime >= endTime) {
            alert(`Time slot ${index + 1}: End time must be after start time`);
            hasInvalidTimeSlot = true;
            return;
          }

          timeSlots.push({
            start: startTime,
            end: endTime,
          });
        } else {
          alert(`Time slot ${index + 1} is missing time inputs`);
          hasInvalidTimeSlot = true;
        }
      });

      if (hasInvalidTimeSlot) {
        return;
      }

      console.log("Time slots collected:", timeSlots);

      if (timeSlots.length === 0) {
        alert("Please add at least one valid time slot");
        return;
      }

      // Calculate number of slots to create
      const daysDiff = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
      const totalSlots = daysDiff * workingDays.length * timeSlots.length;

      if (totalSlots > 100) {
        if (
          !confirm(
            `This will create ${totalSlots} appointment slots. This may take a while. Continue?`
          )
        ) {
          return;
        }
      }

      // Update button state
      generateBulkBtn.innerHTML =
        '<i class="fas fa-spinner fa-spin mr-2"></i> Generating...';
      generateBulkBtn.disabled = true;

      let slotsCreated = 0;
      let errors = 0;
      const errorMessages = [];

      // Create slots for each day in range
      for (
        let date = new Date(start);
        date <= end;
        date.setDate(date.getDate() + 1)
      ) {
        const dayName = date
          .toLocaleDateString("en-US", { weekday: "long" })
          .toLowerCase();

        if (workingDays.includes(dayName)) {
          const dateStr = date.toISOString().split("T")[0];

          // Create each time slot for this day
          for (const timeSlot of timeSlots) {
            try {
              const slotData = {
                doctor_id: parseInt(doctorId),
                slot_date: dateStr,
                start_time: timeSlot.start,
                end_time: timeSlot.end,
                status: "available",
                max_patients: 1,
              };

              console.log("Creating slot:", slotData);

              const response = await makeApiCall(
                "/api/admin/slots",
                "POST",
                slotData
              );

              if (response && (response.success || response.id)) {
                slotsCreated++;
              } else {
                errors++;
                errorMessages.push(
                  `Failed to create slot for ${dateStr} ${timeSlot.start}-${timeSlot.end}`
                );
              }

              // Small delay to prevent overwhelming the server
              await new Promise((resolve) => setTimeout(resolve, 50));
            } catch (slotError) {
              errors++;
              console.error("Slot creation error:", slotError);
              errorMessages.push(
                `Error creating slot for ${dateStr} ${timeSlot.start}-${timeSlot.end}: ${slotError.message}`
              );
            }
          }
        }

        // Show progress every 10 days
        if (slotsCreated % (10 * timeSlots.length) === 0) {
          console.log(`Progress: ${slotsCreated} slots created so far...`);
        }
      }

      // Close modal and show results
      bulkModal.classList.add("hidden");

      // Reload slots
      await loadSlots();

      // Show success/error message
      if (errors > 0) {
        alert(
          `Created ${slotsCreated} slots with ${errors} errors.\n\nSome errors:\n${errorMessages
            .slice(0, 5)
            .join("\n")}${errorMessages.length > 5 ? "\n...and more" : ""}`
        );
      } else {
        alert(`✅ Successfully created ${slotsCreated} appointment slots!`);
      }
    } catch (error) {
      console.error("Bulk generation failed:", error);
      alert(`Failed to generate bulk slots: ${error.message}`);
    } finally {
      // Reset button state
      generateBulkBtn.innerHTML = "Generate Slots";
      generateBulkBtn.disabled = false;
    }
  });

  slotForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = {
      doctor_id: parseInt(document.getElementById("doctorId").value),
      slot_date: document.getElementById("slotDate").value,
      start_time: document.getElementById("startTime").value,
      end_time: document.getElementById("endTime").value,
      max_patients: parseInt(document.getElementById("maxPatients").value) || 1,
      status: document.getElementById("status").value,
    };
    saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Saving...';
    saveBtn.disabled = true;

    try {
      let response;

      if (slotId.value) {
        response = await makeApiCall(
          `/api/admin/slots/${slotId.value}`,
          "PUT",
          formData
        );
      } else {
        response = await makeApiCall("/api/admin/slots", "POST", formData);
      }

      if (response.success || response) {
        slotModal.classList.add("hidden");
        await loadSlots();

        alert(
          slotId.value
            ? "Slot updated successfully!"
            : "Slot created successfully!"
        );
      } else {
        throw new Error("Operation failed");
      }
    } catch (error) {
      console.error("Save failed:", error);
      alert("Failed to save slot");
    } finally {
      saveBtn.innerHTML = "Save Slot";
      saveBtn.disabled = false;
    }
  });

  loadSlots();
  loadAppointments();
  updateWeekDisplay();

  const today = new Date().toISOString().split("T")[0];
  document.getElementById("slotDate").value = today;
  document.getElementById("bulkStartDate").value = today;

  const nextWeekDate = new Date();
  nextWeekDate.setDate(nextWeekDate.getDate() + 7);
  document.getElementById("bulkEndDate").value = nextWeekDate
    .toISOString()
    .split("T")[0];
});
