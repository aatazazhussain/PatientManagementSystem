#ifndef USER_H
#define USER_H

#include <string>
#include <vector>
#include <map>

class User {
protected:
    int id;
    std::string email;
    std::string password;
    std::string role;
    std::string name;
    std::string phone;
    std::string address;
    std::string createdAt;

public:
    User();
    User(int id, const std::string& email, const std::string& password, 
         const std::string& role, const std::string& name);
    
    virtual ~User() = default;
    
    int getId() const;
    std::string getEmail() const;
    std::string getPassword() const;
    std::string getRole() const;
    std::string getName() const;
    std::string getPhone() const;
    std::string getAddress() const;
    std::string getCreatedAt() const;
    
    void setId(int id);
    void setEmail(const std::string& email);
    void setPassword(const std::string& password);
    void setRole(const std::string& role);
    void setName(const std::string& name);
    void setPhone(const std::string& phone);
    void setAddress(const std::string& address);
    void setCreatedAt(const std::string& createdAt);
    
    virtual std::map<std::string, std::string> toJson() const;
    virtual bool fromJson(const std::map<std::string, std::string>& data);
    
    static User fromMap(const std::map<std::string, std::string>& data);
};

class Admin : public User {
public:
    Admin();
    Admin(int id, const std::string& email, const std::string& password, 
          const std::string& name);
    
    std::map<std::string, std::string> toJson() const override;
    
    static std::vector<std::map<std::string, std::string>> getSystemStats();
    static std::vector<std::map<std::string, std::string>> getRecentActivity();
};

class Patient : public User {
private:
    std::string dateOfBirth;
    std::string gender;
    std::string bloodGroup;
    std::string emergencyContact;
    std::string emergencyPhone;
    
public:
    Patient();
    Patient(int id, const std::string& email, const std::string& password, 
            const std::string& name, const std::string& dateOfBirth, 
            const std::string& gender);
    
    std::string getDateOfBirth() const;
    std::string getGender() const;
    std::string getBloodGroup() const;
    std::string getEmergencyContact() const;
    std::string getEmergencyPhone() const;
    
    void setDateOfBirth(const std::string& dateOfBirth);
    void setGender(const std::string& gender);
    void setBloodGroup(const std::string& bloodGroup);
    void setEmergencyContact(const std::string& emergencyContact);
    void setEmergencyPhone(const std::string& emergencyPhone);
    
    std::map<std::string, std::string> toJson() const override;
    bool fromJson(const std::map<std::string, std::string>& data) override;
    
    std::vector<std::map<std::string, std::string>> getMedicalHistory() const;
    std::vector<std::map<std::string, std::string>> getAppointments() const;
    std::vector<std::map<std::string, std::string>> getReceipts() const;
    
    static Patient fromMap(const std::map<std::string, std::string>& data);
};

class Doctor : public User {
private:
    std::string specialization;
    std::string qualification;
    int experienceYears;
    double consultationFee;
    std::string availableDays;
    std::string bio;
    
public:
    Doctor();
    Doctor(int id, const std::string& email, const std::string& password, 
           const std::string& name, const std::string& specialization);
    
    std::string getSpecialization() const;
    std::string getQualification() const;
    int getExperienceYears() const;
    double getConsultationFee() const;
    std::string getAvailableDays() const;
    std::string getBio() const;
    
    void setSpecialization(const std::string& specialization);
    void setQualification(const std::string& qualification);
    void setExperienceYears(int experienceYears);
    void setConsultationFee(double consultationFee);
    void setAvailableDays(const std::string& availableDays);
    void setBio(const std::string& bio);
    
    std::map<std::string, std::string> toJson() const override;
    bool fromJson(const std::map<std::string, std::string>& data) override;
    
    std::vector<std::map<std::string, std::string>> getAppointmentSlots() const;
    std::vector<std::map<std::string, std::string>> getUpcomingAppointments() const;
    std::vector<std::map<std::string, std::string>> getTodaySchedule() const;
    
    static Doctor fromMap(const std::map<std::string, std::string>& data);
};

#endif 