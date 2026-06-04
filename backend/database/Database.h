#ifndef DATABASE_H
#define DATABASE_H

#include <sqlite3.h>
#include <string>
#include <vector>
#include <map>

class Database {
private:
    sqlite3* db;
    bool executeQuery(const std::string& query);
    std::string dbPath;
public:
    Database(const std::string& path);
    ~Database();
    bool connect();
    bool disconnect();
    bool initializeSchema();
     bool executeQueryWithParams(const std::string& query, 
                               const std::vector<std::string>& params);
                               bool updateAppointmentSlot(int id, int doctorId, const std::string& slotDate,
                          const std::string& startTime, const std::string& endTime,
                          const std::string& status);
                           bool runQuery(const std::string& query) {
        return executeQuery(query);  // calls private function
    }
    sqlite3* getDB() { return db; }
  std::map<std::string, std::string> getPatientWithHistory(int id);
    // User operations
   bool createUser(const std::string& email,
                const std::string& password,
                const std::string& firstName,
                const std::string& lastName,
                const std::string& phone,
                const std::string& cnic,
                const std::string& role,
                const std::string& address,
                const std::string& city,
                const std::string& gender,
                const std::string& dob);

    
    std::map<std::string, std::string> authenticateUser(const std::string& email, 
                                                       const std::string& password);
    
    std::vector<std::map<std::string, std::string>> getUsersByRole(const std::string& role);
    bool updateUser(int id, const std::map<std::string, std::string>& updates);
    bool deleteUser(int id);
    
    // Patient specific
    bool addMedicalHistory(int patientId,
                       const std::string& diagnosis,
                       const std::string& treatment,
                       const std::string& doctorName,
                       const std::string& date);
int getDoctorsCountBySpecialization(const std::string& specialization);

    std::vector<std::map<std::string, std::string>> getMedicalHistory(int patientId);
    bool createDoctor(const std::string& name,
                  const std::string& email,
                  const std::string& phone,
                  const std::string& specialization,
                  const std::string& qualification,
                  int experience,
                  double fee,
                  const std::string& schedule);
std::vector<std::map<std::string, std::string>> getAllDoctors();
bool updateDoctor(int id,
                  const std::map<std::string, std::string>& updates);
bool deleteDoctor(int id);

    // Doctor specific
    bool addDoctorDetails(int userId, const std::string& specialization,
                         const std::string& qualification, int experienceYears,
                         double consultationFee);
    bool updateAppointmentSlot(int id, int doctorId, const std::string& slotDate,
                          const std::string& startTime, const std::string& endTime,
                          const std::string& status, int maxPatients = 1); // ✅ DEFAULT HERE
    
    bool bookAppointment(int patientId, int slotId, const std::string& type = "normal",
                        const std::string& notes = "");
    
    bool updateAppointmentStatus(int appointmentId, const std::string& status);
    bool cancelAppointment(int appointmentId);
    
    std::vector<std::map<std::string, std::string>> getAvailableSlots(int doctorId = 0);
    std::vector<std::map<std::string, std::string>> getPatientAppointments(int patientId);
    std::vector<std::map<std::string, std::string>> getDoctorAppointments(int doctorId);
    
    // Billing operations
    bool createReceipt(int patientId, double amount, const std::string& description,
                      const std::string& dueDate, int appointmentId = 0);
    
    bool recordPayment(int receiptId, double amount, const std::string& method,
                      const std::string& transactionId = "");
    
    std::vector<std::map<std::string, std::string>> getPatientReceipts(int patientId);
    std::vector<std::map<std::string, std::string>> getPendingReceipts();
    
    // Utility
    std::map<std::string, std::string> getUserById(int id);
    std::map<std::string, std::string> getDoctorById(int id);
    std::map<std::string, std::string> getPatientById(int id);
    public:
    bool createAppointmentSlot(
        int doctorId,
        const std::string &slotDate,
        const std::string &startTime,
        const std::string &endTime,
        const std::string &status,
        int maxPatients
    );

    int getLastInsertId();
    bool beginTransaction();
    bool commitTransaction();
    bool rollbackTransaction();
};

#endif