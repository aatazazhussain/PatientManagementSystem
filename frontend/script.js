document.addEventListener('DOMContentLoaded', function() {
    const splashScreen = document.getElementById('splashScreen');
    const loginPage = document.getElementById('loginPage');
    const progressBar = document.getElementById('progressBar');
    const errorMessage = document.getElementById('errorMessage');
    const loginForm = document.getElementById('loginForm');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const togglePassword = document.getElementById('togglePassword');
    const adminBtn = document.getElementById('adminBtn');
    const patientBtn = document.getElementById('patientBtn');
    const roleInput = document.getElementById('role');
    
    let selectedRole = '';
    let progress = 0;
    
    const simulateProgress = () => {
        const interval = setInterval(() => {
            progress += Math.random() * 15;
            if (progress > 100) {
                progress = 100;
                clearInterval(interval);
                setTimeout(() => {
                    splashScreen.style.opacity = '0';
                    setTimeout(() => {
                        splashScreen.style.display = 'none';
                        loginPage.classList.remove('hidden');
                    }, 500);
                }, 300);
            }
            progressBar.style.width = progress + '%';
        }, 100);
    };
    
    simulateProgress();
    
    togglePassword.addEventListener('click', function() {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        this.innerHTML = type === 'password' ? '<i class="fas fa-eye"></i>' : '<i class="fas fa-eye-slash"></i>';
    });
    
    const selectRole = (role, btn) => {
        selectedRole = role;
        roleInput.value = role;
        
        document.querySelectorAll('.role-btn').forEach(b => {
            b.classList.remove('border-indigo-500', 'bg-indigo-50', 'text-indigo-700');
            b.classList.add('border-gray-300', 'text-gray-600');
        });
        
        btn.classList.remove('border-gray-300', 'text-gray-600');
        btn.classList.add('border-indigo-500', 'bg-indigo-50', 'text-indigo-700');
        
        if (role === 'admin') {
            emailInput.value = 'admin@pms.com';
            passwordInput.value = 'admin123';
        } else {
            emailInput.value = '';
            passwordInput.value = '';
        }
    };
    
    adminBtn.addEventListener('click', () => selectRole('admin', adminBtn));
    patientBtn.addEventListener('click', () => selectRole('patient', patientBtn));
    
    selectRole('admin', adminBtn);
        
    const makeApiCall = async (endpoint, method = 'POST', data = null) => {
        try {
            const baseURL = 'http://localhost:8080';
            const url = `${baseURL}${endpoint}`;
            
            console.log('Sending request to:', url);
            console.log('Method:', method);
            console.log('Data:', data);
            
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
                let errorMessage = `HTTP error! status: ${response.status}`;
                try {
                    const errorData = await response.json();
                    errorMessage = errorData.error || errorData.message || errorMessage;
                } catch (e) {
                }
                throw new Error(errorMessage);
            }
            
            return await response.json();
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    };
    
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        console.log('Form submitted');
        
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const role = selectedRole;
        
        if (!email || !password || !role) {
            showError('Please fill all fields and select a role');
            return;
        }
        
        const submitBtn = this.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Authenticating...';
        submitBtn.disabled = true;
        
        try {
            const response = await makeApiCall('/api/login', 'POST', { 
                email: email,
                password: password
            });
            
            console.log('Login response:', response);
            
            if (response.success === true) {
                if (response.role !== role) {
                    showError(`You selected ${role} role but your account is ${response.role}. Please select correct role.`);
                    passwordInput.value = '';
                    passwordInput.focus();
                    return;
                }
                
                localStorage.setItem('pms_user', JSON.stringify({
                    success: true,
                    role: response.role,
                    user_id: response.user_id,
                    email: email,
                    name: response.name || email
                }));
                
                if (response.role === 'admin') {
                    window.location.href = 'admin-dashboard.html';
                } else if (response.role === 'patient') {
                    window.location.href = 'patient-dashboard.html';
                } else {
                    showError('Unknown user role: ' + response.role);
                }
            } else {
                showError(response.error || response.message || 'Invalid credentials');
                passwordInput.value = '';
                passwordInput.focus();
            }
        } catch (error) {
            console.error('Login error:', error);
            showError('Login failed. Check server is running on port 8080.');
        } finally {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
    
    function showError(message) {
        errorMessage.textContent = message;
        errorMessage.classList.remove('hidden');
        
        errorMessage.classList.add('animate__animated', 'animate__headShake');
        setTimeout(() => {
            errorMessage.classList.remove('animate__animated', 'animate__headShake');
        }, 1000);
        
        setTimeout(() => {
            errorMessage.classList.add('hidden');
        }, 5000);
    }
    
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && !loginForm.contains(document.activeElement)) {
            e.preventDefault();
            loginForm.dispatchEvent(new Event('submit'));
        }
    });
});