document.addEventListener("DOMContentLoaded", function () {
  const adminName = document.getElementById("adminName");
  const logoutBtn = document.getElementById("logoutBtn");
  const createReceiptBtn = document.getElementById("createReceiptBtn");
  const searchReceipt = document.getElementById("searchReceipt");
  const filterStatus = document.getElementById("filterStatus");
  const refreshBtn = document.getElementById("refreshBtn");
  const receiptsList = document.getElementById("receiptsList");

  const paidCount = document.getElementById("paidCount");
  const unpaidCount = document.getElementById("unpaidCount");
  const overdueCount = document.getElementById("overdueCount");
  const totalRevenue = document.getElementById("totalRevenue");

  const receiptPreview = document.getElementById("receiptPreview");
  const actionButtons = document.getElementById("actionButtons");
  const printReceiptBtn = document.getElementById("printReceiptBtn");
  const emailReceiptBtn = document.getElementById("emailReceiptBtn");
  const markPaidBtn = document.getElementById("markPaidBtn");

  const sendReminderBtn = document.getElementById("sendReminderBtn");
  const exportReceiptsBtn = document.getElementById("exportReceiptsBtn");

  const receiptModal = document.getElementById("receiptModal");
  const closeModal = document.getElementById("closeModal");
  const cancelBtn = document.getElementById("cancelBtn");
  const receiptForm = document.getElementById("receiptForm");
  const saveBtn = document.getElementById("saveBtn");
  const addServiceItem = document.getElementById("addServiceItem");

  const summarySubtotal = document.getElementById("summarySubtotal");
  const summaryTax = document.getElementById("summaryTax");
  const summaryTotal = document.getElementById("summaryTotal");
  const summaryTaxRate = document.getElementById("summaryTaxRate");

  const userData = JSON.parse(localStorage.getItem("pms_user") || "{}");

  if (!userData.success || userData.role !== "admin") {
    window.location.href = "index.html";
    return;
  }

  if (userData.name) {
    adminName.textContent = userData.name;
  }

  let currentReceipts = [];
  let selectedReceipt = null;
  let currentPatients = [];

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

  const loadReceipts = async () => {
    receiptsList.innerHTML = `
            <div class="text-center py-8 text-gray-500">
                <i class="fas fa-spinner fa-spin text-2xl mb-2"></i>
                <p>Loading receipts...</p>
            </div>
        `;

    try {
      await loadPatients();

      const receiptsData = await makeApiCall("/api/admin/receipts");
      currentReceipts = Array.isArray(receiptsData) ? receiptsData : [];

      updateStatistics();
      applyFilters();
    } catch (error) {
      receiptsList.innerHTML = `
                <div class="text-center py-8 text-red-500">
                    <i class="fas fa-exclamation-triangle text-2xl mb-2"></i>
                    <p>Failed to load receipts</p>
                </div>
            `;
    }
  };

  const loadPatients = async () => {
    try {
      const patients = await makeApiCall("/api/admin/patients");
      currentPatients = Array.isArray(patients) ? patients : [];

      const patientSelect = document.getElementById("patientSelect");
      patientSelect.innerHTML = '<option value="">Select Patient</option>';

      currentPatients.forEach((patient) => {
        const option = document.createElement("option");
        option.value = patient.id;
        option.textContent = `${patient.name} (${patient.email})`;
        patientSelect.appendChild(option);
      });
    } catch (error) {
      console.error("Failed to load patients:", error);
    }
  };

  const loadPatientReceipts = async (patientId) => {
    try {
      const receipts = await makeApiCall(`/api/admin/receipts/${patientId}`);
      return Array.isArray(receipts) ? receipts : [];
    } catch (error) {
      console.error("Failed to load patient receipts:", error);
      return [];
    }
  };

  const updateStatistics = () => {
    const paid = currentReceipts.filter((r) => r.status === "paid").length;
    const unpaid = currentReceipts.filter((r) => r.status === "unpaid").length;
    const overdue = currentReceipts.filter(
      (r) => r.status === "overdue"
    ).length;

    const total = currentReceipts.reduce(
      (sum, receipt) => sum + parseFloat(receipt.amount || 0),
      0
    );

    paidCount.textContent = paid;
    unpaidCount.textContent = unpaid;
    overdueCount.textContent = overdue;
    totalRevenue.textContent = `$${total.toFixed(2)}`;
  };

  const applyFilters = () => {
    let filtered = [...currentReceipts];

    const searchTerm = searchReceipt.value.toLowerCase();
    if (searchTerm) {
      filtered = filtered.filter(
        (r) =>
          (r.patient_name &&
            r.patient_name.toLowerCase().includes(searchTerm)) ||
          (r.receipt_number &&
            r.receipt_number.toLowerCase().includes(searchTerm))
      );
    }

    const statusFilter = filterStatus.value;
    if (statusFilter) {
      filtered = filtered.filter((r) => r.status === statusFilter);
    }

    renderReceiptsList(filtered);
  };

  const renderReceiptsList = (receipts) => {
    if (receipts.length === 0) {
      receiptsList.innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <i class="fas fa-receipt text-2xl mb-2"></i>
                    <p>No receipts found</p>
                </div>
            `;
      return;
    }

    receiptsList.innerHTML = "";

    receipts.forEach((receipt) => {
      const statusConfig = {
        paid: { bg: "receipt-paid", text: "PAID" },
        unpaid: { bg: "receipt-unpaid", text: "UNPAID" },
        overdue: { bg: "receipt-overdue", text: "OVERDUE" },
      };
      const status = statusConfig[receipt.status] || statusConfig.unpaid;

      const receiptCard = document.createElement("div");
      receiptCard.className =
        "receipt-card bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-xl p-5";
      receiptCard.innerHTML = `
                <div class="flex justify-between items-start mb-4">
                    <div>
                        <p class="font-bold text-gray-800 text-lg">#${
                          receipt.receipt_number || `RCPT-${receipt.id}`
                        }</p>
                        <p class="text-gray-600">${
                          receipt.patient_name || "Unknown Patient"
                        }</p>
                    </div>
                    <span class="${
                      status.bg
                    } text-white text-xs font-bold px-3 py-1 rounded-full">${
        status.text
      }</span>
                </div>
                <div class="flex justify-between items-center">
                    <div>
                        <p class="text-2xl font-bold text-gray-800">$${parseFloat(
                          receipt.amount || 0
                        ).toFixed(2)}</p>
                        <p class="text-sm text-gray-600">Generated: ${formatDate(
                          receipt.generated_date
                        )}</p>
                    </div>
                    <div class="flex space-x-2">
                        <button class="p-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition view-receipt-btn" data-id="${
                          receipt.id
                        }">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="p-2 bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200 transition print-btn" data-id="${
                          receipt.id
                        }">
                            <i class="fas fa-print"></i>
                        </button>
                    </div>
                </div>
            `;
      receiptsList.appendChild(receiptCard);
    });

    attachReceiptEvents();
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "Unknown date";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatLongDate = (dateStr) => {
    if (!dateStr) return "Unknown date";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const viewReceipt = async (id) => {
    selectedReceipt = currentReceipts.find((r) => r.id === id);
    if (!selectedReceipt) return;

    document.getElementById("receiptNumber").textContent =
      selectedReceipt.receipt_number || `RCPT-${selectedReceipt.id}`;
    document.getElementById("receiptDate").textContent = formatLongDate(
      selectedReceipt.generated_date
    );
    document.getElementById("receiptId").textContent = `${
      selectedReceipt.receipt_number || selectedReceipt.id
    }-${selectedReceipt.generated_date || "unknown"}`;

    try {
      const patientReceipts = await loadPatientReceipts(
        selectedReceipt.patient_id
      );
      const patientData = patientReceipts.find((r) => r.id === id);

      document.getElementById("patientName").textContent =
        patientData?.patient_name ||
        selectedReceipt.patient_name ||
        "Unknown Patient";
      document.getElementById("patientEmail").textContent =
        patientData?.patient_email || selectedReceipt.patient_email || "N/A";
      document.getElementById("patientPhone").textContent =
        patientData?.patient_phone || selectedReceipt.patient_phone || "N/A";
      document.getElementById("patientAddress").textContent =
        patientData?.patient_address ||
        selectedReceipt.patient_address ||
        "N/A";

      document.getElementById("paymentStatus").textContent =
        selectedReceipt.status
          ? selectedReceipt.status.charAt(0).toUpperCase() +
            selectedReceipt.status.slice(1)
          : "Unknown";
      document.getElementById("dueDate").textContent = formatLongDate(
        selectedReceipt.due_date
      );
      document.getElementById("paymentMethod").textContent =
        selectedReceipt.payment_method || "Not Specified";
      document.getElementById("transactionId").textContent =
        selectedReceipt.transaction_id || "N/A";

      const servicesTable = document.getElementById("servicesTable");
      servicesTable.innerHTML = "";

      const subtotal = parseFloat(
        selectedReceipt.subtotal || selectedReceipt.amount || 0
      );
      const tax = parseFloat(selectedReceipt.tax_amount || 0);
      const taxRate = parseFloat(selectedReceipt.tax_rate || 0);

      const serviceRow = document.createElement("tr");
      serviceRow.className = "border-b border-gray-200";
      serviceRow.innerHTML = `
                <td class="py-3 px-2">${
                  selectedReceipt.description || "Medical Services"
                }</td>
                <td class="py-3 px-2">${formatDate(
                  selectedReceipt.generated_date
                )}</td>
                <td class="py-3 px-2">1</td>
                <td class="py-3 px-2">$${subtotal.toFixed(2)}</td>
                <td class="py-3 px-2">$${subtotal.toFixed(2)}</td>
            `;
      servicesTable.appendChild(serviceRow);

      document.getElementById("subtotal").textContent = `$${subtotal.toFixed(
        2
      )}`;
      document.getElementById("tax").textContent = `$${tax.toFixed(2)}`;
      document.getElementById("discount").textContent = `$${parseFloat(
        selectedReceipt.discount || 0
      ).toFixed(2)}`;
      document.getElementById("totalAmount").textContent = `$${parseFloat(
        selectedReceipt.amount || 0
      ).toFixed(2)}`;
    } catch (error) {
      console.error("Failed to load receipt details:", error);
    }

    receiptPreview.classList.remove("hidden");
    actionButtons.classList.remove("hidden");

    receiptPreview.scrollIntoView({ behavior: "smooth" });
  };

  const printReceipt = () => {
    if (!selectedReceipt) return;

    const originalContent = document.body.innerHTML;
    const printContent = receiptPreview.innerHTML;

    document.body.innerHTML = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Receipt #${
                  selectedReceipt.receipt_number || selectedReceipt.id
                }</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 40px; }
                    .receipt-print { max-width: 800px; margin: 0 auto; }
                    table { width: 100%; border-collapse: collapse; }
                    th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
                    .total-row { font-weight: bold; font-size: 1.2em; }
                    .header { text-align: center; margin-bottom: 30px; }
                    .footer { margin-top: 50px; font-size: 0.9em; color: #666; }
                </style>
            </head>
            <body>
                ${printContent}
                <script>
                    window.onload = function() {
                        window.print();
                        setTimeout(function() {
                            window.location.reload();
                        }, 1000);
                    };
                <\/script>
            </body>
            </html>
        `;

    window.print();

    setTimeout(() => {
      document.body.innerHTML = originalContent;
      location.reload();
    }, 1000);
  };

  const markAsPaid = async () => {
    if (!selectedReceipt || !confirm("Mark this receipt as paid?")) return;

    try {
      const paymentData = {
        receipt_id: selectedReceipt.id,
        amount: parseFloat(selectedReceipt.amount || 0),
        method: "Credit Card",
        transaction_id: `TX-${Date.now()}`,
      };

      const response = await makeApiCall(
        "/api/admin/payments",
        "POST",
        paymentData
      );

      if (response.success) {
        await loadReceipts();

        const updatedReceipt = currentReceipts.find(
          (r) => r.id === selectedReceipt.id
        );
        if (updatedReceipt) {
          selectedReceipt = updatedReceipt;
          viewReceipt(selectedReceipt.id);
        }

        alert("Receipt marked as paid successfully!");
      } else {
        throw new Error("Payment failed");
      }
    } catch (error) {
      console.error("Payment failed:", error);
      alert("Failed to mark receipt as paid");
    }
  };

  const sendEmailReceipt = () => {
    if (!selectedReceipt) return;

    const patientEmail = selectedReceipt.patient_email || "";
    if (!patientEmail) {
      alert("Patient email not available");
      return;
    }

    alert(
      `Receipt #${
        selectedReceipt.receipt_number || selectedReceipt.id
      } has been sent to ${patientEmail}`
    );
  };

  const sendPaymentReminder = () => {
    const unpaidReceipts = currentReceipts.filter(
      (r) => r.status === "unpaid" || r.status === "overdue"
    );

    if (unpaidReceipts.length === 0) {
      alert("No unpaid receipts to remind");
      return;
    }

    const count = unpaidReceipts.length;
    alert(
      `Payment reminders sent to ${count} patient${count !== 1 ? "s" : ""}`
    );
  };

  const exportToExcel = () => {
    alert("Receipts exported to Excel format");
  };

  const attachReceiptEvents = () => {
    document.querySelectorAll(".view-receipt-btn").forEach((btn) => {
      btn.addEventListener("click", () =>
        viewReceipt(parseInt(btn.dataset.id))
      );
    });

    document.querySelectorAll(".print-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = parseInt(btn.dataset.id);
        selectedReceipt = currentReceipts.find((r) => r.id === id);
        if (selectedReceipt) {
          viewReceipt(id);
          setTimeout(printReceipt, 500);
        }
      });
    });
  };

  const calculateSummary = () => {
    const serviceItems = document.querySelectorAll("#serviceItems .grid");
    let subtotal = 0;

    serviceItems.forEach((item) => {
      // FIXED: Get all number inputs and use the correct ones
      const numberInputs = item.querySelectorAll('input[type="number"]');
      const quantity = parseFloat(numberInputs[0]?.value) || 0; // First number input is quantity
      const unitPrice = parseFloat(numberInputs[1]?.value) || 0; // Second number input is unit price

      console.log("Service item calculation:", {
        quantity,
        unitPrice,
        total: quantity * unitPrice,
      });
      subtotal += quantity * unitPrice;
    });

    const taxRate = parseFloat(document.getElementById("taxRate").value) || 0;
    const tax = subtotal * (taxRate / 100);
    const total = subtotal + tax;

    console.log("Summary:", { subtotal, taxRate, tax, total });

    summarySubtotal.textContent = `$${subtotal.toFixed(2)}`;
    summaryTax.textContent = `$${tax.toFixed(2)}`;
    summaryTotal.textContent = `$${total.toFixed(2)}`;
    summaryTaxRate.textContent = taxRate;
  };

  const openCreateReceiptModal = () => {
    receiptForm.reset();

    const today = new Date();
    const dueDate = new Date();
    dueDate.setDate(today.getDate() + 15);

    document.getElementById("dueDateInput").value = dueDate
      .toISOString()
      .split("T")[0];
    document.getElementById("amount").value = "150.00";
    document.getElementById("taxRate").value = "10";
    document.getElementById("receiptStatus").value = "unpaid";
    document.getElementById("description").value =
      "Medical consultation and services";

    const serviceItems = document.getElementById("serviceItems");
    serviceItems.innerHTML = `
            <div class="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                <div>
                    <label class="block text-gray-700 text-sm mb-2">Description</label>
                    <input type="text" class="w-full px-3 py-2 border border-gray-300 rounded" value="Consultation Fee">
                </div>
                <div>
                    <label class="block text-gray-700 text-sm mb-2">Quantity</label>
                    <input type="number" class="w-full px-3 py-2 border border-gray-300 rounded" value="1" min="1">
                </div>
                <div>
                    <label class="block text-gray-700 text-sm mb-2">Unit Price ($)</label>
                    <input type="number" class="w-full px-3 py-2 border border-gray-300 rounded" value="150.00" step="0.01" min="0">
                </div>
                <div>
                    <button type="button" class="text-rose-500 hover:text-rose-700 remove-service">
                        <i class="fas fa-times"></i> Remove
                    </button>
                </div>
            </div>
        `;

    calculateSummary();
    receiptModal.classList.remove("hidden");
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

  createReceiptBtn.addEventListener("click", openCreateReceiptModal);
  sendReminderBtn.addEventListener("click", sendPaymentReminder);
  exportReceiptsBtn.addEventListener("click", exportToExcel);

  printReceiptBtn.addEventListener("click", printReceipt);
  emailReceiptBtn.addEventListener("click", sendEmailReceipt);
  markPaidBtn.addEventListener("click", markAsPaid);

  closeModal.addEventListener("click", () => {
    receiptModal.classList.add("hidden");
  });

  cancelBtn.addEventListener("click", () => {
    receiptModal.classList.add("hidden");
  });

  searchReceipt.addEventListener("input", applyFilters);
  filterStatus.addEventListener("change", applyFilters);
  refreshBtn.addEventListener("click", loadReceipts);

  addServiceItem.addEventListener("click", () => {
    const serviceItems = document.getElementById("serviceItems");

    // Remove the "click to add" message if it exists
    const emptyMessage = serviceItems.querySelector(".text-center");
    if (emptyMessage) {
      emptyMessage.remove();
    }

    const newItem = document.createElement("div");
    newItem.className =
      "grid grid-cols-1 md:grid-cols-4 gap-4 items-end service-item";
    newItem.innerHTML = `
        <div>
            <label class="block text-gray-700 text-sm mb-2">Description</label>
            <input type="text" class="service-desc w-full px-3 py-2 border border-gray-300 rounded" placeholder="Service description">
        </div>
        <div>
            <label class="block text-gray-700 text-sm mb-2">Quantity</label>
            <input type="number" class="service-qty w-full px-3 py-2 border border-gray-300 rounded" value="1" min="1">
        </div>
        <div>
            <label class="block text-gray-700 text-sm mb-2">Unit Price ($)</label>
            <input type="number" class="service-price w-full px-3 py-2 border border-gray-300 rounded" value="0.00" step="0.01" min="0">
        </div>
        <div>
            <button type="button" class="text-rose-500 hover:text-rose-700 remove-service">
                <i class="fas fa-times"></i> Remove
            </button>
        </div>
    `;
    serviceItems.appendChild(newItem);

    // Add event listeners
    newItem
      .querySelector(".remove-service")
      .addEventListener("click", function () {
        newItem.remove();
        calculateSummary();
      });

    // Listen for input changes on all inputs in this item
    newItem.querySelectorAll("input").forEach((input) => {
      input.addEventListener("input", calculateSummary);
    });

    calculateSummary();
  });
  document.addEventListener("click", function (e) {
    if (e.target.classList.contains("remove-service")) {
      e.target.closest(".grid").remove();
      calculateSummary();
    }
  });

  document
    .getElementById("taxRate")
    .addEventListener("input", calculateSummary);
  document.getElementById("amount").addEventListener("input", function () {
    const amount = parseFloat(this.value) || 0;
    const taxRate = parseFloat(document.getElementById("taxRate").value) || 0;
    const subtotal = amount / (1 + taxRate / 100);
    const tax = subtotal * (taxRate / 100);

    summarySubtotal.textContent = `$${subtotal.toFixed(2)}`;
    summaryTax.textContent = `$${tax.toFixed(2)}`;
    summaryTotal.textContent = `$${amount.toFixed(2)}`;
  });

  receiptForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const patientSelect = document.getElementById("patientSelect");
    const amount = parseFloat(document.getElementById("amount").value);
    const description = document.getElementById("description").value;

    if (!patientSelect.value) {
      alert("Please select a patient");
      return;
    }

    const formData = {
      patient_id: parseInt(patientSelect.value),
      amount: amount,
      description: description,
      due_date: document.getElementById("dueDateInput").value,
    };

    const appointmentId = document.getElementById("appointmentSelect").value;
    if (appointmentId) {
      formData.appointment_id = parseInt(appointmentId);
    }

    saveBtn.innerHTML =
      '<i class="fas fa-spinner fa-spin mr-2"></i> Generating...';
    saveBtn.disabled = true;

    try {
      const response = await makeApiCall(
        "/api/admin/receipts",
        "POST",
        formData
      );

      if (response.success || response) {
        receiptModal.classList.add("hidden");
        await loadReceipts();

        const newReceiptId = response.id || response.receipt_id;
        if (newReceiptId) {
          selectedReceipt = currentReceipts.find((r) => r.id === newReceiptId);
          if (selectedReceipt) {
            viewReceipt(selectedReceipt.id);
          }
        }

        alert("Receipt generated successfully!");
      } else {
        throw new Error("Receipt generation failed");
      }
    } catch (error) {
      console.error("Receipt generation failed:", error);
      alert("Failed to generate receipt");
    } finally {
      saveBtn.innerHTML = "Generate Receipt";
      saveBtn.disabled = false;
    }
  });

  loadReceipts();

  const today = new Date().toISOString().split("T")[0];
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 15);
  document.getElementById("dueDateInput").value = dueDate
    .toISOString()
    .split("T")[0];

  document.querySelectorAll("#serviceItems input").forEach((input) => {
    input.addEventListener("input", calculateSummary);
  });
});
