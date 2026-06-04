document.addEventListener('DOMContentLoaded', function() {
    const adminName = document.getElementById('adminName');
    const logoutBtn = document.getElementById('logoutBtn');
    const notificationsBtn = document.getElementById('notificationsBtn');
    const closeNotifications = document.getElementById('closeNotifications');
    const notificationsPanel = document.getElementById('notificationsPanel');
    const notificationCount = document.getElementById('notificationCount');
    const totalPatients = document.getElementById('totalPatients');
    const totalDoctors = document.getElementById('totalDoctors');
    const todaysAppointments = document.getElementById('todaysAppointments');
    const pendingPayments = document.getElementById('pendingPayments');
    const recentPatients = document.getElementById('recentPatients');
    const todaysSchedule = document.getElementById('todaysSchedule');
    const notificationsList = document.getElementById('notificationsList');

    const userData = JSON.parse(localStorage.getItem('pms_user') || '{}');
    
    if (!userData.success || userData.role !== 'admin') {
        window.location.href = 'index.html';
        return;
    }

    if (userData.name) {
        adminName.textContent = userData.name;
    }

    const makeApiCall = async (endpoint, method = 'GET', data = null) => {
        try {
            const baseURL = 'http://localhost:8080';
            const url = `${baseURL}${endpoint}`;
            
            const options = {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                }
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
            console.error('API Error:', error);
            throw error;
        }
    };

    const loadDashboardData = async () => {
        try {
            const patientsResponse = await makeApiCall('/api/admin/patients');
            const doctorsResponse = await makeApiCall('/api/admin/doctors');
            const slotsResponse = await makeApiCall('/api/admin/slots');
            
            const patients = Array.isArray(patientsResponse) ? patientsResponse : [];
            const doctors = Array.isArray(doctorsResponse) ? doctorsResponse : [];
            const slots = Array.isArray(slotsResponse) ? slotsResponse : [];
            
            const today = new Date().toISOString().split('T')[0];
            const todaySlots = slots.filter(slot => slot.slot_date === today);
            
            const allReceipts = [];
            for (const patient of patients) {
                try {
                    const receipts = await makeApiCall(`/api/admin/receipts/${patient.id}`);
                    if (Array.isArray(receipts)) {
                        receipts.forEach(receipt => {
                            receipt.patient_name = patient.name;
                            allReceipts.push(receipt);
                        });
                    }
                } catch (error) {
                    console.log(`No receipts for patient ${patient.id}`);
                }
            }
            
            const pendingReceipts = allReceipts.filter(receipt => receipt.status === 'unpaid');
            const totalPending = pendingReceipts.reduce((sum, receipt) => sum + parseFloat(receipt.amount || 0), 0);
            
            totalPatients.textContent = patients.length;
            totalDoctors.textContent = doctors.length;
            todaysAppointments.textContent = todaySlots.length;
            pendingPayments.textContent = `$${totalPending.toFixed(2)}`;
            
            recentPatients.innerHTML = '';
            const recentPatientsList = patients.slice(-5).reverse();
            recentPatientsList.forEach((patient, index) => {
                const bgColors = [
                    'from-indigo-400 to-indigo-500',
                    'from-amber-400 to-amber-500',
                    'from-rose-400 to-rose-500',
                    'from-emerald-400 to-emerald-500'
                ];
                const bgClass = bgColors[index % bgColors.length];
                const initials = patient.name.split(' ').map(n => n[0]).join('');
                
                const statusColor = 'bg-emerald-100 text-emerald-800';
                
                const html = `
                    <div class="flex items-center p-3 hover:bg-gray-50 rounded-xl transition">
                        <div class="w-10 h-10 bg-gradient-to-r ${bgClass} rounded-full flex items-center justify-center text-white font-bold mr-4">${initials}</div>
                        <div class="flex-1">
                            <p class="font-semibold">${patient.name}</p>
                            <p class="text-sm text-gray-600">${patient.email} • Registered ${new Date(patient.created_at).toLocaleDateString()}</p>
                        </div>
                        <span class="${statusColor} text-xs font-semibold px-3 py-1 rounded-full capitalize">active</span>
                    </div>
                `;
                recentPatients.innerHTML += html;
            });
            
            todaysSchedule.innerHTML = '';
            todaySlots.forEach((slot, index) => {
                const statusConfig = {
                    booked: { bg: 'bg-indigo-100', text: 'text-indigo-800', label: 'Booked' },
                    available: { bg: 'bg-emerald-100', text: 'text-emerald-800', label: 'Available' }
                };
                const status = statusConfig[slot.status] || { bg: 'bg-amber-100', text: 'text-amber-800', label: 'Pending' };
                
                const html = `
                    <div class="flex items-center justify-between p-3 border-l-4 ${slot.status === 'booked' ? 'border-rose-500 bg-rose-50' : 'border-emerald-500 bg-emerald-50'} rounded-r-xl hover:bg-gray-50 transition">
                        <div>
                            <p class="font-semibold">${slot.doctor_name || 'Unknown Doctor'}</p>
                            <p class="text-sm text-gray-600">${slot.start_time} - ${slot.end_time} • ${slot.slot_date}</p>
                        </div>
                        <span class="${status.bg} ${status.text} text-xs font-bold px-3 py-1 rounded-full">${status.label}</span>
                    </div>
                `;
                todaysSchedule.innerHTML += html;
            });
            
            const newNotificationsCount = 0;
            notificationCount.textContent = newNotificationsCount;
            notificationCount.style.display = newNotificationsCount > 0 ? 'flex' : 'none';
            
            notificationsList.innerHTML = '';
            
            const systemNotifications = [];
            
            if (todaySlots.length > 0) {
                systemNotifications.push({
                    type: 'schedule',
                    title: 'Today\'s Appointments',
                    message: `You have ${todaySlots.length} appointments scheduled for today`,
                    time: 'Today',
                    new: false
                });
            }
            
            if (pendingReceipts.length > 0) {
                systemNotifications.push({
                    type: 'payment',
                    title: 'Pending Payments',
                    message: `Total pending: $${totalPending.toFixed(2)} from ${pendingReceipts.length} receipts`,
                    time: 'Today',
                    new: false
                });
            }
            
            if (recentPatientsList.length > 0) {
                systemNotifications.push({
                    type: 'registration',
                    title: 'Recent Patients',
                    message: `${recentPatientsList.length} new patients added recently`,
                    time: 'Today',
                    new: false
                });
            }
            
            systemNotifications.forEach(notif => {
                const typeConfig = {
                    schedule: { border: 'border-amber-500', bg: 'bg-amber-50', text: 'text-amber-800' },
                    registration: { border: 'border-indigo-500', bg: 'bg-indigo-50', text: 'text-indigo-800' },
                    payment: { border: 'border-emerald-500', bg: 'bg-emerald-50', text: 'text-emerald-800' }
                };
                const config = typeConfig[notif.type] || { border: 'border-gray-500', bg: 'bg-gray-50', text: 'text-gray-800' };
                
                const html = `
                    <div class="p-4 ${config.bg} border-l-4 ${config.border} rounded-r-lg">
                        <div class="flex justify-between items-start">
                            <div>
                                <p class="font-bold ${config.text}">${notif.title}</p>
                                <p class="text-sm text-gray-600">${notif.message}</p>
                                <p class="text-xs text-gray-500 mt-1">${notif.time}</p>
                            </div>
                        </div>
                    </div>
                `;
                notificationsList.innerHTML += html;
            });
            
        } catch (error) {
            console.error('Failed to load dashboard data:', error);
        }
    };

    loadDashboardData();

    logoutBtn.addEventListener('click', async function() {
        try {
            await makeApiCall('/api/logout', 'POST');
        } catch (error) {
            console.log('Logout API call failed, clearing local storage anyway');
        }
        localStorage.removeItem('pms_user');
        window.location.href = 'index.html';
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

    setInterval(async () => {
        try {
            const slotsResponse = await makeApiCall('/api/admin/slots');
            const slots = Array.isArray(slotsResponse) ? slotsResponse : [];
            const today = new Date().toISOString().split('T')[0];
            const todaySlots = slots.filter(slot => slot.slot_date === today);
            
            const currentCount = parseInt(todaysAppointments.textContent);
            if (todaySlots.length !== currentCount) {
                todaysAppointments.textContent = todaySlots.length;
                
                const notificationCountElem = parseInt(notificationCount.textContent || '0');
                notificationCount.textContent = notificationCountElem + 1;
                notificationCount.style.display = 'flex';
                
                const newNotif = {
                    type: 'schedule',
                    title: 'Schedule Updated',
                    message: `Appointments updated to ${todaySlots.length}`,
                    time: 'Just now',
                    new: true
                };
                
                const config = { border: 'border-amber-500', bg: 'bg-amber-50', text: 'text-amber-800' };
                
                const html = `
                    <div class="p-4 ${config.bg} border-l-4 ${config.border} rounded-r-lg">
                        <div class="flex justify-between items-start">
                            <div>
                                <p class="font-bold ${config.text}">${newNotif.title}</p>
                                <p class="text-sm text-gray-600">${newNotif.message}</p>
                                <p class="text-xs text-gray-500 mt-1">${newNotif.time}</p>
                            </div>
                            <span class="bg-amber-500 text-white text-xs px-2 py-1 rounded">NEW</span>
                        </div>
                    </div>
                `;
                
                notificationsList.insertAdjacentHTML('afterbegin', html);
            }
        } catch (error) {
            console.log('Failed to refresh dashboard data');
        }
    }, 30000);
});