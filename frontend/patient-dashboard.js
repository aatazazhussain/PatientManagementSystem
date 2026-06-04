document.addEventListener('DOMContentLoaded', function() {
    const patientName = document.getElementById('patientName');
    const logoutBtn = document.getElementById('logoutBtn');
    const emergencyBtn = document.getElementById('emergencyBtn');
    const notificationsBtn = document.getElementById('notificationsBtn');
    const closeNotifications = document.getElementById('closeNotifications');
    const notificationsPanel = document.getElementById('notificationsPanel');
    const notificationCount = document.getElementById('notificationCount');
    const bookAppointmentBtn = document.getElementById('bookAppointmentBtn');
    const healthTipsBtn = document.getElementById('healthTipsBtn');
    
    const upcomingAppointments = document.getElementById('upcomingAppointments');
    const medicalRecords = document.getElementById('medicalRecords');
    const pendingPayments = document.getElementById('pendingPayments');
    const activePrescriptions = document.getElementById('activePrescriptions');
    const totalDue = document.getElementById('totalDue');
    
    const appointmentsList = document.getElementById('appointmentsList');
    const pendingPaymentsList = document.getElementById('pendingPaymentsList');
    const availableDoctors = document.getElementById('availableDoctors');
    const medicalActivity = document.getElementById('medicalActivity');
    
    const emergencyModal = document.getElementById('emergencyModal');
    const closeEmergencyModal = document.getElementById('closeEmergencyModal');
    const confirmEmergencyBtn = document.getElementById('confirmEmergencyBtn');
    
    const API_BASE_URL = 'http://localhost:8080';
    
    const userData = JSON.parse(localStorage.getItem('pms_user') || '{}');
    
    if (!userData.success || userData.role !== 'patient') {
        window.location.href = 'index.html';
        return;
    }
    
    if (userData.name) {
        patientName.textContent = userData.name;
    }
    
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
            
            if (method === 'DELETE' && response.status === 204) {
                return { success: true };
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
    
    const loadDashboardData = async () => {
        try {
            const profileResponse = await makeRequest('/api/patient/profile', 'GET');
            const appointmentsResponse = await makeRequest('/api/patient/appointments', 'GET');
            const doctorsResponse = await makeRequest('/api/patient/doctors', 'GET');
            const receiptsResponse = await makeRequest('/api/patient/receipts', 'GET');
            const medicalHistoryResponse = await makeRequest('/api/patient/medical-history', 'GET');
            
            if (profileResponse && profileResponse.id) {
                patientName.textContent = profileResponse.name;
            }
            
            const upcomingCount = appointmentsResponse ? appointmentsResponse.filter(apt => 
                apt.status === 'pending' || apt.status === 'confirmed').length : 0;
            upcomingAppointments.textContent = upcomingCount;
            
            const medicalHistoryCount = medicalHistoryResponse ? medicalHistoryResponse.length : 0;
            medicalRecords.textContent = medicalHistoryCount;
            
            const unpaidReceipts = receiptsResponse ? receiptsResponse.filter(r => r.status === 'unpaid') : [];
            const totalPending = unpaidReceipts.reduce((sum, receipt) => sum + parseFloat(receipt.amount || 0), 0);
            pendingPayments.textContent = `$${totalPending.toFixed(2)}`;
            
            const medicalPrescriptions = medicalHistoryResponse ? medicalHistoryResponse.filter(m => 
                m.prescription && m.prescription.trim() !== '').length : 0;
            activePrescriptions.textContent = medicalPrescriptions;
            totalDue.textContent = `$${totalPending.toFixed(2)}`;
            
            appointmentsList.innerHTML = '';
            if (appointmentsResponse && appointmentsResponse.length > 0) {
                appointmentsResponse.slice(0, 5).forEach(apt => {
                    const statusClass = apt.status === 'confirmed' ? 'appointment-confirmed' : 
                                      apt.status === 'urgent' ? 'appointment-urgent' : 'appointment-pending';
                    const statusColor = apt.status === 'confirmed' ? 'bg-emerald-100 text-emerald-800' : 
                                      apt.status === 'urgent' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800';
                    const statusText = apt.status === 'confirmed' ? 'Confirmed' : 
                                     apt.status === 'urgent' ? 'Urgent' : 'Pending';
                    
                    const html = `
                        <div class="${statusClass} p-4 rounded-xl">
                            <div class="flex justify-between items-start mb-2">
                                <div>
                                    <p class="font-bold text-gray-800">${apt.doctor_name || 'Doctor'}</p>
                                    <p class="text-sm text-gray-600">${apt.specialization || 'Consultation'}</p>
                                </div>
                                <span class="${statusColor} text-xs font-bold px-3 py-1 rounded-full">${statusText}</span>
                            </div>
                            <div class="flex items-center text-gray-600">
                                <i class="far fa-calendar mr-2"></i>
                                <span>${apt.slot_date || 'TBA'}, ${apt.start_time || 'TBA'}</span>
                            </div>
                        </div>
                    `;
                    appointmentsList.innerHTML += html;
                });
            } else {
                appointmentsList.innerHTML = '<div class="p-4 text-center text-gray-500">No upcoming appointments</div>';
            }
            
            pendingPaymentsList.innerHTML = '';
            if (unpaidReceipts.length > 0) {
                unpaidReceipts.slice(0, 3).forEach(payment => {
                    const html = `
                        <div class="flex items-center justify-between p-4 bg-amber-50 border-l-4 border-amber-500 rounded-r-xl">
                            <div>
                                <p class="font-bold">Receipt #${payment.receipt_number}</p>
                                <p class="text-sm text-gray-600">${payment.description}</p>
                                <p class="text-xs text-gray-500">Due: ${payment.due_date}</p>
                            </div>
                            <div class="text-right">
                                <p class="text-2xl font-bold text-gray-800">$${parseFloat(payment.amount).toFixed(2)}</p>
                                <a href="payment.html" class="text-emerald-600 font-semibold hover:text-emerald-800 transition text-sm">Pay Now</a>
                            </div>
                        </div>
                    `;
                    pendingPaymentsList.innerHTML += html;
                });
            } else {
                pendingPaymentsList.innerHTML = '<div class="p-4 text-center text-gray-500">No pending payments</div>';
            }
            
            availableDoctors.innerHTML = '';
            const colors = ['from-indigo-400 to-indigo-500', 'from-emerald-400 to-emerald-500', 'from-amber-400 to-amber-500', 'from-rose-400 to-rose-500'];
            if (doctorsResponse && doctorsResponse.length > 0) {
                doctorsResponse.slice(0, 4).forEach((doctor, index) => {
                    const initials = doctor.name.split(' ').map(n => n[0]).join('').toUpperCase();
                    const html = `
                        <div class="dashboard-card bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-xl p-5 text-center">
                            <div class="w-16 h-16 bg-gradient-to-r ${colors[index % colors.length]} rounded-full mx-auto mb-4 flex items-center justify-center text-white text-xl font-bold">${initials}</div>
                            <h4 class="font-bold text-gray-800">${doctor.name}</h4>
                            <p class="text-indigo-600 text-sm mb-3">Doctor</p>
                            <div class="text-sm text-gray-600"><i class="fas fa-clock mr-1"></i>Check Availability</div>
                        </div>
                    `;
                    availableDoctors.innerHTML += html;
                });
            } else {
                availableDoctors.innerHTML = '<div class="p-4 text-center text-gray-500">No doctors available</div>';
            }
            
            medicalActivity.innerHTML = '';
            const activityColors = ['from-blue-400 to-blue-500', 'from-green-400 to-green-500', 'from-purple-400 to-purple-500'];
            const activityIcons = ['fa-stethoscope', 'fa-prescription-bottle-alt', 'fa-vial'];
            if (medicalHistoryResponse && medicalHistoryResponse.length > 0) {
                medicalHistoryResponse.slice(0, 3).forEach((record, index) => {
                    const html = `
                        <div class="flex items-start p-3 hover:bg-gray-50 rounded-xl transition">
                            <div class="w-10 h-10 bg-gradient-to-r ${activityColors[index % activityColors.length]} rounded-full flex items-center justify-center text-white mr-4">
                                <i class="fas ${activityIcons[index % activityIcons.length]}"></i>
                            </div>
                            <div class="flex-1">
                                <p class="font-semibold">Medical Record</p>
                                <p class="text-sm text-gray-600">${record.diagnosis || 'No diagnosis'}</p>
                                <p class="text-xs text-gray-500">${record.date_recorded || 'Date not available'}</p>
                            </div>
                        </div>
                    `;
                    medicalActivity.innerHTML += html;
                });
            } else {
                medicalActivity.innerHTML = '<div class="p-4 text-center text-gray-500">No recent medical activity</div>';
            }
            
            notificationCount.textContent = '0';
            notificationCount.style.display = 'none';
            
            const notificationsList = document.getElementById('notificationsList');
            notificationsList.innerHTML = '<div class="p-4 text-center text-gray-500">No notifications</div>';
            
        } catch (error) {
            console.error('Failed to load dashboard data');
            alert('Failed to load dashboard data. Please try again.');
        }
    };
    
    loadDashboardData();
    
    logoutBtn.addEventListener('click', async function() {
        try {
            await makeRequest('/api/logout', 'POST');
        } catch (error) {
            console.error('Logout failed:', error);
        } finally {
            localStorage.removeItem('pms_user');
            window.location.href = 'index.html';
        }
    });
    
    emergencyBtn.addEventListener('click', function() {
        emergencyModal.classList.remove('hidden');
    });
    
    closeEmergencyModal.addEventListener('click', function() {
        emergencyModal.classList.add('hidden');
    });
    
    confirmEmergencyBtn.addEventListener('click', async function() {
        confirmEmergencyBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Requesting...';
        confirmEmergencyBtn.disabled = true;
        
        try {
            const slotsResponse = await makeRequest('/api/patient/available-slots', 'GET');
            if (slotsResponse && slotsResponse.length > 0) {
                const firstSlot = slotsResponse[0];
                const emergencyData = {
                    slot_id: parseInt(firstSlot.id),
                    type: 'emergency',
                    notes: 'EMERGENCY: Immediate medical attention required'
                };
                
                const response = await makeRequest('/api/patient/appointments', 'POST', emergencyData);
                if (response && response.success) {
                    alert('Emergency assistance requested! Hospital staff will contact you within 2 minutes.');
                    emergencyModal.classList.add('hidden');
                    
                    const notificationsList = document.getElementById('notificationsList');
                    const emergencyConfig = { border: 'border-rose-500', bg: 'bg-rose-50', text: 'text-rose-800' };
                    
                    const html = `
                        <div class="p-4 ${emergencyConfig.bg} border-l-4 ${emergencyConfig.border} rounded-r-lg">
                            <div class="flex justify-between items-start">
                                <div>
                                    <p class="font-bold ${emergencyConfig.text}">Emergency Request Sent</p>
                                    <p class="text-sm text-gray-600">Hospital staff has been notified of your emergency</p>
                                    <p class="text-xs text-gray-500 mt-1">Just now</p>
                                </div>
                                <span class="bg-rose-500 text-white text-xs px-2 py-1 rounded">NEW</span>
                            </div>
                        </div>
                    `;
                    
                    if (notificationsList.innerHTML.includes('No notifications')) {
                        notificationsList.innerHTML = '';
                    }
                    notificationsList.insertAdjacentHTML('afterbegin', html);
                    
                    const currentCount = parseInt(notificationCount.textContent || '0');
                    notificationCount.textContent = currentCount + 1;
                    notificationCount.style.display = 'flex';
                    
                    await loadDashboardData();
                } else {
                    throw new Error('Failed to book emergency appointment');
                }
            } else {
                alert('No available doctors at the moment. Please call 911 directly.');
            }
        } catch (error) {
            console.error('Emergency request failed:', error);
            alert('Failed to send emergency request. Please call 911 directly.');
        } finally {
            confirmEmergencyBtn.innerHTML = '<i class="fas fa-bell mr-2"></i> Request Emergency Assistance';
            confirmEmergencyBtn.disabled = false;
        }
    });
    
    notificationsBtn.addEventListener('click', function() {
        notificationsPanel.classList.remove('translate-x-full');
        document.body.style.overflow = 'hidden';
        
        notificationCount.textContent = '0';
        notificationCount.style.display = 'none';
    });
    
    closeNotifications.addEventListener('click', function() {
        notificationsPanel.classList.add('translate-x-full');
        document.body.style.overflow = '';
    });
    
    document.addEventListener('click', function(event) {
        if (!notificationsPanel.contains(event.target) && !notificationsBtn.contains(event.target)) {
            notificationsPanel.classList.add('translate-x-full');
            document.body.style.overflow = '';
        }
    });
    
    bookAppointmentBtn.addEventListener('click', function() {
        window.location.href = 'appointment.html';
    });
    
    healthTipsBtn.addEventListener('click', function() {
        const tips = [
            "Drink at least 8 glasses of water daily.",
            "Get 7-8 hours of sleep each night.",
            "Practice stress-reduction techniques like meditation.",
            "Wash hands regularly to prevent infections.",
            "Limit processed foods and sugar intake.",
            "Take regular breaks from screens to protect your eyes.",
            "Wear sunscreen even on cloudy days.",
            "Stay socially connected for mental health.",
            "Get regular health screenings as recommended.",
            "Practice good posture to prevent back pain."
        ];
        
        const randomTips = tips.sort(() => 0.5 - Math.random()).slice(0, 3);
        let message = "More Health Tips:\n\n";
        randomTips.forEach((tip, index) => {
            message += `${index + 1}. ${tip}\n`;
        });
        
        alert(message);
    });
});