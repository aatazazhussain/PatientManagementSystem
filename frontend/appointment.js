document.addEventListener("DOMContentLoaded", function () {
    const patientName = document.getElementById("patientName");
    const logoutBtn = document.getElementById("logoutBtn");
    const newAppointmentBtn = document.getElementById("newAppointmentBtn");
    const filterStatus = document.getElementById("filterStatus");
    const refreshAppointments = document.getElementById("refreshAppointments");
    const appointmentsList = document.getElementById("appointmentsList");
    const appointmentHistory = document.getElementById("appointmentHistory");
    const doctorsList = document.getElementById("doctorsList");
    const emergencyAppointmentBtn = document.getElementById("emergencyAppointmentBtn");
    const bookModal = document.getElementById("bookModal");
    const modalTitle = document.getElementById("modalTitle");
    const closeModal = document.getElementById("closeModal");
    const stepBtns = document.querySelectorAll(".step-btn");
    const stepContents = document.querySelectorAll(".step-content");
    const prevStepBtn = document.getElementById("prevStepBtn");
    const nextStepBtn = document.getElementById("nextStepBtn");
    const emergencyModal = document.getElementById("emergencyModal");
    const closeEmergencyModal = document.getElementById("closeEmergencyModal");
    const cancelEmergencyBtn = document.getElementById("cancelEmergencyBtn");
    const submitEmergencyBtn = document.getElementById("submitEmergencyBtn");
    const currentMonth = document.getElementById("currentMonth");
    const prevMonthBtn = document.getElementById("prevMonth");
    const nextMonthBtn = document.getElementById("nextMonth");
    const calendarDays = document.getElementById("calendarDays");

    const API_BASE_URL = "http://localhost:8080";
    const userData = JSON.parse(localStorage.getItem("pms_user") || "{}");

    if (!userData.success || userData.role !== "patient") {
        window.location.href = "index.html";
        return;
    }

    if (userData.name) {
        patientName.textContent = userData.name;
    }

    let currentStep = 1;
    let selectedDoctor = null;
    let selectedDate = null;
    let selectedTime = null;
    let selectedSlot = null;
    let currentDate = new Date();
    let doctors = [];
    let appointments = [];
    let availableSlots = [];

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

    const loadAppointments = async () => {
        try {
            const response = await makeRequest("/api/patient/appointments", "GET");
            if (response && Array.isArray(response)) {
                appointments = response;
                renderAppointments(appointments);
                renderAppointmentHistory(appointments);
            } else {
                appointments = [];
                appointmentsList.innerHTML = `
                    <div class="text-center py-8 text-gray-500">
                        <i class="fas fa-calendar-times text-3xl mb-2"></i>
                        <p>No appointments found</p>
                    </div>
                `;
            }
        } catch (error) {
            console.error("Failed to load appointments");
        }
    };

    const renderAppointments = (appointments) => {
        const statusFilter = filterStatus.value;
        const filteredAppointments = statusFilter
            ? appointments.filter((a) => a.status === statusFilter)
            : appointments.filter(
                (a) => a.status !== "cancelled" && a.status !== "completed"
            );

        if (filteredAppointments.length === 0) {
            appointmentsList.innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <i class="fas fa-calendar-times text-3xl mb-2"></i>
                    <p>No appointments found</p>
                </div>
            `;
            return;
        }

        appointmentsList.innerHTML = "";

        filteredAppointments.forEach((apt) => {
            const statusConfig = {
                confirmed: {
                    bg: "bg-emerald-100",
                    text: "text-emerald-800",
                    label: "Confirmed",
                },
                pending: {
                    bg: "bg-amber-100",
                    text: "text-amber-800",
                    label: "Pending",
                },
                cancelled: {
                    bg: "bg-gray-100",
                    text: "text-gray-800",
                    label: "Cancelled",
                },
                completed: {
                    bg: "bg-blue-100",
                    text: "text-blue-800",
                    label: "Completed",
                },
            };
            const status = statusConfig[apt.status] || statusConfig.pending;

            const html = `
                <div class="appointment-card bg-white border border-gray-200 rounded-xl p-5">
                    <div class="flex justify-between items-start mb-4">
                        <div>
                            <p class="font-bold text-gray-800 text-lg">${apt.doctor_name || "Doctor"
                }</p>
                            <p class="text-gray-600">${apt.specialization || "Consultation"
                }</p>
                        </div>
                        <span class="${status.bg} ${status.text
                } text-xs font-bold px-3 py-1 rounded-full">${status.label}</span>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div class="flex items-center text-gray-600">
                            <i class="far fa-calendar mr-3"></i>
                            <span>${formatDate(apt.slot_date || apt.date)}, ${apt.start_time || apt.time
                }</span>
                        </div>
                        <div class="flex items-center text-gray-600">
                            <i class="fas fa-map-marker-alt mr-3"></i>
                            <span>${apt.specialization
                    ? `${apt.specialization} Wing`
                    : "Hospital"
                }</span>
                        </div>
                    </div>
                    <div class="flex justify-end space-x-3">
                        ${apt.status === "pending"
                    ? `
                            <button class="cancel-appointment-btn px-4 py-2 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition" data-id="${apt.id}">
                                Cancel
                            </button>
                        `
                    : ""
                }
                        ${apt.status === "pending"
                    ? `
                            <button class="reschedule-btn px-4 py-2 bg-emerald-600 text-white font-semibold rounded-xl hover:bg-emerald-700 transition" data-id="${apt.id}">
                                Reschedule
                            </button>
                        `
                    : ""
                }
                    </div>
                </div>
            `;
            appointmentsList.innerHTML += html;
        });

        attachAppointmentEvents();
    };

    const renderAppointmentHistory = (appointments) => {
        const historyAppointments = appointments.filter(
            (a) => a.status === "completed" || a.status === "cancelled"
        );

        if (historyAppointments.length === 0) {
            appointmentHistory.innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <p>No appointment history</p>
                </div>
            `;
            return;
        }

        appointmentHistory.innerHTML = "";

        historyAppointments.slice(0, 5).forEach((apt) => {
            const statusColor =
                apt.status === "completed"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-gray-100 text-gray-800";
            const statusText = apt.status === "completed" ? "Completed" : "Cancelled";

            const html = `
                <div class="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                    <div>
                        <p class="font-bold text-gray-800">${apt.doctor_name || "Doctor"
                }</p>
                        <p class="text-sm text-gray-600">${apt.specialization || "Consultation"
                } • ${formatDate(apt.slot_date || apt.date)}</p>
                    </div>
                    <span class="${statusColor} text-xs font-bold px-3 py-1 rounded-full">${statusText}</span>
                </div>
            `;
            appointmentHistory.innerHTML += html;
        });
    };

    const loadDoctors = async () => {
        try {
            const response = await makeRequest('/api/patient/doctors', 'GET');

            if (response && Array.isArray(response)) {
                doctors = response;
                updateDoctorsUI();
            } else {
                doctors = [];
                doctorsList.innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <i class="fas fa-user-md text-3xl mb-2"></i>
                    <p>No doctors available</p>
                </div>
            `;
            }
        } catch (error) {
            console.error('Failed to load doctors:', error);
        }
    };

    const updateDoctorsUI = () => {
        updateDoctorsList();
        updateDoctorOptions();
    };

    const updateDoctorsList = () => {
        doctorsList.innerHTML = "";

        if (doctors.length === 0) {
            doctorsList.innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <i class="fas fa-user-md text-3xl mb-2"></i>
                    <p>No doctors available</p>
                </div>
            `;
            return;
        }

        doctors.forEach((doctor) => {
            const initials = doctor.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase();
            const html = `
                <div class="flex items-center p-3 hover:bg-gray-50 rounded-xl transition cursor-pointer doctor-select" data-id="${doctor.id}">
                    <div class="w-12 h-12 bg-gradient-to-r from-indigo-400 to-indigo-500 rounded-full flex items-center justify-center text-white font-bold mr-4">${initials}</div>
                    <div class="flex-1">
                        <p class="font-semibold text-gray-800">${doctor.name}</p>
                        <p class="text-sm text-gray-600">Doctor</p>
                    </div>
                    <i class="fas fa-chevron-right text-gray-400"></i>
                </div>
            `;
            doctorsList.innerHTML += html;
        });

        document.querySelectorAll(".doctor-select").forEach((btn) => {
            btn.addEventListener("click", function () {
                const doctorId = this.dataset.id;
                const doctor = doctors.find((d) => d.id == doctorId);
                if (doctor) {
                    selectedDoctor = doctor;
                    openBookModal();
                }
            });
        });
    };

    const updateDoctorOptions = () => {
        const container = document.getElementById("doctorOptionsContainer");

        if (!container) {
            return;
        }

        if (doctors.length === 0) {
            container.innerHTML = `
            <div class="col-span-2 text-center py-8 text-gray-500">
                <i class="fas fa-user-md text-3xl mb-2"></i>
                <p>No doctors available</p>
            </div>
        `;
            return;
        }

        container.innerHTML = "";

        doctors.forEach((doctor) => {
            const initials = doctor.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase();

            const html = `
            <div class="doctor-option border-2 border-gray-200 rounded-xl p-6 cursor-pointer transition hover:border-emerald-400 hover:bg-emerald-50" data-id="${doctor.id}">
                <div class="flex items-center mb-4">
                    <div class="w-16 h-16 bg-gradient-to-r from-indigo-400 to-indigo-500 rounded-full flex items-center justify-center text-white text-xl font-bold mr-4">${initials}</div>
                    <div>
                        <p class="font-bold text-gray-800 text-lg">${doctor.name}</p>
                        <p class="text-emerald-600 font-semibold">${doctor.specialization || "General Physician"}</p>
                    </div>
                </div>
                <div class="text-sm text-gray-600 space-y-1">
                    <p><i class="fas fa-graduation-cap mr-2"></i>${doctor.qualification || "Medical Doctor"}</p>
                    <p><i class="fas fa-dollar-sign mr-2"></i>Fee: $${doctor.consultation_fee || "Consultation fee not set"}</p>
                    <p><i class="fas fa-clock mr-2"></i>Experience: ${doctor.experience_years || "0"} years</p>
                </div>
            </div>
        `;

            container.innerHTML += html;
        });

        document.querySelectorAll(".doctor-option").forEach((option) => {
            option.addEventListener("click", function () {
                document.querySelectorAll(".doctor-option").forEach((opt) => {
                    opt.classList.remove("border-emerald-400", "bg-emerald-50");
                    opt.classList.add("border-gray-200");
                });

                this.classList.add("border-emerald-400", "bg-emerald-50");
                this.classList.remove("border-gray-200");

                const doctorId = this.dataset.id;
                selectedDoctor = doctors.find((d) => d.id == doctorId);
                updateSelectedDoctorPreview();
            });
        });

        if (selectedDoctor) {
            const doctorOption = document.querySelector(`.doctor-option[data-id="${selectedDoctor.id}"]`);
            if (doctorOption) {
                document.querySelectorAll(".doctor-option").forEach((opt) => {
                    opt.classList.remove("border-emerald-400", "bg-emerald-50");
                    opt.classList.add("border-gray-200");
                });
                doctorOption.classList.add("border-emerald-400", "bg-emerald-50");
                doctorOption.classList.remove("border-gray-200");
                updateSelectedDoctorPreview();
            }
        }
    };

    const loadAvailableSlots = async (doctorId = 0) => {
        try {
            const endpoint =
                doctorId > 0
                    ? `/api/patient/available-slots?doctor_id=${doctorId}`
                    : "/api/patient/available-slots";
            const response = await makeRequest(endpoint, "GET");
            if (response && Array.isArray(response)) {
                availableSlots = response;
                return availableSlots;
            } else {
                availableSlots = [];
                return [];
            }
        } catch (error) {
            console.error("Failed to load available slots");
            return [];
        }
    };

    const updateSelectedDoctorPreview = () => {
        if (selectedDoctor) {
            const preview = document.getElementById("selectedDoctorPreview");
            const initials = selectedDoctor.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase();
            preview.innerHTML = `
                <div class="flex items-center">
                    <div class="w-12 h-12 bg-gradient-to-r from-indigo-400 to-indigo-500 rounded-full flex items-center justify-center text-white font-bold mr-4">${initials}</div>
                    <div>
                        <p class="font-bold text-gray-800">${selectedDoctor.name}</p>
                        <p class="text-emerald-600">Doctor</p>
                    </div>
                </div>
            `;

            document.getElementById("previewFee").textContent = `$--`;
            document.getElementById("confirmDoctor").textContent =
                selectedDoctor.name;
            document.getElementById("confirmFee").textContent = `$--`;
        }
    };

    const updateCalendar = () => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        currentMonth.textContent = currentDate.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
        });

        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDay = firstDay.getDay();

        calendarDays.innerHTML = "";

        for (let i = 0; i < startingDay; i++) {
            const emptyDiv = document.createElement("div");
            emptyDiv.className = "text-center py-2";
            calendarDays.appendChild(emptyDiv);
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (let day = 1; day <= daysInMonth; day++) {
            const dayDiv = document.createElement("div");
            dayDiv.className =
                "calendar-day text-center py-2 cursor-pointer rounded-lg";

            const currentDay = new Date(year, month, day);
            currentDay.setHours(0, 0, 0, 0);

            if (currentDay.getTime() === today.getTime()) {
                dayDiv.classList.add("bg-emerald-100", "text-emerald-800", "font-bold");
            } else if (currentDay < today) {
                dayDiv.classList.add("text-gray-400");
            } else {
                dayDiv.classList.add("text-gray-800", "hover:bg-gray-100");
            }

            dayDiv.textContent = day;
            dayDiv.dataset.date = currentDay.toISOString().split("T")[0];

            dayDiv.addEventListener("click", async function () {
                document.querySelectorAll(".calendar-day").forEach((d) => {
                    d.classList.remove("selected", "bg-emerald-200");
                });
                this.classList.add("selected", "bg-emerald-200");
                selectedDate = this.dataset.date;
                await updateTimeSlots();
            });

            calendarDays.appendChild(dayDiv);
        }
    };

    const updateTimeSlots = async () => {
        if (!selectedDate || !selectedDoctor) return;

        const timeSlotsContainer = document.getElementById("timeSlots");
        timeSlotsContainer.innerHTML =
            '<div class="col-span-2 text-center py-4 text-gray-500"><i class="fas fa-spinner fa-spin mr-2"></i> Loading slots...</div>';

        try {
            const slots = await loadAvailableSlots(selectedDoctor.id);

            const slotsForDate = slots.filter(
                (slot) => slot.slot_date === selectedDate
            );

            if (slotsForDate.length === 0) {
                timeSlotsContainer.innerHTML = `
                    <div class="col-span-2 text-center py-4 text-gray-500">
                        <p>No slots available for ${formatDate(selectedDate)}</p>
                    </div>
                `;
                return;
            }

            timeSlotsContainer.innerHTML = "";

            slotsForDate.forEach((slot) => {
                const slotDiv = document.createElement("div");
                slotDiv.className = `text-center py-3 rounded-xl cursor-pointer transition slot-available text-white hover:opacity-90`;
                slotDiv.textContent = `${slot.start_time} - ${slot.end_time}`;
                slotDiv.dataset.slotId = slot.id;

                slotDiv.addEventListener("click", function () {
                    document.querySelectorAll("#timeSlots > div").forEach((s) => {
                        s.classList.remove("ring-2", "ring-white", "ring-offset-2");
                    });
                    this.classList.add("ring-2", "ring-white", "ring-offset-2");
                    selectedTime = `${slot.start_time} - ${slot.end_time}`;
                    selectedSlot = slot.id;

                    document.getElementById("previewDate").textContent =
                        formatDate(selectedDate);
                    document.getElementById("previewTime").textContent = selectedTime;
                    document.getElementById("confirmDateTime").textContent = `${formatDate(selectedDate)} at ${slot.start_time}`;
                });

                timeSlotsContainer.appendChild(slotDiv);
            });
        } catch (error) {
            timeSlotsContainer.innerHTML = `
                <div class="col-span-2 text-center py-4 text-gray-500">
                    <p>Failed to load time slots</p>
                </div>
            `;
        }
    };

    const formatDate = (dateStr) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
        });
    };

    const openEmergencyModal = () => {
        emergencyModal.classList.remove("hidden");
    };

    const openBookModal = () => {
        currentStep = 1;
        updateStep();
        modalTitle.textContent = "Book New Appointment";

        const today = new Date().toISOString().split("T")[0];
        document.getElementById("appointmentDate").value = today;
        selectedDate = today;

        bookModal.classList.remove("hidden");
        
        updateDoctorOptions();
        
        updateTimeSlots();
    };

    const updateStep = () => {
        stepBtns.forEach((btn, index) => {
            if (index + 1 === currentStep) {
                btn.classList.remove("bg-gray-200", "text-gray-700");
                btn.classList.add("bg-emerald-600", "text-white");
            } else {
                btn.classList.remove("bg-emerald-600", "text-white");
                btn.classList.add("bg-gray-200", "text-gray-700");
            }
        });

        stepContents.forEach((content, index) => {
            if (index + 1 === currentStep) {
                content.classList.remove("hidden");
            } else {
                content.classList.add("hidden");
            }
        });

        prevStepBtn.classList.toggle("hidden", currentStep === 1);

        if (currentStep === 3) {
            nextStepBtn.textContent = "Confirm Booking";
            nextStepBtn.innerHTML =
                'Confirm Booking <i class="fas fa-check ml-2"></i>';
        } else {
            nextStepBtn.textContent = "Next Step";
            nextStepBtn.innerHTML =
                'Next Step <i class="fas fa-arrow-right ml-2"></i>';
        }
    };

    const attachAppointmentEvents = () => {
        document.querySelectorAll(".cancel-appointment-btn").forEach((btn) => {
            btn.addEventListener("click", async function () {
                const appointmentId = parseInt(this.dataset.id);

                if (confirm("Are you sure you want to cancel this appointment?")) {
                    try {
                        const response = await makeRequest(
                            `/api/patient/appointments/${appointmentId}/cancel`,
                            "PUT"
                        );
                        if (response && response.success) {
                            await loadAppointments();
                            alert("Appointment cancelled successfully!");
                        } else {
                            throw new Error("Cancel failed");
                        }
                    } catch (error) {
                        alert("Failed to cancel appointment");
                    }
                }
            });
        });

        document.querySelectorAll('.reschedule-btn').forEach(btn => {
            btn.addEventListener('click', async function () {
                const appointmentId = parseInt(this.dataset.id);
                const appointment = appointments.find(a => a.id === appointmentId);

                if (appointment) {
                    if (doctors.length === 0) {
                        await loadDoctors();
                    }

                    selectedDoctor = doctors.find(d => d.name === appointment.doctor_name) ||
                        doctors.find(d => d.specialization === appointment.specialization) ||
                        doctors[0];

                    if (selectedDoctor) {
                        openBookModal();
                    } else {
                        alert('Doctor information not available for rescheduling.');
                    }
                }
            });
        });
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

    newAppointmentBtn.addEventListener("click", () => openBookModal());
    emergencyAppointmentBtn.addEventListener("click", openEmergencyModal);
    filterStatus.addEventListener("change", () => renderAppointments(appointments));
    refreshAppointments.addEventListener("click", () => loadAppointments());
    closeModal.addEventListener("click", () => { bookModal.classList.add("hidden"); });
    closeEmergencyModal.addEventListener("click", () => { emergencyModal.classList.add("hidden"); });
    cancelEmergencyBtn.addEventListener("click", () => { emergencyModal.classList.add("hidden"); });

    prevStepBtn.addEventListener("click", () => {
        if (currentStep > 1) {
            currentStep--;
            updateStep();
        }
    });

    nextStepBtn.addEventListener("click", async () => {
        if (currentStep === 1) {
            if (!selectedDoctor) {
                alert("Please select a doctor");
                return;
            }
            currentStep++;
            updateStep();
            await updateTimeSlots();
        } else if (currentStep === 2) {
            if (!selectedDate || !selectedSlot) {
                alert("Please select a date and time slot");
                return;
            }
            currentStep++;
            updateStep();
        } else if (currentStep === 3) {
            const appointmentType = document.querySelector('input[name="appointmentType"]:checked').value;
            const notes = document.getElementById("appointmentReason").value;
            const appointmentData = { slot_id: parseInt(selectedSlot), type: appointmentType, notes: notes };

            nextStepBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Booking...';
            nextStepBtn.disabled = true;

            try {
                const response = await makeRequest("/api/patient/appointments", "POST", appointmentData);
                if (response && response.success) {
                    bookModal.classList.add("hidden");
                    await loadAppointments();

                    if (appointmentType === "emergency") {
                        alert("Emergency appointment requested! Hospital will contact you within 5 minutes.");
                    } else {
                        alert("Appointment booked successfully! Status: Pending (Waiting for confirmation)");
                    }
                } else {
                    throw new Error("Booking failed");
                }
            } catch (error) {
                alert("Failed to book appointment. Please try again.");
            } finally {
                nextStepBtn.innerHTML = 'Confirm Booking <i class="fas fa-check ml-2"></i>';
                nextStepBtn.disabled = false;
            }
        }
    });

    submitEmergencyBtn.addEventListener("click", async () => {
        const description = document.getElementById("emergencyDescription").value.trim();

        if (!description) {
            alert("Please describe your emergency");
            return;
        }

        submitEmergencyBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Requesting...';
        submitEmergencyBtn.disabled = true;

        try {
            const slots = await loadAvailableSlots();
            if (slots && slots.length > 0) {
                const firstSlot = slots[0];
                const emergencyData = {
                    slot_id: parseInt(firstSlot.id),
                    type: "emergency",
                    notes: "EMERGENCY: " + description,
                };

                const response = await makeRequest("/api/patient/appointments", "POST", emergencyData);
                if (response && response.success) {
                    emergencyModal.classList.add("hidden");
                    await loadAppointments();
                    alert("Emergency appointment requested! Hospital will contact you within 5 minutes.");
                } else {
                    throw new Error("Emergency request failed");
                }
            } else {
                alert("No available slots for emergency. Please call 911 directly.");
            }
        } catch (error) {
            alert("Failed to request emergency appointment. Please call 911 directly.");
        } finally {
            submitEmergencyBtn.innerHTML = "Request Emergency";
            submitEmergencyBtn.disabled = false;
        }
    });

    prevMonthBtn.addEventListener("click", () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        updateCalendar();
    });

    nextMonthBtn.addEventListener("click", () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        updateCalendar();
    });

    document.getElementById("appointmentDate").addEventListener("change", function () {
        selectedDate = this.value;
        updateTimeSlots();
    });

    loadAppointments();
    loadDoctors();
    updateCalendar();

    const today = new Date().toISOString().split("T")[0];
    document.getElementById("appointmentDate").value = today;
    selectedDate = today;
});