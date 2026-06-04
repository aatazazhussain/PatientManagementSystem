#include "MedicalManagement.h"
#include <ctime>
#include <sstream>
#include <iomanip>
#include <algorithm>
#include <iostream>
Appointment::Appointment() : id(0), patientId(0), slotId(0), 
    appointmentType("normal"), status("pending"), notes(""), createdAt(""),
    patientName(""), doctorName(""), slotDate(""), startTime(""), 
    endTime(""), location("") {}

Appointment::Appointment(int id, int patientId, int slotId, 
                         const std::string& appointmentType, 
                         const std::string& status)
    : id(id), patientId(patientId), slotId(slotId), 
      appointmentType(appointmentType), status(status), notes(""), 
      createdAt(""), patientName(""), doctorName(""), slotDate(""), 
      startTime(""), endTime(""), location("") {}

int Appointment::getId() const { return id; }
int Appointment::getPatientId() const { return patientId; }
int Appointment::getSlotId() const { return slotId; }
std::string Appointment::getAppointmentType() const { return appointmentType; }
std::string Appointment::getStatus() const { return status; }
std::string Appointment::getNotes() const { return notes; }
std::string Appointment::getCreatedAt() const { return createdAt; }
std::string Appointment::getPatientName() const { return patientName; }
std::string Appointment::getDoctorName() const { return doctorName; }
std::string Appointment::getSlotDate() const { return slotDate; }
std::string Appointment::getStartTime() const { return startTime; }
std::string Appointment::getEndTime() const { return endTime; }
std::string Appointment::getLocation() const { return location; }

void Appointment::setId(int id) { this->id = id; }
void Appointment::setPatientId(int patientId) { this->patientId = patientId; }
void Appointment::setSlotId(int slotId) { this->slotId = slotId; }
void Appointment::setAppointmentType(const std::string& appointmentType) { this->appointmentType = appointmentType; }
void Appointment::setStatus(const std::string& status) { this->status = status; }
void Appointment::setNotes(const std::string& notes) { this->notes = notes; }
void Appointment::setCreatedAt(const std::string& createdAt) { this->createdAt = createdAt; }
void Appointment::setPatientName(const std::string& patientName) { this->patientName = patientName; }
void Appointment::setDoctorName(const std::string& doctorName) { this->doctorName = doctorName; }
void Appointment::setSlotDate(const std::string& slotDate) { this->slotDate = slotDate; }
void Appointment::setStartTime(const std::string& startTime) { this->startTime = startTime; }
void Appointment::setEndTime(const std::string& endTime) { this->endTime = endTime; }
void Appointment::setLocation(const std::string& location) { this->location = location; }

std::map<std::string, std::string> Appointment::toJson() const {
    std::map<std::string, std::string> json;
    json["id"] = std::to_string(id);
    json["patient_id"] = std::to_string(patientId);
    json["slot_id"] = std::to_string(slotId);
    json["appointment_type"] = appointmentType;
    json["status"] = status;
    json["notes"] = notes;
    json["created_at"] = createdAt;
    json["patient_name"] = patientName;
    json["doctor_name"] = doctorName;
    json["slot_date"] = slotDate;
    json["start_time"] = startTime;
    json["end_time"] = endTime;
    json["location"] = location;
    json["formatted_date_time"] = getFormattedDateTime();
    return json;
}

bool Appointment::fromJson(const std::map<std::string, std::string>& data) {
    try {
        if (data.find("id") != data.end()) id = std::stoi(data.at("id"));
        if (data.find("patient_id") != data.end()) patientId = std::stoi(data.at("patient_id"));
        if (data.find("slot_id") != data.end()) slotId = std::stoi(data.at("slot_id"));
        if (data.find("appointment_type") != data.end()) appointmentType = data.at("appointment_type");
        if (data.find("status") != data.end()) status = data.at("status");
        if (data.find("notes") != data.end()) notes = data.at("notes");
        if (data.find("created_at") != data.end()) createdAt = data.at("created_at");
        if (data.find("patient_name") != data.end()) patientName = data.at("patient_name");
        if (data.find("doctor_name") != data.end()) doctorName = data.at("doctor_name");
        if (data.find("slot_date") != data.end()) slotDate = data.at("slot_date");
        if (data.find("start_time") != data.end()) startTime = data.at("start_time");
        if (data.find("end_time") != data.end()) endTime = data.at("end_time");
        if (data.find("location") != data.end()) location = data.at("location");
        return true;
    } catch (...) {
        return false;
    }
}

bool Appointment::isEmergency() const {
    return appointmentType == "emergency";
}

bool Appointment::isUpcoming() const {
    return status == "pending" || status == "confirmed";
}

bool Appointment::canBeCancelled() const {
    return status == "pending" || status == "confirmed";
}

std::string Appointment::getFormattedDateTime() const {
    if (slotDate.empty() || startTime.empty()) return "";
    
    std::tm tm = {};
    std::istringstream ss(slotDate + " " + startTime);
    ss >> std::get_time(&tm, "%Y-%m-%d %H:%M");
    
    if (ss.fail()) {
        return slotDate + " " + startTime;
    }
    
    std::ostringstream oss;
    oss << std::put_time(&tm, "%b %d, %Y at %I:%M %p");
    return oss.str();
}

Appointment Appointment::fromMap(const std::map<std::string, std::string>& data) {
    Appointment appointment;
    appointment.fromJson(data);
    return appointment;
}

std::vector<Appointment> Appointment::filterByStatus(const std::vector<Appointment>& appointments, 
                                                    const std::string& status) {
    std::vector<Appointment> filtered;
    for (const auto& apt : appointments) {
        if (apt.getStatus() == status) {
            filtered.push_back(apt);
        }
    }
    return filtered;
}

std::vector<Appointment> Appointment::filterByDate(const std::vector<Appointment>& appointments, 
                                                  const std::string& date) {
    std::vector<Appointment> filtered;
    for (const auto& apt : appointments) {
        if (apt.getSlotDate() == date) {
            filtered.push_back(apt);
        }
    }
    return filtered;
}

EmergencyAppointment::EmergencyAppointment() : Appointment() {
    setAppointmentType("emergency");
    setStatus("pending");
    emergencyDescription = "";
    priorityLevel = "medium";
    assignedDoctor = "";
    emergencyContact = "";
    symptoms = "";
    triageNotes = "";
}

EmergencyAppointment::EmergencyAppointment(int id, int patientId, int slotId, 
                                           const std::string& emergencyDescription)
    : Appointment(id, patientId, slotId, "emergency", "pending"),
      emergencyDescription(emergencyDescription), priorityLevel("high"),
      assignedDoctor(""), emergencyContact(""), symptoms(""), triageNotes("") {}

std::string EmergencyAppointment::getEmergencyDescription() const { return emergencyDescription; }
std::string EmergencyAppointment::getPriorityLevel() const { return priorityLevel; }
std::string EmergencyAppointment::getAssignedDoctor() const { return assignedDoctor; }
std::string EmergencyAppointment::getEmergencyContact() const { return emergencyContact; }
std::string EmergencyAppointment::getSymptoms() const { return symptoms; }
std::string EmergencyAppointment::getTriageNotes() const { return triageNotes; }

void EmergencyAppointment::setEmergencyDescription(const std::string& emergencyDescription) { 
    this->emergencyDescription = emergencyDescription; 
}
void EmergencyAppointment::setPriorityLevel(const std::string& priorityLevel) { 
    this->priorityLevel = priorityLevel; 
}
void EmergencyAppointment::setAssignedDoctor(const std::string& assignedDoctor) { 
    this->assignedDoctor = assignedDoctor; 
}
void EmergencyAppointment::setEmergencyContact(const std::string& emergencyContact) { 
    this->emergencyContact = emergencyContact; 
}
void EmergencyAppointment::setSymptoms(const std::string& symptoms) { 
    this->symptoms = symptoms; 
}
void EmergencyAppointment::setTriageNotes(const std::string& triageNotes) { 
    this->triageNotes = triageNotes; 
}

std::map<std::string, std::string> EmergencyAppointment::toJson() const {
    auto json = Appointment::toJson();
    json["emergency_description"] = emergencyDescription;
    json["priority_level"] = priorityLevel;
    json["assigned_doctor"] = assignedDoctor;
    json["emergency_contact"] = emergencyContact;
    json["symptoms"] = symptoms;
    json["triage_notes"] = triageNotes;
    json["needs_immediate_attention"] = needsImmediateAttention() ? "true" : "false";
    json["emergency_status"] = getEmergencyStatus();
    return json;
}

bool EmergencyAppointment::fromJson(const std::map<std::string, std::string>& data) {
    if (!Appointment::fromJson(data)) return false;
    
    try {
        if (data.find("emergency_description") != data.end()) emergencyDescription = data.at("emergency_description");
        if (data.find("priority_level") != data.end()) priorityLevel = data.at("priority_level");
        if (data.find("assigned_doctor") != data.end()) assignedDoctor = data.at("assigned_doctor");
        if (data.find("emergency_contact") != data.end()) emergencyContact = data.at("emergency_contact");
        if (data.find("symptoms") != data.end()) symptoms = data.at("symptoms");
        if (data.find("triage_notes") != data.end()) triageNotes = data.at("triage_notes");
        return true;
    } catch (...) {
        return false;
    }
}

bool EmergencyAppointment::needsImmediateAttention() const {
    return priorityLevel == "high" || 
           emergencyDescription.find("critical") != std::string::npos ||
           emergencyDescription.find("severe") != std::string::npos ||
           symptoms.find("bleeding") != std::string::npos ||
           symptoms.find("unconscious") != std::string::npos;
}

std::string EmergencyAppointment::getEmergencyStatus() const {
    if (getStatus() == "completed") return "Resolved";
    if (assignedDoctor.empty()) return "Waiting for doctor";
    if (priorityLevel == "high") return "Critical - Immediate attention needed";
    if (priorityLevel == "medium") return "Urgent - Doctor assigned";
    return "Moderate - In queue";
}

void EmergencyAppointment::escalatePriority() {
    if (priorityLevel == "low") priorityLevel = "medium";
    else if (priorityLevel == "medium") priorityLevel = "high";
}

EmergencyAppointment EmergencyAppointment::fromMap(const std::map<std::string, std::string>& data) {
    EmergencyAppointment emergency;
    emergency.fromJson(data);
    return emergency;
}

std::vector<EmergencyAppointment> EmergencyAppointment::getActiveEmergencies() {
    std::vector<EmergencyAppointment> emergencies;
    
    EmergencyAppointment em1;
    em1.setId(1);
    em1.setPatientId(1);
    em1.setPatientName("John Doe");
    em1.setEmergencyDescription("Severe chest pain and dizziness");
    em1.setPriorityLevel("high");
    em1.setSymptoms("Chest pain, dizziness, shortness of breath");
    em1.setSlotDate("2024-01-16");
    em1.setStartTime("14:00");
    emergencies.push_back(em1);
    
    EmergencyAppointment em2;
    em2.setId(2);
    em2.setPatientId(3);
    em2.setPatientName("Mike Ross");
    em2.setEmergencyDescription("Broken arm from fall");
    em2.setPriorityLevel("medium");
    em2.setSymptoms("Arm swelling, severe pain, limited movement");
    em2.setSlotDate("2024-01-16");
    em2.setStartTime("15:30");
    emergencies.push_back(em2);
    
    return emergencies;
}

void EmergencyAppointment::sendEmergencyNotification(const std::string& patientName, 
                                                    const std::string& description) {
    // This would integrate with Twilio API
    // For now, just simulate notification
    std::cout << "[EMERGENCY NOTIFICATION] Patient: " << patientName 
              << " | Issue: " << description << std::endl;
}

AppointmentSlot::AppointmentSlot() : id(0), doctorId(0), slotDate(""), 
    startTime(""), endTime(""), status("available"), maxPatients(1),
    doctorName(""), specialization("") {}

AppointmentSlot::AppointmentSlot(int id, int doctorId, const std::string& slotDate, 
                                 const std::string& startTime, const std::string& endTime, 
                                 const std::string& status)
    : id(id), doctorId(doctorId), slotDate(slotDate), startTime(startTime), 
      endTime(endTime), status(status), maxPatients(1), doctorName(""), 
      specialization("") {}

int AppointmentSlot::getId() const { return id; }
int AppointmentSlot::getDoctorId() const { return doctorId; }
std::string AppointmentSlot::getSlotDate() const { return slotDate; }
std::string AppointmentSlot::getStartTime() const { return startTime; }
std::string AppointmentSlot::getEndTime() const { return endTime; }
std::string AppointmentSlot::getStatus() const { return status; }
int AppointmentSlot::getMaxPatients() const { return maxPatients; }
std::string AppointmentSlot::getDoctorName() const { return doctorName; }
std::string AppointmentSlot::getSpecialization() const { return specialization; }

void AppointmentSlot::setId(int id) { this->id = id; }
void AppointmentSlot::setDoctorId(int doctorId) { this->doctorId = doctorId; }
void AppointmentSlot::setSlotDate(const std::string& slotDate) { this->slotDate = slotDate; }
void AppointmentSlot::setStartTime(const std::string& startTime) { this->startTime = startTime; }
void AppointmentSlot::setEndTime(const std::string& endTime) { this->endTime = endTime; }
void AppointmentSlot::setStatus(const std::string& status) { this->status = status; }
void AppointmentSlot::setMaxPatients(int maxPatients) { this->maxPatients = maxPatients; }
void AppointmentSlot::setDoctorName(const std::string& doctorName) { this->doctorName = doctorName; }
void AppointmentSlot::setSpecialization(const std::string& specialization) { this->specialization = specialization; }

std::map<std::string, std::string> AppointmentSlot::toJson() const {
    std::map<std::string, std::string> json;
    json["id"] = std::to_string(id);
    json["doctor_id"] = std::to_string(doctorId);
    json["slot_date"] = slotDate;
    json["start_time"] = startTime;
    json["end_time"] = endTime;
    json["status"] = status;
    json["max_patients"] = std::to_string(maxPatients);
    json["doctor_name"] = doctorName;
    json["specialization"] = specialization;
    json["is_available"] = isAvailable() ? "true" : "false";
    json["duration"] = getDuration();
    json["formatted_time"] = getFormattedTime();
    return json;
}

bool AppointmentSlot::fromJson(const std::map<std::string, std::string>& data) {
    try {
        if (data.find("id") != data.end()) id = std::stoi(data.at("id"));
        if (data.find("doctor_id") != data.end()) doctorId = std::stoi(data.at("doctor_id"));
        if (data.find("slot_date") != data.end()) slotDate = data.at("slot_date");
        if (data.find("start_time") != data.end()) startTime = data.at("start_time");
        if (data.find("end_time") != data.end()) endTime = data.at("end_time");
        if (data.find("status") != data.end()) status = data.at("status");
        if (data.find("max_patients") != data.end()) maxPatients = std::stoi(data.at("max_patients"));
        if (data.find("doctor_name") != data.end()) doctorName = data.at("doctor_name");
        if (data.find("specialization") != data.end()) specialization = data.at("specialization");
        return true;
    } catch (...) {
        return false;
    }
}

bool AppointmentSlot::isAvailable() const {
    return status == "available";
}

bool AppointmentSlot::isBooked() const {
    return status == "booked";
}

bool AppointmentSlot::isExpired() const {
    std::string currentDate = "2024-01-15"; // In real app, use current date
    std::string currentTime = "09:00"; // In real app, use current time
    
    if (slotDate < currentDate) return true;
    if (slotDate == currentDate && endTime < currentTime) return true;
    return false;
}

std::string AppointmentSlot::getDuration() const {
    // Simple duration calculation (assuming HH:MM format)
    if (startTime.empty() || endTime.empty()) return "30 min";
    
    int startHour = std::stoi(startTime.substr(0, 2));
    int startMin = std::stoi(startTime.substr(3, 2));
    int endHour = std::stoi(endTime.substr(0, 2));
    int endMin = std::stoi(endTime.substr(3, 2));
    
    int totalMinutes = (endHour * 60 + endMin) - (startHour * 60 + startMin);
    
    if (totalMinutes < 60) {
        return std::to_string(totalMinutes) + " min";
    } else {
        int hours = totalMinutes / 60;
        int minutes = totalMinutes % 60;
        if (minutes == 0) {
            return std::to_string(hours) + " hour" + (hours > 1 ? "s" : "");
        } else {
            return std::to_string(hours) + "h " + std::to_string(minutes) + "m";
        }
    }
}

std::string AppointmentSlot::getFormattedTime() const {
    if (startTime.empty() || endTime.empty()) return "";
    
    std::tm tmStart = {}, tmEnd = {};
    std::istringstream ssStart("2000-01-01 " + startTime);
    std::istringstream ssEnd("2000-01-01 " + endTime);
    
    ssStart >> std::get_time(&tmStart, "%Y-%m-%d %H:%M");
    ssEnd >> std::get_time(&tmEnd, "%Y-%m-%d %H:%M");
    
    std::ostringstream oss;
    oss << std::put_time(&tmStart, "%I:%M %p") << " - " 
        << std::put_time(&tmEnd, "%I:%M %p");
    
    return oss.str();
}

AppointmentSlot AppointmentSlot::fromMap(const std::map<std::string, std::string>& data) {
    AppointmentSlot slot;
    slot.fromJson(data);
    return slot;
}

std::vector<AppointmentSlot> AppointmentSlot::getAvailableSlots(int doctorId) {
    std::vector<AppointmentSlot> slots;
    
    AppointmentSlot slot1;
    slot1.setId(1);
    slot1.setDoctorId(1);
    slot1.setDoctorName("Dr. David Smith");
    slot1.setSpecialization("Cardiology");
    slot1.setSlotDate("2024-01-15");
    slot1.setStartTime("09:00");
    slot1.setEndTime("09:30");
    slot1.setStatus("available");
    slots.push_back(slot1);
    
    AppointmentSlot slot2;
    slot2.setId(3);
    slot2.setDoctorId(2);
    slot2.setDoctorName("Dr. Sarah Johnson");
    slot2.setSpecialization("Neurology");
    slot2.setSlotDate("2024-01-15");
    slot2.setStartTime("11:00");
    slot2.setEndTime("11:45");
    slot2.setStatus("available");
    slots.push_back(slot2);
    
    AppointmentSlot slot3;
    slot3.setId(6);
    slot3.setDoctorId(2);
    slot3.setDoctorName("Dr. Sarah Johnson");
    slot3.setSpecialization("Neurology");
    slot3.setSlotDate("2024-01-18");
    slot3.setStartTime("09:00");
    slot3.setEndTime("09:30");
    slot3.setStatus("available");
    slots.push_back(slot3);
    
    if (doctorId > 0) {
        std::vector<AppointmentSlot> filtered;
        for (const auto& slot : slots) {
            if (slot.getDoctorId() == doctorId) {
                filtered.push_back(slot);
            }
        }
        return filtered;
    }
    
    return slots;
}

std::vector<AppointmentSlot> AppointmentSlot::getSlotsByDate(const std::string& date, 
                                                            int doctorId) {
    auto allSlots = getAvailableSlots(doctorId);
    std::vector<AppointmentSlot> filtered;
    
    for (const auto& slot : allSlots) {
        if (slot.getSlotDate() == date) {
            filtered.push_back(slot);
        }
    }
    
    return filtered;
}

bool AppointmentSlot::createBulkSlots(int doctorId, const std::string& startDate, 
                                     const std::string& endDate, 
                                     const std::vector<std::string>& timeSlots, 
                                     const std::vector<std::string>& daysOfWeek) {
    // This would create multiple slots in the database
    // For now, just simulate success
    std::cout << "Creating bulk slots for doctor " << doctorId 
              << " from " << startDate << " to " << endDate 
              << " with " << timeSlots.size() << " time slots" << std::endl;
    return true;
}

MedicalHistory::MedicalHistory() : id(0), patientId(0), diagnosis(""), 
    treatment(""), prescription(""), dateRecorded(""), doctorName(""), 
    recordType("consultation") {}

MedicalHistory::MedicalHistory(int id, int patientId, const std::string& diagnosis, 
                               const std::string& dateRecorded)
    : id(id), patientId(patientId), diagnosis(diagnosis), treatment(""), 
      prescription(""), dateRecorded(dateRecorded), doctorName(""), 
      recordType("consultation") {}

int MedicalHistory::getId() const { return id; }
int MedicalHistory::getPatientId() const { return patientId; }
std::string MedicalHistory::getDiagnosis() const { return diagnosis; }
std::string MedicalHistory::getTreatment() const { return treatment; }
std::string MedicalHistory::getPrescription() const { return prescription; }
std::string MedicalHistory::getDateRecorded() const { return dateRecorded; }
std::string MedicalHistory::getDoctorName() const { return doctorName; }
std::string MedicalHistory::getRecordType() const { return recordType; }

void MedicalHistory::setId(int id) { this->id = id; }
void MedicalHistory::setPatientId(int patientId) { this->patientId = patientId; }
void MedicalHistory::setDiagnosis(const std::string& diagnosis) { this->diagnosis = diagnosis; }
void MedicalHistory::setTreatment(const std::string& treatment) { this->treatment = treatment; }
void MedicalHistory::setPrescription(const std::string& prescription) { this->prescription = prescription; }
void MedicalHistory::setDateRecorded(const std::string& dateRecorded) { this->dateRecorded = dateRecorded; }
void MedicalHistory::setDoctorName(const std::string& doctorName) { this->doctorName = doctorName; }
void MedicalHistory::setRecordType(const std::string& recordType) { this->recordType = recordType; }

std::map<std::string, std::string> MedicalHistory::toJson() const {
    std::map<std::string, std::string> json;
    json["id"] = std::to_string(id);
    json["patient_id"] = std::to_string(patientId);
    json["diagnosis"] = diagnosis;
    json["treatment"] = treatment;
    json["prescription"] = prescription;
    json["date_recorded"] = dateRecorded;
    json["doctor_name"] = doctorName;
    json["record_type"] = recordType;
    json["has_prescription"] = hasPrescription() ? "true" : "false";
    json["is_recent"] = isRecent() ? "true" : "false";
    json["formatted_date"] = getFormattedDate();
    return json;
}

bool MedicalHistory::fromJson(const std::map<std::string, std::string>& data) {
    try {
        if (data.find("id") != data.end()) id = std::stoi(data.at("id"));
        if (data.find("patient_id") != data.end()) patientId = std::stoi(data.at("patient_id"));
        if (data.find("diagnosis") != data.end()) diagnosis = data.at("diagnosis");
        if (data.find("treatment") != data.end()) treatment = data.at("treatment");
        if (data.find("prescription") != data.end()) prescription = data.at("prescription");
        if (data.find("date_recorded") != data.end()) dateRecorded = data.at("date_recorded");
        if (data.find("doctor_name") != data.end()) doctorName = data.at("doctor_name");
        if (data.find("record_type") != data.end()) recordType = data.at("record_type");
        return true;
    } catch (...) {
        return false;
    }
}

bool MedicalHistory::hasPrescription() const {
    return !prescription.empty();
}

bool MedicalHistory::isRecent() const {
    if (dateRecorded.empty()) return false;
    
    // In real app, compare with current date
    std::string currentDate = "2024-01-15";
    return dateRecorded >= "2024-01-01"; // Within last 15 days
}

std::string MedicalHistory::getFormattedDate() const {
    if (dateRecorded.empty()) return "";
    
    std::tm tm = {};
    std::istringstream ss(dateRecorded);
    ss >> std::get_time(&tm, "%Y-%m-%d");
    
    if (ss.fail()) {
        return dateRecorded;
    }
    
    std::ostringstream oss;
    oss << std::put_time(&tm, "%b %d, %Y");
    return oss.str();
}

MedicalHistory MedicalHistory::fromMap(const std::map<std::string, std::string>& data) {
    MedicalHistory history;
    history.fromJson(data);
    return history;
}

std::vector<MedicalHistory> MedicalHistory::getPatientHistory(int patientId) {
    std::vector<MedicalHistory> history;
    
    MedicalHistory h1;
    h1.setId(1);
    h1.setPatientId(patientId);
    h1.setDiagnosis("Cardiology Consultation - Routine checkup");
    h1.setTreatment("Blood pressure monitoring, ECG");
    h1.setPrescription("Atorvastatin 20mg daily");
    h1.setDateRecorded("2024-01-10");
    h1.setDoctorName("Dr. David Smith");
    h1.setRecordType("consultation");
    history.push_back(h1);
    
    MedicalHistory h2;
    h2.setId(2);
    h2.setPatientId(patientId);
    h2.setDiagnosis("Blood Test Results - Complete blood count");
    h2.setTreatment("Laboratory analysis");
    h2.setPrescription("");
    h2.setDateRecorded("2024-01-10");
    h2.setDoctorName("Dr. David Smith");
    h2.setRecordType("test_result");
    history.push_back(h2);
    
    return history;
}

std::vector<MedicalHistory> MedicalHistory::filterByType(const std::vector<MedicalHistory>& history, 
                                                        const std::string& type) {
    std::vector<MedicalHistory> filtered;
    for (const auto& record : history) {
        if (record.getRecordType() == type) {
            filtered.push_back(record);
        }
    }
    return filtered;
}