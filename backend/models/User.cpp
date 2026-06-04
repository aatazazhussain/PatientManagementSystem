#include "User.h"
#include <ctime>
#include <sstream>
#include <iomanip>

User::User() : id(0), email(""), password(""), role(""), name(""), phone(""), address(""), createdAt("") {}

User::User(int id, const std::string& email, const std::string& password, 
           const std::string& role, const std::string& name)
    : id(id), email(email), password(password), role(role), name(name), 
      phone(""), address(""), createdAt("") {}

int User::getId() const { return id; }
std::string User::getEmail() const { return email; }
std::string User::getPassword() const { return password; }
std::string User::getRole() const { return role; }
std::string User::getName() const { return name; }
std::string User::getPhone() const { return phone; }
std::string User::getAddress() const { return address; }
std::string User::getCreatedAt() const { return createdAt; }

void User::setId(int id) { this->id = id; }
void User::setEmail(const std::string& email) { this->email = email; }
void User::setPassword(const std::string& password) { this->password = password; }
void User::setRole(const std::string& role) { this->role = role; }
void User::setName(const std::string& name) { this->name = name; }
void User::setPhone(const std::string& phone) { this->phone = phone; }
void User::setAddress(const std::string& address) { this->address = address; }
void User::setCreatedAt(const std::string& createdAt) { this->createdAt = createdAt; }

std::map<std::string, std::string> User::toJson() const {
    std::map<std::string, std::string> json;
    json["id"] = std::to_string(id);
    json["email"] = email;
    json["role"] = role;
    json["name"] = name;
    json["phone"] = phone;
    json["address"] = address;
    json["created_at"] = createdAt;
    return json;
}

bool User::fromJson(const std::map<std::string, std::string>& data) {
    try {
        if (data.find("id") != data.end()) id = std::stoi(data.at("id"));
        if (data.find("email") != data.end()) email = data.at("email");
        if (data.find("password") != data.end()) password = data.at("password");
        if (data.find("role") != data.end()) role = data.at("role");
        if (data.find("name") != data.end()) name = data.at("name");
        if (data.find("phone") != data.end()) phone = data.at("phone");
        if (data.find("address") != data.end()) address = data.at("address");
        if (data.find("created_at") != data.end()) createdAt = data.at("created_at");
        return true;
    } catch (...) {
        return false;
    }
}

User User::fromMap(const std::map<std::string, std::string>& data) {
    User user;
    user.fromJson(data);
    return user;
}

Admin::Admin() : User() {
    role = "admin";
}

Admin::Admin(int id, const std::string& email, const std::string& password, 
             const std::string& name)
    : User(id, email, password, "admin", name) {}

std::map<std::string, std::string> Admin::toJson() const {
    auto json = User::toJson();
    json["type"] = "admin";
    return json;
}

std::vector<std::map<std::string, std::string>> Admin::getSystemStats() {
    std::vector<std::map<std::string, std::string>> stats;
    
    std::map<std::string, std::string> stat1;
    stat1["key"] = "total_patients";
    stat1["value"] = "127";
    stat1["change"] = "+12%";
    stat1["icon"] = "users";
    stats.push_back(stat1);
    
    std::map<std::string, std::string> stat2;
    stat2["key"] = "active_doctors";
    stat2["value"] = "24";
    stat2["change"] = "+2";
    stat2["icon"] = "user-md";
    stats.push_back(stat2);
    
    std::map<std::string, std::string> stat3;
    stat3["key"] = "today_appointments";
    stat3["value"] = "18";
    stat3["change"] = "+3";
    stat3["icon"] = "calendar-day";
    stats.push_back(stat3);
    
    std::map<std::string, std::string> stat4;
    stat4["key"] = "pending_payments";
    stat4["value"] = "$2,450";
    stat4["change"] = "-$150";
    stat4["icon"] = "dollar-sign";
    stats.push_back(stat4);
    
    return stats;
}

std::vector<std::map<std::string, std::string>> Admin::getRecentActivity() {
    std::vector<std::map<std::string, std::string>> activities;
    
    std::map<std::string, std::string> act1;
    act1["id"] = "1";
    act1["type"] = "new_patient";
    act1["title"] = "New Patient Registration";
    act1["description"] = "John Doe registered in the system";
    act1["time"] = "2 minutes ago";
    activities.push_back(act1);
    
    std::map<std::string, std::string> act2;
    act2["id"] = "2";
    act2["type"] = "appointment";
    act2["title"] = "Emergency Appointment Request";
    act2["description"] = "Patient requested urgent care";
    act2["time"] = "15 minutes ago";
    activities.push_back(act2);
    
    std::map<std::string, std::string> act3;
    act3["id"] = "3";
    act3["type"] = "payment";
    act3["title"] = "Payment Received";
    act3["description"] = "$150 payment from Sarah Ahmed";
    act3["time"] = "1 hour ago";
    activities.push_back(act3);
    
    return activities;
}

Patient::Patient() : User(), dateOfBirth(""), gender(""), bloodGroup(""), 
                     emergencyContact(""), emergencyPhone("") {
    role = "patient";
}

Patient::Patient(int id, const std::string& email, const std::string& password, 
                 const std::string& name, const std::string& dateOfBirth, 
                 const std::string& gender)
    : User(id, email, password, "patient", name), 
      dateOfBirth(dateOfBirth), gender(gender), bloodGroup(""), 
      emergencyContact(""), emergencyPhone("") {}

std::string Patient::getDateOfBirth() const { return dateOfBirth; }
std::string Patient::getGender() const { return gender; }
std::string Patient::getBloodGroup() const { return bloodGroup; }
std::string Patient::getEmergencyContact() const { return emergencyContact; }
std::string Patient::getEmergencyPhone() const { return emergencyPhone; }

void Patient::setDateOfBirth(const std::string& dateOfBirth) { this->dateOfBirth = dateOfBirth; }
void Patient::setGender(const std::string& gender) { this->gender = gender; }
void Patient::setBloodGroup(const std::string& bloodGroup) { this->bloodGroup = bloodGroup; }
void Patient::setEmergencyContact(const std::string& emergencyContact) { this->emergencyContact = emergencyContact; }
void Patient::setEmergencyPhone(const std::string& emergencyPhone) { this->emergencyPhone = emergencyPhone; }

std::map<std::string, std::string> Patient::toJson() const {
    auto json = User::toJson();
    json["date_of_birth"] = dateOfBirth;
    json["gender"] = gender;
    json["blood_group"] = bloodGroup;
    json["emergency_contact"] = emergencyContact;
    json["emergency_phone"] = emergencyPhone;
    json["type"] = "patient";
    return json;
}

bool Patient::fromJson(const std::map<std::string, std::string>& data) {
    if (!User::fromJson(data)) return false;
    
    try {
        if (data.find("date_of_birth") != data.end()) dateOfBirth = data.at("date_of_birth");
        if (data.find("gender") != data.end()) gender = data.at("gender");
        if (data.find("blood_group") != data.end()) bloodGroup = data.at("blood_group");
        if (data.find("emergency_contact") != data.end()) emergencyContact = data.at("emergency_contact");
        if (data.find("emergency_phone") != data.end()) emergencyPhone = data.at("emergency_phone");
        return true;
    } catch (...) {
        return false;
    }
}

std::vector<std::map<std::string, std::string>> Patient::getMedicalHistory() const {
    std::vector<std::map<std::string, std::string>> history;
    
    std::map<std::string, std::string> record1;
    record1["id"] = "1";
    record1["diagnosis"] = "Cardiology Checkup";
    record1["treatment"] = "Routine examination";
    record1["prescription"] = "Atorvastatin 20mg daily";
    record1["date"] = "2024-01-10";
    record1["doctor"] = "Dr. David Smith";
    history.push_back(record1);
    
    std::map<std::string, std::string> record2;
    record2["id"] = "2";
    record2["diagnosis"] = "Blood Test Results";
    record2["treatment"] = "Lab work";
    record2["prescription"] = "";
    record2["date"] = "2024-01-10";
    record2["doctor"] = "Dr. David Smith";
    history.push_back(record2);
    
    return history;
}

std::vector<std::map<std::string, std::string>> Patient::getAppointments() const {
    std::vector<std::map<std::string, std::string>> appointments;
    
    std::map<std::string, std::string> apt1;
    apt1["id"] = "1";
    apt1["doctor_name"] = "Dr. David Smith";
    apt1["specialty"] = "Cardiology";
    apt1["date"] = "2024-01-15";
    apt1["time"] = "10:00 AM";
    apt1["status"] = "confirmed";
    apt1["type"] = "normal";
    appointments.push_back(apt1);
    
    std::map<std::string, std::string> apt2;
    apt2["id"] = "2";
    apt2["doctor_name"] = "Dr. Sarah Johnson";
    apt2["specialty"] = "Neurology";
    apt2["date"] = "2024-01-22";
    apt2["time"] = "02:30 PM";
    apt2["status"] = "pending";
    apt2["type"] = "normal";
    appointments.push_back(apt2);
    
    return appointments;
}

std::vector<std::map<std::string, std::string>> Patient::getReceipts() const {
    std::vector<std::map<std::string, std::string>> receipts;
    
    std::map<std::string, std::string> rcpt1;
    rcpt1["id"] = "1";
    rcpt1["receipt_number"] = "RCPT-001";
    rcpt1["amount"] = "150.00";
    rcpt1["description"] = "Cardiology Consultation";
    rcpt1["date"] = "2024-01-15";
    rcpt1["status"] = "paid";
    receipts.push_back(rcpt1);
    
    std::map<std::string, std::string> rcpt2;
    rcpt2["id"] = "2";
    rcpt2["receipt_number"] = "RCPT-002";
    rcpt2["amount"] = "180.00";
    rcpt2["description"] = "Neurology Consultation";
    rcpt2["date"] = "2024-01-16";
    rcpt2["status"] = "pending";
    receipts.push_back(rcpt2);
    
    return receipts;
}

Patient Patient::fromMap(const std::map<std::string, std::string>& data) {
    Patient patient;
    patient.fromJson(data);
    return patient;
}

Doctor::Doctor() : User(), specialization(""), qualification(""), 
                   experienceYears(0), consultationFee(0.0), 
                   availableDays(""), bio("") {
    role = "doctor";
}

Doctor::Doctor(int id, const std::string& email, const std::string& password, 
               const std::string& name, const std::string& specialization)
    : User(id, email, password, "doctor", name), 
      specialization(specialization), qualification(""), 
      experienceYears(0), consultationFee(0.0), 
      availableDays(""), bio("") {}

std::string Doctor::getSpecialization() const { return specialization; }
std::string Doctor::getQualification() const { return qualification; }
int Doctor::getExperienceYears() const { return experienceYears; }
double Doctor::getConsultationFee() const { return consultationFee; }
std::string Doctor::getAvailableDays() const { return availableDays; }
std::string Doctor::getBio() const { return bio; }

void Doctor::setSpecialization(const std::string& specialization) { this->specialization = specialization; }
void Doctor::setQualification(const std::string& qualification) { this->qualification = qualification; }
void Doctor::setExperienceYears(int experienceYears) { this->experienceYears = experienceYears; }
void Doctor::setConsultationFee(double consultationFee) { this->consultationFee = consultationFee; }
void Doctor::setAvailableDays(const std::string& availableDays) { this->availableDays = availableDays; }
void Doctor::setBio(const std::string& bio) { this->bio = bio; }

std::map<std::string, std::string> Doctor::toJson() const {
    auto json = User::toJson();
    json["specialization"] = specialization;
    json["qualification"] = qualification;
    json["experience_years"] = std::to_string(experienceYears);
    json["consultation_fee"] = std::to_string(consultationFee);
    json["available_days"] = availableDays;
    json["bio"] = bio;
    json["type"] = "doctor";
    return json;
}

bool Doctor::fromJson(const std::map<std::string, std::string>& data) {
    if (!User::fromJson(data)) return false;
    
    try {
        if (data.find("specialization") != data.end()) specialization = data.at("specialization");
        if (data.find("qualification") != data.end()) qualification = data.at("qualification");
        if (data.find("experience_years") != data.end()) experienceYears = std::stoi(data.at("experience_years"));
        if (data.find("consultation_fee") != data.end()) consultationFee = std::stod(data.at("consultation_fee"));
        if (data.find("available_days") != data.end()) availableDays = data.at("available_days");
        if (data.find("bio") != data.end()) bio = data.at("bio");
        return true;
    } catch (...) {
        return false;
    }
}

std::vector<std::map<std::string, std::string>> Doctor::getAppointmentSlots() const {
    std::vector<std::map<std::string, std::string>> slots;
    
    std::map<std::string, std::string> slot1;
    slot1["id"] = "1";
    slot1["date"] = "2024-01-15";
    slot1["start_time"] = "09:00";
    slot1["end_time"] = "09:30";
    slot1["status"] = "available";
    slots.push_back(slot1);
    
    std::map<std::string, std::string> slot2;
    slot2["id"] = "2";
    slot2["date"] = "2024-01-15";
    slot2["start_time"] = "10:00";
    slot2["end_time"] = "10:30";
    slot2["status"] = "booked";
    slots.push_back(slot2);
    
    return slots;
}

std::vector<std::map<std::string, std::string>> Doctor::getUpcomingAppointments() const {
    std::vector<std::map<std::string, std::string>> appointments;
    
    std::map<std::string, std::string> apt1;
    apt1["id"] = "1";
    apt1["patient_name"] = "John Doe";
    apt1["date"] = "2024-01-15";
    apt1["time"] = "10:00 AM";
    apt1["type"] = "normal";
    apt1["status"] = "confirmed";
    appointments.push_back(apt1);
    
    return appointments;
}

std::vector<std::map<std::string, std::string>> Doctor::getTodaySchedule() const {
    std::vector<std::map<std::string, std::string>> schedule;
    
    std::map<std::string, std::string> item1;
    item1["time"] = "09:00 AM";
    item1["patient"] = "Available Slot";
    item1["type"] = "available";
    schedule.push_back(item1);
    
    std::map<std::string, std::string> item2;
    item2["time"] = "10:00 AM";
    item2["patient"] = "John Doe";
    item2["type"] = "confirmed";
    schedule.push_back(item2);
    
    return schedule;
}

Doctor Doctor::fromMap(const std::map<std::string, std::string>& data) {
    Doctor doctor;
    doctor.fromJson(data);
    return doctor;
}