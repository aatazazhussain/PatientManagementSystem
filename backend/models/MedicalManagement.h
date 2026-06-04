#ifndef MEDICALMANAGEMENT_H
#define MEDICALMANAGEMENT_H

#include <string>
#include <vector>
#include <map>

class Appointment {
private:
    int id;
    int patientId;
    int slotId;
    std::string appointmentType;
    std::string status;
    std::string notes;
    std::string createdAt;
    
    std::string patientName;
    std::string doctorName;
    std::string slotDate;
    std::string startTime;
    std::string endTime;
    std::string location;

public:
    Appointment();
    Appointment(int id, int patientId, int slotId, const std::string& appointmentType, 
                const std::string& status);
    
    int getId() const;
    int getPatientId() const;
    int getSlotId() const;
    std::string getAppointmentType() const;
    std::string getStatus() const;
    std::string getNotes() const;
    std::string getCreatedAt() const;
    std::string getPatientName() const;
    std::string getDoctorName() const;
    std::string getSlotDate() const;
    std::string getStartTime() const;
    std::string getEndTime() const;
    std::string getLocation() const;
    
    void setId(int id);
    void setPatientId(int patientId);
    void setSlotId(int slotId);
    void setAppointmentType(const std::string& appointmentType);
    void setStatus(const std::string& status);
    void setNotes(const std::string& notes);
    void setCreatedAt(const std::string& createdAt);
    void setPatientName(const std::string& patientName);
    void setDoctorName(const std::string& doctorName);
    void setSlotDate(const std::string& slotDate);
    void setStartTime(const std::string& startTime);
    void setEndTime(const std::string& endTime);
    void setLocation(const std::string& location);
    
   virtual std::map<std::string, std::string> toJson() const;
    virtual bool fromJson(const std::map<std::string, std::string>& data);

    bool isEmergency() const;
    bool isUpcoming() const;
    bool canBeCancelled() const;
    std::string getFormattedDateTime() const;
    
    static Appointment fromMap(const std::map<std::string, std::string>& data);
    static std::vector<Appointment> filterByStatus(const std::vector<Appointment>& appointments, 
                                                   const std::string& status);
    static std::vector<Appointment> filterByDate(const std::vector<Appointment>& appointments, 
                                                 const std::string& date);
};

class EmergencyAppointment : public Appointment {
private:
    std::string emergencyDescription;
    std::string priorityLevel;
    std::string assignedDoctor;
    std::string emergencyContact;
    std::string symptoms;
    std::string triageNotes;

public:
    EmergencyAppointment();
    EmergencyAppointment(int id, int patientId, int slotId, 
                         const std::string& emergencyDescription);
    
    std::string getEmergencyDescription() const;
    std::string getPriorityLevel() const;
    std::string getAssignedDoctor() const;
    std::string getEmergencyContact() const;
    std::string getSymptoms() const;
    std::string getTriageNotes() const;
    
    void setEmergencyDescription(const std::string& emergencyDescription);
    void setPriorityLevel(const std::string& priorityLevel);
    void setAssignedDoctor(const std::string& assignedDoctor);
    void setEmergencyContact(const std::string& emergencyContact);
    void setSymptoms(const std::string& symptoms);
    void setTriageNotes(const std::string& triageNotes);
    
    std::map<std::string, std::string> toJson() const override;
    bool fromJson(const std::map<std::string, std::string>& data) override;
    
    bool needsImmediateAttention() const;
    std::string getEmergencyStatus() const;
    void escalatePriority();
    
    static EmergencyAppointment fromMap(const std::map<std::string, std::string>& data);
    static std::vector<EmergencyAppointment> getActiveEmergencies();
    static void sendEmergencyNotification(const std::string& patientName, 
                                         const std::string& description);
};

class AppointmentSlot {
private:
    int id;
    int doctorId;
    std::string slotDate;
    std::string startTime;
    std::string endTime;
    std::string status;
    int maxPatients;
    
    std::string doctorName;
    std::string specialization;

public:
    AppointmentSlot();
    AppointmentSlot(int id, int doctorId, const std::string& slotDate, 
                    const std::string& startTime, const std::string& endTime, 
                    const std::string& status = "available");
    
    int getId() const;
    int getDoctorId() const;
    std::string getSlotDate() const;
    std::string getStartTime() const;
    std::string getEndTime() const;
    std::string getStatus() const;
    int getMaxPatients() const;
    std::string getDoctorName() const;
    std::string getSpecialization() const;
    
    void setId(int id);
    void setDoctorId(int doctorId);
    void setSlotDate(const std::string& slotDate);
    void setStartTime(const std::string& startTime);
    void setEndTime(const std::string& endTime);
    void setStatus(const std::string& status);
    void setMaxPatients(int maxPatients);
    void setDoctorName(const std::string& doctorName);
    void setSpecialization(const std::string& specialization);
    
    std::map<std::string, std::string> toJson() const;
    bool fromJson(const std::map<std::string, std::string>& data);
    
    bool isAvailable() const;
    bool isBooked() const;
    bool isExpired() const;
    std::string getDuration() const;
    std::string getFormattedTime() const;
    
    static AppointmentSlot fromMap(const std::map<std::string, std::string>& data);
    static std::vector<AppointmentSlot> getAvailableSlots(int doctorId = 0);
    static std::vector<AppointmentSlot> getSlotsByDate(const std::string& date, 
                                                      int doctorId = 0);
    static bool createBulkSlots(int doctorId, const std::string& startDate, 
                               const std::string& endDate, 
                               const std::vector<std::string>& timeSlots, 
                               const std::vector<std::string>& daysOfWeek);
};

class MedicalHistory {
private:
    int id;
    int patientId;
    std::string diagnosis;
    std::string treatment;
    std::string prescription;
    std::string dateRecorded;
    
    std::string doctorName;
    std::string recordType;

public:
    MedicalHistory();
    MedicalHistory(int id, int patientId, const std::string& diagnosis, 
                   const std::string& dateRecorded);
    
    int getId() const;
    int getPatientId() const;
    std::string getDiagnosis() const;
    std::string getTreatment() const;
    std::string getPrescription() const;
    std::string getDateRecorded() const;
    std::string getDoctorName() const;
    std::string getRecordType() const;
    
    void setId(int id);
    void setPatientId(int patientId);
    void setDiagnosis(const std::string& diagnosis);
    void setTreatment(const std::string& treatment);
    void setPrescription(const std::string& prescription);
    void setDateRecorded(const std::string& dateRecorded);
    void setDoctorName(const std::string& doctorName);
    void setRecordType(const std::string& recordType);
    
    std::map<std::string, std::string> toJson() const;
    bool fromJson(const std::map<std::string, std::string>& data);
    
    bool hasPrescription() const;
    bool isRecent() const;
    std::string getFormattedDate() const;
    
    static MedicalHistory fromMap(const std::map<std::string, std::string>& data);
    static std::vector<MedicalHistory> getPatientHistory(int patientId);
    static std::vector<MedicalHistory> filterByType(const std::vector<MedicalHistory>& history, 
                                                   const std::string& type);
};

#endif