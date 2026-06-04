document.addEventListener('DOMContentLoaded', function() {
    const patientName = document.getElementById('patientName');
    const logoutBtn = document.getElementById('logoutBtn');
    const payAllBtn = document.getElementById('payAllBtn');
    const filterPayments = document.getElementById('filterPayments');
    const refreshPayments = document.getElementById('refreshPayments');
    const paymentsList = document.getElementById('paymentsList');
    const paymentHistory = document.getElementById('paymentHistory');
    
    const paidAmount = document.getElementById('paidAmount');
    const pendingAmount = document.getElementById('pendingAmount');
    const overdueAmount = document.getElementById('overdueAmount');
    const totalDue = document.getElementById('totalDue');
    
    const downloadInvoiceBtn = document.getElementById('downloadInvoiceBtn');
    const setupAutoPayBtn = document.getElementById('setupAutoPayBtn');
    
    const paymentModal = document.getElementById('paymentModal');
    const closePaymentModal = document.getElementById('closePaymentModal');
    const cancelPaymentBtn = document.getElementById('cancelPaymentBtn');
    const submitPaymentBtn = document.getElementById('submitPaymentBtn');
    const paymentId = document.getElementById('paymentId');
    
    const successModal = document.getElementById('successModal');
    const closeSuccessModal = document.getElementById('closeSuccessModal');
    const downloadReceiptBtn = document.getElementById('downloadReceiptBtn');
    
    const API_BASE_URL = 'http://localhost:8080';
    const userData = JSON.parse(localStorage.getItem('pms_user') || '{}');
    
    if (!userData.success || userData.role !== 'patient') {
        window.location.href = 'index.html';
        return;
    }
    
    if (userData.name) {
        patientName.textContent = userData.name;
    }
    
    let selectedPayment = null;
    let selectedPaymentMethod = 'card';
    let currentReceipts = [];
    
    async function makeRequest(endpoint, method = 'GET', data = null) {
        const url = `${API_BASE_URL}${endpoint}`;
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include'
        };

        if (data) {
            options.body = JSON.stringify(data);
        }

        try {
            const response = await fetch(url, options);
            
            if (response.status === 401) {
                localStorage.removeItem('pms_user');
                window.location.href = 'index.html';
                return null;
            }
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                return await response.json();
            } else {
                return await response.text();
            }
        } catch (error) {
            console.error('API Request failed:', error);
            throw error;
        }
    }
    
    const loadPayments = async () => {
        try {
            const response = await makeRequest('/api/patient/receipts', 'GET');
            if (response && Array.isArray(response)) {
                currentReceipts = response;
                updatePaymentSummary();
                renderPaymentsList();
                renderPaymentHistory();
            } else {
                currentReceipts = [];
                paymentsList.innerHTML = `
                    <div class="text-center py-8 text-gray-500">
                        <i class="fas fa-receipt text-3xl mb-2"></i>
                        <p>No pending payments found</p>
                    </div>
                `;
            }
        } catch (error) {
            console.error('Failed to load payments');
            alert('Failed to load payments. Please try again.');
        }
    };
    
    const updatePaymentSummary = () => {
        const paid = currentReceipts.filter(p => p.status === 'paid')
            .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
        
        const pending = currentReceipts.filter(p => p.status === 'unpaid' || p.status === 'pending')
            .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
        
        const overdue = currentReceipts.filter(p => p.status === 'overdue')
            .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
        
        const total = pending + overdue;
        
        paidAmount.textContent = `$${paid.toFixed(2)}`;
        pendingAmount.textContent = `$${pending.toFixed(2)}`;
        overdueAmount.textContent = `$${overdue.toFixed(2)}`;
        totalDue.textContent = `$${total.toFixed(2)}`;
    };
    
    const renderPaymentsList = () => {
        const statusFilter = filterPayments.value;
        let filteredReceipts = [];
        
        if (statusFilter === 'paid') {
            filteredReceipts = currentReceipts.filter(p => p.status === 'paid');
        } else if (statusFilter === 'pending') {
            filteredReceipts = currentReceipts.filter(p => p.status === 'unpaid' || p.status === 'pending');
        } else if (statusFilter === 'overdue') {
            filteredReceipts = currentReceipts.filter(p => p.status === 'overdue');
        } else {
            filteredReceipts = currentReceipts.filter(p => p.status !== 'paid');
        }
        
        if (filteredReceipts.length === 0) {
            paymentsList.innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <i class="fas fa-receipt text-3xl mb-2"></i>
                    <p>No payments found</p>
                </div>
            `;
            return;
        }
        
        paymentsList.innerHTML = '';
        
        filteredReceipts.forEach(payment => {
            const statusClass = `payment-${payment.status}`;
            const statusConfig = {
                unpaid: { bg: 'bg-amber-100', text: 'text-amber-800', label: 'PENDING' },
                pending: { bg: 'bg-amber-100', text: 'text-amber-800', label: 'PENDING' },
                overdue: { bg: 'bg-rose-100', text: 'text-rose-800', label: 'OVERDUE' },
                paid: { bg: 'bg-emerald-100', text: 'text-emerald-800', label: 'PAID' }
            };
            const status = statusConfig[payment.status] || statusConfig.unpaid;
            
            const html = `
                <div class="payment-card ${statusClass} bg-white border border-gray-200 rounded-xl p-5">
                    <div class="flex justify-between items-start mb-4">
                        <div>
                            <p class="font-bold text-gray-800 text-lg">Receipt #${payment.receipt_number}</p>
                            <p class="text-gray-600">${payment.description}</p>
                        </div>
                        <span class="${status.bg} ${status.text} text-xs font-bold px-3 py-1 rounded-full">${status.label}</span>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div class="flex items-center text-gray-600">
                            <i class="far fa-calendar mr-3"></i>
                            <span>Due: ${formatDate(payment.due_date)}</span>
                        </div>
                        <div class="flex items-center text-gray-600">
                            <i class="fas fa-file-invoice-dollar mr-3"></i>
                            <span>Generated: ${formatDate(payment.generated_date)}</span>
                        </div>
                    </div>
                    <div class="flex justify-between items-center">
                        <p class="text-2xl font-bold text-gray-800">$${parseFloat(payment.amount).toFixed(2)}</p>
                        ${payment.status !== 'paid' ? `
                            <button class="pay-now-btn px-6 py-2 bg-emerald-600 text-white font-semibold rounded-xl hover:bg-emerald-700 transition" data-id="${payment.id}">
                                Pay Now
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
            paymentsList.innerHTML += html;
        });
        
        attachPaymentEvents();
    };
    
    const renderPaymentHistory = () => {
        const paidReceipts = currentReceipts.filter(p => p.status === 'paid');
        
        if (paidReceipts.length === 0) {
            paymentHistory.innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <p>No payment history</p>
                </div>
            `;
            return;
        }
        
        paymentHistory.innerHTML = '';
        
        paidReceipts.slice(0, 5).forEach(payment => {
            const html = `
                <div class="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                    <div>
                        <p class="font-bold text-gray-800">Receipt #${payment.receipt_number}</p>
                        <p class="text-sm text-gray-600">${payment.description} • ${formatDate(payment.payment_date || payment.generated_date)}</p>
                    </div>
                    <div class="text-right">
                        <p class="text-lg font-bold text-gray-800">$${parseFloat(payment.amount).toFixed(2)}</p>
                        <span class="bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full">PAID</span>
                    </div>
                </div>
            `;
            paymentHistory.innerHTML += html;
        });
    };
    
    const formatDate = (dateStr) => {
        if (!dateStr) return 'Not set';
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };
    
    const openPaymentModal = (receiptId) => {
        selectedPayment = currentReceipts.find(p => p.id === receiptId);
        if (!selectedPayment) return;
        
        document.getElementById('paymentReceiptNo').textContent = selectedPayment.receipt_number;
        document.getElementById('paymentDescription').textContent = selectedPayment.description;
        document.getElementById('paymentDueDate').textContent = formatDate(selectedPayment.due_date);
        document.getElementById('paymentAmount').textContent = `$${parseFloat(selectedPayment.amount).toFixed(2)}`;
        document.getElementById('paymentId').value = selectedPayment.id;
        
        selectedPaymentMethod = 'cash';
        updatePaymentMethodSelection();
        showCardDetails();
        
        paymentModal.classList.remove('hidden');
    };
    
    const openPayAllModal = () => {
        const pendingReceipts = currentReceipts.filter(p => p.status === 'unpaid' || p.status === 'pending' || p.status === 'overdue');
        const totalAmount = pendingReceipts.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
        
        document.getElementById('paymentReceiptNo').textContent = 'MULTIPLE';
        document.getElementById('paymentDescription').textContent = `${pendingReceipts.length} Pending Receipts`;
        document.getElementById('paymentDueDate').textContent = 'Now';
        document.getElementById('paymentAmount').textContent = `$${totalAmount.toFixed(2)}`;
        document.getElementById('paymentId').value = 'all';
        
        selectedPaymentMethod = 'cash';
        updatePaymentMethodSelection();
        showCardDetails();
        
        paymentModal.classList.remove('hidden');
    };
    
    const updatePaymentMethodSelection = () => {
        document.querySelectorAll('.payment-method').forEach(method => {
            method.classList.remove('selected');
            if (method.dataset.method === selectedPaymentMethod) {
                method.classList.add('selected');
            }
        });
    };
    
    const showCardDetails = () => {
        const cardDetails = document.getElementById('cardDetails');
        const otherMethods = document.querySelectorAll('.payment-method[data-method="bank"], .payment-method[data-method="mobile"], .payment-method[data-method="cash"]');
        
        if (selectedPaymentMethod === 'card') {
            cardDetails.classList.remove('hidden');
            otherMethods.forEach(method => {
                method.style.opacity = '1';
                method.style.pointerEvents = 'auto';
            });
        } else if (selectedPaymentMethod === 'cash') {
            cardDetails.classList.add('hidden');
            otherMethods.forEach(method => {
                if (method.dataset.method !== 'cash') {
                    method.style.opacity = '0.5';
                    method.style.pointerEvents = 'none';
                }
            });
        } else {
            cardDetails.classList.add('hidden');
            otherMethods.forEach(method => {
                method.style.opacity = '1';
                method.style.pointerEvents = 'auto';
            });
        }
    };
    
    const showSuccessModal = (transactionData) => {
        document.getElementById('successMessage').textContent = 'Your payment has been processed successfully.';
        document.getElementById('transactionId').textContent = transactionData.transaction_id || 'N/A';
        document.getElementById('successAmount').textContent = `$${parseFloat(transactionData.amount).toFixed(2)}`;
        document.getElementById('successDate').textContent = formatDate(new Date().toISOString());
        
        successModal.classList.remove('hidden');
    };
    
    const attachPaymentEvents = () => {
        document.querySelectorAll('.pay-now-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const receiptId = parseInt(this.dataset.id);
                openPaymentModal(receiptId);
            });
        });
    };
    
    logoutBtn.addEventListener('click', async () => {
        try {
            await makeRequest('/api/logout', 'POST');
        } catch (error) {
            console.error('Logout failed:', error);
        } finally {
            localStorage.removeItem('pms_user');
            window.location.href = 'index.html';
        }
    });
    
    payAllBtn.addEventListener('click', openPayAllModal);
    
    filterPayments.addEventListener('change', () => renderPaymentsList());
    refreshPayments.addEventListener('click', () => loadPayments());
    
    downloadInvoiceBtn.addEventListener('click', () => {
        alert('Invoice download functionality requires backend implementation');
    });
    
    setupAutoPayBtn.addEventListener('click', () => {
        alert('Auto-pay setup functionality requires backend implementation');
    });
    
    closePaymentModal.addEventListener('click', () => {
        paymentModal.classList.add('hidden');
    });
    
    cancelPaymentBtn.addEventListener('click', () => {
        paymentModal.classList.add('hidden');
    });
    
    document.querySelectorAll('.payment-method').forEach(method => {
        method.addEventListener('click', function() {
            selectedPaymentMethod = this.dataset.method;
            updatePaymentMethodSelection();
            showCardDetails();
        });
    });
    
    submitPaymentBtn.addEventListener('click', async () => {
        const paymentIdValue = document.getElementById('paymentId').value;
        
        if (selectedPaymentMethod === 'card') {
            const cardNumber = document.getElementById('cardNumber').value;
            const cardExpiry = document.getElementById('cardExpiry').value;
            const cardCvv = document.getElementById('cardCvv').value;
            const cardName = document.getElementById('cardName').value;
            
            if (!cardNumber || !cardExpiry || !cardCvv || !cardName) {
                alert('Please fill all card details');
                return;
            }
        }
        
        submitPaymentBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Processing...';
        submitPaymentBtn.disabled = true;
        
        try {
            let paymentData;
            
            if (paymentIdValue === 'all') {
                const pendingReceipts = currentReceipts.filter(p => p.status === 'unpaid' || p.status === 'pending' || p.status === 'overdue');
                let totalAmount = 0;
                let transactionId = `TX-ALL-${Date.now()}`;
                
                for (const receipt of pendingReceipts) {
                    const response = await makeRequest('/api/patient/payments', 'POST', {
                        receipt_id: parseInt(receipt.id),
                        amount: parseFloat(receipt.amount),
                        method: selectedPaymentMethod,
                        transaction_id: transactionId
                    });
                    
                    if (response && response.success) {
                        totalAmount += parseFloat(receipt.amount);
                    }
                }
                
                paymentData = {
                    receipt_id: 'all',
                    amount: totalAmount,
                    transaction_id: transactionId,
                    payment_method: selectedPaymentMethod,
                    payment_date: new Date().toISOString().split('T')[0]
                };
            } else {
                const receiptId = parseInt(paymentIdValue);
                const receipt = currentReceipts.find(r => r.id === receiptId);
                
                if (!receipt) {
                    throw new Error('Receipt not found');
                }
                
                const response = await makeRequest('/api/patient/payments', 'POST', {
                    receipt_id: receiptId,
                    amount: parseFloat(receipt.amount),
                    method: selectedPaymentMethod,
                    transaction_id: `TX-${Date.now()}`
                });
                
                if (response && response.success) {
                    paymentData = {
                        receipt_id: receiptId,
                        amount: parseFloat(receipt.amount),
                        transaction_id: response.transaction_id || `TX-${Date.now()}`,
                        payment_method: selectedPaymentMethod,
                        payment_date: new Date().toISOString().split('T')[0]
                    };
                } else {
                    throw new Error('Payment failed');
                }
            }
            
            paymentModal.classList.add('hidden');
            await loadPayments();
            showSuccessModal(paymentData);
            
        } catch (error) {
            console.error('Payment failed:', error);
            alert('Payment failed. Please try again.');
        } finally {
            submitPaymentBtn.innerHTML = 'Proceed to Pay';
            submitPaymentBtn.disabled = false;
        }
    });
    
    closeSuccessModal.addEventListener('click', () => {
        successModal.classList.add('hidden');
    });
    
    downloadReceiptBtn.addEventListener('click', () => {
        alert('Receipt download functionality requires backend implementation');
        successModal.classList.add('hidden');
    });
    
    loadPayments();
    
    document.getElementById('cardExpiry').value = '12/25';
    document.getElementById('cardName').value = patientName.textContent || '';
});