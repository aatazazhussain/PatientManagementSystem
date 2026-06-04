#include "Database.h"
#include <iostream>
#include <sstream>
#include <iomanip>

Database::Database(const std::string &path) : db(nullptr), dbPath(path) {}

Database::~Database()
{
    disconnect();
}

bool Database::connect()
{
    int rc = sqlite3_open(dbPath.c_str(), &db);
    if (rc)
    {
        std::cerr << "Can't open database: " << sqlite3_errmsg(db) << std::endl;
        return false;
    }

    sqlite3_exec(db, "PRAGMA foreign_keys = ON;", nullptr, nullptr, nullptr);
    return true;
}

bool Database::disconnect()
{
    if (db)
    {
        sqlite3_close(db);
        db = nullptr;
    }
    return true;
}

bool Database::initializeSchema()
{
    if (!db)
        return false;

    const char *schemaSQL = R"(
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('admin', 'patient')),
            name TEXT NOT NULL,
            phone TEXT,
            address TEXT,
            date_of_birth DATE,
            gender TEXT CHECK(gender IN ('male', 'female', 'other')),
            blood_group TEXT,
            emergency_contact TEXT,
            status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'pending')),
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        
        CREATE TABLE IF NOT EXISTS doctors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE,
            phone TEXT,
            specialization TEXT NOT NULL,
            qualification TEXT,
            experience_years INTEGER DEFAULT 0,
            consultation_fee DECIMAL(10,2) DEFAULT 0.0,
            available_days TEXT,
            bio TEXT,
            status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'on_leave')),
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        
        CREATE TABLE IF NOT EXISTS medical_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_id INTEGER NOT NULL,
            diagnosis TEXT,
            treatment TEXT,
            prescription TEXT,
            doctor_name TEXT,
            date_recorded DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE
        );
        
        CREATE TABLE IF NOT EXISTS appointment_slots (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            doctor_id INTEGER NOT NULL,
            slot_date DATE NOT NULL,
            start_time TIME NOT NULL,
            end_time TIME NOT NULL,
            status TEXT DEFAULT 'available' CHECK(status IN ('available', 'booked', 'cancelled')),
            max_patients INTEGER DEFAULT 1,
            FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE
        );
        
        CREATE TABLE IF NOT EXISTS appointments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_id INTEGER NOT NULL,
            slot_id INTEGER NOT NULL,
            appointment_type TEXT DEFAULT 'normal' CHECK(appointment_type IN ('normal', 'emergency')),
            status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'completed', 'cancelled')),
            notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (slot_id) REFERENCES appointment_slots(id)
        );
        
        CREATE TABLE IF NOT EXISTS receipts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            receipt_number TEXT UNIQUE,
            patient_id INTEGER NOT NULL,
            appointment_id INTEGER,
            amount DECIMAL(10,2) NOT NULL,
            tax_rate DECIMAL(5,2) DEFAULT 10.0,
            subtotal DECIMAL(10,2),
            tax_amount DECIMAL(10,2),
            discount DECIMAL(10,2) DEFAULT 0.0,
            description TEXT,
            due_date DATE NOT NULL,
            generated_date DATETIME DEFAULT CURRENT_TIMESTAMP,
            status TEXT DEFAULT 'unpaid' CHECK(status IN ('unpaid', 'paid', 'overdue')),
            payment_method TEXT,
            transaction_id TEXT,
            payment_date DATETIME,
            FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL
        );
        
        CREATE TABLE IF NOT EXISTS payments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            receipt_id INTEGER NOT NULL,
            amount DECIMAL(10,2) NOT NULL,
            payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
            payment_method TEXT DEFAULT 'cash',
            transaction_id TEXT,
            FOREIGN KEY (receipt_id) REFERENCES receipts(id) ON DELETE CASCADE
        );
        
        CREATE TABLE IF NOT EXISTS receipt_services (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            receipt_id INTEGER NOT NULL,
            description TEXT NOT NULL,
            quantity INTEGER DEFAULT 1,
            unit_price DECIMAL(10,2) NOT NULL,
            amount DECIMAL(10,2) NOT NULL,
            FOREIGN KEY (receipt_id) REFERENCES receipts(id) ON DELETE CASCADE
        );
        
        INSERT OR IGNORE INTO users (email, password, role, name) 
        VALUES ('admin@pms.com', 'admin123', 'admin', 'System Administrator');
    )";

    char *errorMsg = nullptr;
    int rc = sqlite3_exec(db, schemaSQL, nullptr, nullptr, &errorMsg);

    if (rc != SQLITE_OK)
    {
        std::cerr << "SQL error: " << errorMsg << std::endl;
        sqlite3_free(errorMsg);
        return false;
    }

    return true;
}

bool Database::executeQuery(const std::string &query)
{
    if (!db)
        return false;

    char *errorMsg = nullptr;
    int rc = sqlite3_exec(db, query.c_str(), nullptr, nullptr, &errorMsg);

    if (rc != SQLITE_OK)
    {
        std::cerr << "SQL error: " << errorMsg << std::endl;
        sqlite3_free(errorMsg);
        return false;
    }

    return true;
}

bool Database::executeQueryWithParams(const std::string &query,
                                      const std::vector<std::string> &params)
{
    if (!db)
        return false;

    sqlite3_stmt *stmt;
    int rc = sqlite3_prepare_v2(db, query.c_str(), -1, &stmt, nullptr);

    if (rc != SQLITE_OK)
    {
        std::cerr << "Prepare failed: " << sqlite3_errmsg(db) << std::endl;
        return false;
    }

    for (size_t i = 0; i < params.size(); i++)
    {
        if (params[i].empty())
        {
            sqlite3_bind_null(stmt, i + 1);
        }
        else
        {
            sqlite3_bind_text(stmt, i + 1, params[i].c_str(), -1, SQLITE_TRANSIENT);
        }
    }

    rc = sqlite3_step(stmt);
    sqlite3_finalize(stmt);

    if (rc != SQLITE_DONE)
    {
        std::cerr << "Query execution failed: " << sqlite3_errmsg(db) << std::endl;
        return false;
    }

    return true;
}

bool Database::createUser(const std::string &email, const std::string &password,
                          const std::string &role, const std::string &name,
                          const std::string &phone, const std::string &address,
                          const std::string &dateOfBirth,
                          const std::string &gender,
                          const std::string &bloodGroup,
                          const std::string &emergencyContact,
                          const std::string &status)
{

    std::string query = "INSERT INTO users (email, password, role, name, phone, address, "
                        "date_of_birth, gender, blood_group, emergency_contact, status) "
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

    std::vector<std::string> params = {
        email, password, role, name, phone, address,
        dateOfBirth, gender, bloodGroup, emergencyContact, status};

    return executeQueryWithParams(query, params);
}

bool Database::createDoctor(const std::string &name, const std::string &email,
                            const std::string &phone, const std::string &specialization,
                            const std::string &qualification, int experienceYears,
                            double consultationFee, const std::string &status)
{

    std::string query = "INSERT INTO doctors (name, email, phone, specialization, "
                        "qualification, experience_years, consultation_fee, status) "
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?)";

    std::vector<std::string> params = {
        name, email, phone, specialization, qualification,
        std::to_string(experienceYears), std::to_string(consultationFee), status};

    return executeQueryWithParams(query, params);
}

std::map<std::string, std::string> Database::authenticateUser(const std::string &email,
                                                              const std::string &password)
{
    std::map<std::string, std::string> result;

    if (!db)
        return result;

    std::string query = "SELECT id, email, role, name FROM users WHERE email = ? AND password = ?";
    sqlite3_stmt *stmt;

    int rc = sqlite3_prepare_v2(db, query.c_str(), -1, &stmt, nullptr);
    if (rc != SQLITE_OK)
        return result;

    sqlite3_bind_text(stmt, 1, email.c_str(), -1, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, password.c_str(), -1, SQLITE_TRANSIENT);

    if (sqlite3_step(stmt) == SQLITE_ROW)
    {
        result["id"] = std::to_string(sqlite3_column_int(stmt, 0));
        result["email"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 1));
        result["role"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 2));
        result["name"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 3));
        result["success"] = "true";
    }

    sqlite3_finalize(stmt);
    return result;
}

std::vector<std::map<std::string, std::string>> Database::getUsersByRole(const std::string &role)
{
    std::vector<std::map<std::string, std::string>> users;

    if (!db)
        return users;

    std::string query = "SELECT id, email, name, phone, address, date_of_birth, gender, blood_group, emergency_contact, status, created_at FROM users WHERE role = ?";
    sqlite3_stmt *stmt;

    int rc = sqlite3_prepare_v2(db, query.c_str(), -1, &stmt, nullptr);
    if (rc != SQLITE_OK)
        return users;

    sqlite3_bind_text(stmt, 1, role.c_str(), -1, SQLITE_TRANSIENT);

    while (sqlite3_step(stmt) == SQLITE_ROW)
    {
        std::map<std::string, std::string> user;
        user["id"] = std::to_string(sqlite3_column_int(stmt, 0));
        user["email"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 1));
        user["name"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 2));
        user["phone"] = sqlite3_column_text(stmt, 3) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 3)) : "";
        user["address"] = sqlite3_column_text(stmt, 4) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 4)) : "";
        user["date_of_birth"] = sqlite3_column_text(stmt, 5) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 5)) : "";
        user["gender"] = sqlite3_column_text(stmt, 6) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 6)) : "";
        user["blood_group"] = sqlite3_column_text(stmt, 7) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 7)) : "";
        user["emergency_contact"] = sqlite3_column_text(stmt, 8) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 8)) : "";
        user["status"] = sqlite3_column_text(stmt, 9) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 9)) : "active";
        user["created_at"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 10));

        users.push_back(user);
    }

    sqlite3_finalize(stmt);
    return users;
}

std::vector<std::map<std::string, std::string>> Database::getAllDoctors()
{
    std::vector<std::map<std::string, std::string>> doctors;

    if (!db)
        return doctors;

    std::string query = "SELECT id, name, email, phone, specialization, qualification, "
                        "experience_years, consultation_fee, status, created_at "
                        "FROM doctors ORDER BY name";
    sqlite3_stmt *stmt;

    int rc = sqlite3_prepare_v2(db, query.c_str(), -1, &stmt, nullptr);
    if (rc != SQLITE_OK)
        return doctors;

    while (sqlite3_step(stmt) == SQLITE_ROW)
    {
        std::map<std::string, std::string> doctor;
        doctor["id"] = std::to_string(sqlite3_column_int(stmt, 0));
        doctor["name"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 1));
        doctor["email"] = sqlite3_column_text(stmt, 2) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 2)) : "";
        doctor["phone"] = sqlite3_column_text(stmt, 3) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 3)) : "";
        doctor["specialization"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 4));
        doctor["qualification"] = sqlite3_column_text(stmt, 5) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 5)) : "";
        doctor["experience_years"] = std::to_string(sqlite3_column_int(stmt, 6));
        doctor["consultation_fee"] = std::to_string(sqlite3_column_double(stmt, 7));
        doctor["status"] = sqlite3_column_text(stmt, 8) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 8)) : "active";
        doctor["created_at"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 9));

        doctors.push_back(doctor);
    }

    sqlite3_finalize(stmt);
    return doctors;
}

bool Database::updateUser(int id, const std::map<std::string, std::string> &updates)
{
    if (!db || updates.empty())
        return false;

    std::stringstream query;
    query << "UPDATE users SET ";

    std::vector<std::string> params;
    bool first = true;

    for (const auto &[key, value] : updates)
    {
        if (!first)
            query << ", ";
        query << key << " = ?";
        params.push_back(value);
        first = false;
    }

    query << " WHERE id = ?";
    params.push_back(std::to_string(id));

    return executeQueryWithParams(query.str(), params);
}

bool Database::updateDoctor(int id, const std::map<std::string, std::string> &updates)
{
    if (!db || updates.empty())
        return false;

    std::stringstream query;
    query << "UPDATE doctors SET ";

    std::vector<std::string> params;
    bool first = true;

    for (const auto &[key, value] : updates)
    {
        if (!first)
            query << ", ";
        query << key << " = ?";
        params.push_back(value);
        first = false;
    }

    query << " WHERE id = ?";
    params.push_back(std::to_string(id));

    return executeQueryWithParams(query.str(), params);
}

bool Database::deleteUser(int id)
{
    std::string query = "DELETE FROM users WHERE id = ?";
    std::vector<std::string> params = {std::to_string(id)};
    return executeQueryWithParams(query, params);
}

bool Database::deleteDoctor(int id)
{
    std::string query = "DELETE FROM doctors WHERE id = ?";
    std::vector<std::string> params = {std::to_string(id)};
    return executeQueryWithParams(query, params);
}

bool Database::addMedicalHistory(int patientId, const std::string &diagnosis,
                                 const std::string &treatment, const std::string &prescription,
                                 const std::string &doctorName)
{
    std::string query = "INSERT INTO medical_history (patient_id, diagnosis, treatment, prescription, doctor_name) "
                        "VALUES (?, ?, ?, ?, ?)";

    std::vector<std::string> params = {
        std::to_string(patientId),
        diagnosis,
        treatment,
        prescription,
        doctorName};

    return executeQueryWithParams(query, params);
}

std::vector<std::map<std::string, std::string>> Database::getMedicalHistory(int patientId)
{
    std::vector<std::map<std::string, std::string>> history;

    std::cout << "DB DEBUG: getMedicalHistory called with patientId=" << patientId << std::endl;

    if (!db)
    {
        std::cout << "DB DEBUG: Database connection is NULL!" << std::endl;
        return history;
    }

    std::string query = "SELECT id, diagnosis, treatment, prescription, doctor_name, date_recorded "
                        "FROM medical_history WHERE patient_id = ? ORDER BY date_recorded DESC";
    sqlite3_stmt *stmt;

    std::cout << "DB DEBUG: Preparing query: " << query << std::endl;

    int rc = sqlite3_prepare_v2(db, query.c_str(), -1, &stmt, nullptr);
    if (rc != SQLITE_OK)
    {
        std::cout << "DB DEBUG: sqlite3_prepare_v2 failed: " << sqlite3_errmsg(db) << std::endl;
        return history;
    }

    sqlite3_bind_int(stmt, 1, patientId);
    std::cout << "DB DEBUG: Query prepared and bound, stepping through results..." << std::endl;

    int rowCount = 0;
    while (sqlite3_step(stmt) == SQLITE_ROW)
    {
        rowCount++;
        std::map<std::string, std::string> record;
        record["id"] = std::to_string(sqlite3_column_int(stmt, 0));

        // Check for NULL values
        const char *diagnosis = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 1));
        record["diagnosis"] = diagnosis ? diagnosis : "";

        const char *treatment = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 2));
        record["treatment"] = treatment ? treatment : "";

        const char *prescription = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 3));
        record["prescription"] = prescription ? prescription : "";

        const char *doctorName = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 4));
        record["doctor_name"] = doctorName ? doctorName : "";

        const char *dateRecorded = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 5));
        record["date_recorded"] = dateRecorded ? dateRecorded : "";

        history.push_back(record);
    }

    std::cout << "DB DEBUG: Found " << rowCount << " records" << std::endl;
    sqlite3_finalize(stmt);
    return history;
}
bool Database::updateAppointmentSlot(int id, int doctorId, const std::string &slotDate,
                                     const std::string &startTime, const std::string &endTime,
                                     const std::string &status, int maxPatients)
{ // ❌ NO DEFAULT HERE!

    std::string query = "UPDATE appointment_slots SET doctor_id = ?, slot_date = ?, "
                        "start_time = ?, end_time = ?, status = ?, max_patients = ? "
                        "WHERE id = ?";

    std::vector<std::string> params = {
        std::to_string(doctorId),
        slotDate,
        startTime,
        endTime,
        status,
        std::to_string(maxPatients),
        std::to_string(id)};

    return executeQueryWithParams(query, params);
}
bool Database::createAppointmentSlot(int doctorId, const std::string &slotDate,
                                     const std::string &startTime, const std::string &endTime,
                                     const std::string &status, int maxPatients)
{
    std::string query = "INSERT INTO appointment_slots (doctor_id, slot_date, start_time, "
                        "end_time, status, max_patients) VALUES (?, ?, ?, ?, ?, ?)";

    std::vector<std::string> params = {
        std::to_string(doctorId),
        slotDate,
        startTime,
        endTime,
        status,
        std::to_string(maxPatients)};

    return executeQueryWithParams(query, params);
}

bool Database::bookAppointment(int patientId, int slotId, const std::string &type,
                               const std::string &notes)
{
    beginTransaction();

    std::string updateSlot = "UPDATE appointment_slots SET status = 'booked' WHERE id = ?";
    std::vector<std::string> slotParams = {std::to_string(slotId)};

    if (!executeQueryWithParams(updateSlot, slotParams))
    {
        rollbackTransaction();
        return false;
    }

    std::string insertAppt = "INSERT INTO appointments (patient_id, slot_id, "
                             "appointment_type, notes) VALUES (?, ?, ?, ?)";
    std::vector<std::string> apptParams = {
        std::to_string(patientId),
        std::to_string(slotId),
        type,
        notes};

    if (!executeQueryWithParams(insertAppt, apptParams))
    {
        rollbackTransaction();
        return false;
    }

    return commitTransaction();
}

bool Database::updateAppointmentStatus(int appointmentId, const std::string &status)
{
    std::string query = "UPDATE appointments SET status = ? WHERE id = ?";
    std::vector<std::string> params = {status, std::to_string(appointmentId)};
    return executeQueryWithParams(query, params);
}

bool Database::cancelAppointment(int appointmentId)
{
    beginTransaction();

    std::string getSlotId = "SELECT slot_id FROM appointments WHERE id = ?";
    sqlite3_stmt *stmt;

    int rc = sqlite3_prepare_v2(db, getSlotId.c_str(), -1, &stmt, nullptr);
    if (rc != SQLITE_OK)
    {
        rollbackTransaction();
        return false;
    }

    sqlite3_bind_int(stmt, 1, appointmentId);

    int slotId = -1;
    if (sqlite3_step(stmt) == SQLITE_ROW)
    {
        slotId = sqlite3_column_int(stmt, 0);
    }
    sqlite3_finalize(stmt);

    if (slotId == -1)
    {
        rollbackTransaction();
        return false;
    }

    std::string updateAppt = "UPDATE appointments SET status = 'cancelled' WHERE id = ?";
    std::vector<std::string> apptParams = {std::to_string(appointmentId)};

    if (!executeQueryWithParams(updateAppt, apptParams))
    {
        rollbackTransaction();
        return false;
    }

    std::string updateSlot = "UPDATE appointment_slots SET status = 'available' WHERE id = ?";
    std::vector<std::string> slotParams = {std::to_string(slotId)};

    if (!executeQueryWithParams(updateSlot, slotParams))
    {
        rollbackTransaction();
        return false;
    }

    return commitTransaction();
}

std::vector<std::map<std::string, std::string>> Database::getAvailableSlots(int doctorId)
{
    std::vector<std::map<std::string, std::string>> slots;

    if (!db)
        return slots;

    std::string query;
    sqlite3_stmt *stmt;

    if (doctorId > 0)
    {
        query = "SELECT s.id, s.slot_date, s.start_time, s.end_time, s.status, "
                "d.name as doctor_name FROM appointment_slots s "
                "JOIN doctors d ON s.doctor_id = d.id "
                "WHERE s.doctor_id = ? AND s.status = 'available' "
                "ORDER BY s.slot_date, s.start_time";
    }
    else
    {
        query = "SELECT s.id, s.slot_date, s.start_time, s.end_time, s.status, "
                "d.name as doctor_name FROM appointment_slots s "
                "JOIN doctors d ON s.doctor_id = d.id "
                "WHERE s.status = 'available' "
                "ORDER BY s.slot_date, s.start_time";
    }

    int rc = sqlite3_prepare_v2(db, query.c_str(), -1, &stmt, nullptr);
    if (rc != SQLITE_OK)
        return slots;

    if (doctorId > 0)
    {
        sqlite3_bind_int(stmt, 1, doctorId);
    }

    while (sqlite3_step(stmt) == SQLITE_ROW)
    {
        std::map<std::string, std::string> slot;
        slot["id"] = std::to_string(sqlite3_column_int(stmt, 0));
        slot["slot_date"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 1));
        slot["start_time"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 2));
        slot["end_time"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 3));
        slot["status"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 4));
        slot["doctor_name"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 5));

        slots.push_back(slot);
    }

    sqlite3_finalize(stmt);
    return slots;
}

std::vector<std::map<std::string, std::string>> Database::getPatientAppointments(int patientId)
{
    std::vector<std::map<std::string, std::string>> appointments;

    if (!db)
        return appointments;

    std::string query = "SELECT a.id, a.appointment_type, a.status, a.notes, a.created_at, "
                        "s.slot_date, s.start_time, s.end_time, "
                        "d.name as doctor_name, d.specialization "
                        "FROM appointments a "
                        "JOIN appointment_slots s ON a.slot_id = s.id "
                        "JOIN doctors d ON s.doctor_id = d.id "
                        "WHERE a.patient_id = ? "
                        "ORDER BY s.slot_date DESC, s.start_time DESC";

    sqlite3_stmt *stmt;
    int rc = sqlite3_prepare_v2(db, query.c_str(), -1, &stmt, nullptr);
    if (rc != SQLITE_OK)
        return appointments;

    sqlite3_bind_int(stmt, 1, patientId);

    while (sqlite3_step(stmt) == SQLITE_ROW)
    {
        std::map<std::string, std::string> appointment;
        appointment["id"] = std::to_string(sqlite3_column_int(stmt, 0));
        appointment["type"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 1));
        appointment["status"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 2));
        appointment["notes"] = sqlite3_column_text(stmt, 3) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 3)) : "";
        appointment["created_at"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 4));
        appointment["slot_date"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 5));
        appointment["start_time"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 6));
        appointment["end_time"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 7));
        appointment["doctor_name"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 8));
        appointment["specialization"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 9));

        appointments.push_back(appointment);
    }

    sqlite3_finalize(stmt);
    return appointments;
}

bool Database::createReceipt(int patientId, double amount, const std::string &description,
                             const std::string &dueDate, int appointmentId)
{
    std::string receiptNumber = "RCPT-" + std::to_string(getLastInsertId() + 1);
    double taxRate = 10.0;
    double subtotal = amount / (1 + taxRate / 100);
    double taxAmount = subtotal * (taxRate / 100);

    std::string query = "INSERT INTO receipts (receipt_number, patient_id, appointment_id, "
                        "amount, tax_rate, subtotal, tax_amount, description, due_date, status) "
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'unpaid')";

    std::vector<std::string> params = {
        receiptNumber,
        std::to_string(patientId),
        appointmentId > 0 ? std::to_string(appointmentId) : "",
        std::to_string(amount),
        std::to_string(taxRate),
        std::to_string(subtotal),
        std::to_string(taxAmount),
        description,
        dueDate};

    return executeQueryWithParams(query, params);
}

bool Database::recordPayment(int receiptId, double amount, const std::string &method,
                             const std::string &transactionId)
{
    beginTransaction();

    std::string updateReceipt = "UPDATE receipts SET status = 'paid', payment_method = ?, "
                                "transaction_id = ?, payment_date = CURRENT_TIMESTAMP "
                                "WHERE id = ?";
    std::vector<std::string> receiptParams = {method, transactionId, std::to_string(receiptId)};

    if (!executeQueryWithParams(updateReceipt, receiptParams))
    {
        rollbackTransaction();
        return false;
    }

    std::string insertPayment = "INSERT INTO payments (receipt_id, amount, payment_method, "
                                "transaction_id) VALUES (?, ?, ?, ?)";
    std::vector<std::string> paymentParams = {
        std::to_string(receiptId),
        std::to_string(amount),
        method,
        transactionId};

    if (!executeQueryWithParams(insertPayment, paymentParams))
    {
        rollbackTransaction();
        return false;
    }

    return commitTransaction();
}

std::vector<std::map<std::string, std::string>> Database::getPatientReceipts(int patientId)
{
    std::vector<std::map<std::string, std::string>> receipts;

    if (!db)
        return receipts;

    std::string query = "SELECT id, receipt_number, amount, description, due_date, "
                        "generated_date, status, payment_method, transaction_id "
                        "FROM receipts WHERE patient_id = ? ORDER BY generated_date DESC";

    sqlite3_stmt *stmt;
    int rc = sqlite3_prepare_v2(db, query.c_str(), -1, &stmt, nullptr);
    if (rc != SQLITE_OK)
        return receipts;

    sqlite3_bind_int(stmt, 1, patientId);

    while (sqlite3_step(stmt) == SQLITE_ROW)
    {
        std::map<std::string, std::string> receipt;
        receipt["id"] = std::to_string(sqlite3_column_int(stmt, 0));
        receipt["receipt_number"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 1));
        receipt["amount"] = std::to_string(sqlite3_column_double(stmt, 2));
        receipt["description"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 3));
        receipt["due_date"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 4));
        receipt["generated_date"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 5));
        receipt["status"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 6));
        receipt["payment_method"] = sqlite3_column_text(stmt, 7) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 7)) : "";
        receipt["transaction_id"] = sqlite3_column_text(stmt, 8) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 8)) : "";

        receipts.push_back(receipt);
    }

    sqlite3_finalize(stmt);
    return receipts;
}

std::map<std::string, std::string> Database::getUserById(int id)
{
    std::map<std::string, std::string> user;

    if (!db)
        return user;

    // FIXED: Added all missing fields to the SELECT query
    std::string query = "SELECT id, email, role, name, phone, address, "
                        "date_of_birth, gender, blood_group, emergency_contact, status, created_at "
                        "FROM users WHERE id = ?";
    sqlite3_stmt *stmt;

    int rc = sqlite3_prepare_v2(db, query.c_str(), -1, &stmt, nullptr);
    if (rc != SQLITE_OK)
        return user;

    sqlite3_bind_int(stmt, 1, id);

    if (sqlite3_step(stmt) == SQLITE_ROW)
    {
        user["id"] = std::to_string(sqlite3_column_int(stmt, 0));
        user["email"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 1));
        user["role"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 2));
        user["name"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 3));
        user["phone"] = sqlite3_column_text(stmt, 4) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 4)) : "";
        user["address"] = sqlite3_column_text(stmt, 5) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 5)) : "";
        // ADDED: The missing fields
        user["date_of_birth"] = sqlite3_column_text(stmt, 6) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 6)) : "";
        user["gender"] = sqlite3_column_text(stmt, 7) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 7)) : "";
        user["blood_group"] = sqlite3_column_text(stmt, 8) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 8)) : "";
        user["emergency_contact"] = sqlite3_column_text(stmt, 9) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 9)) : "";
        user["status"] = sqlite3_column_text(stmt, 10) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 10)) : "active";
        user["created_at"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 11));
    }

    sqlite3_finalize(stmt);
    return user;
}

std::map<std::string, std::string> Database::getDoctorById(int id)
{
    std::map<std::string, std::string> doctor;

    if (!db)
        return doctor;

    std::string query = "SELECT id, name, email, phone, specialization, qualification, "
                        "experience_years, consultation_fee, status, created_at "
                        "FROM doctors WHERE id = ?";
    sqlite3_stmt *stmt;

    int rc = sqlite3_prepare_v2(db, query.c_str(), -1, &stmt, nullptr);
    if (rc != SQLITE_OK)
        return doctor;

    sqlite3_bind_int(stmt, 1, id);

    if (sqlite3_step(stmt) == SQLITE_ROW)
    {
        doctor["id"] = std::to_string(sqlite3_column_int(stmt, 0));
        doctor["name"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 1));
        doctor["email"] = sqlite3_column_text(stmt, 2) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 2)) : "";
        doctor["phone"] = sqlite3_column_text(stmt, 3) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 3)) : "";
        doctor["specialization"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 4));
        doctor["qualification"] = sqlite3_column_text(stmt, 5) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 5)) : "";
        doctor["experience_years"] = std::to_string(sqlite3_column_int(stmt, 6));
        doctor["consultation_fee"] = std::to_string(sqlite3_column_double(stmt, 7));
        doctor["status"] = sqlite3_column_text(stmt, 8) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 8)) : "active";
        doctor["created_at"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 9));
    }

    sqlite3_finalize(stmt);
    return doctor;
}

int Database::getDoctorsCountBySpecialization(const std::string &specialization)
{
    if (!db)
        return 0;

    std::string query = "SELECT COUNT(*) FROM doctors WHERE specialization = ?";
    sqlite3_stmt *stmt;

    int rc = sqlite3_prepare_v2(db, query.c_str(), -1, &stmt, nullptr);
    if (rc != SQLITE_OK)
        return 0;

    sqlite3_bind_text(stmt, 1, specialization.c_str(), -1, SQLITE_TRANSIENT);

    int count = 0;
    if (sqlite3_step(stmt) == SQLITE_ROW)
    {
        count = sqlite3_column_int(stmt, 0);
    }

    sqlite3_finalize(stmt);
    return count;
}

int Database::getLastInsertId()
{
    if (!db)
        return 0;

    sqlite3_stmt *stmt;
    int rc = sqlite3_prepare_v2(db, "SELECT last_insert_rowid()", -1, &stmt, nullptr);
    if (rc != SQLITE_OK)
        return 0;

    int id = 0;
    if (sqlite3_step(stmt) == SQLITE_ROW)
    {
        id = sqlite3_column_int(stmt, 0);
    }

    sqlite3_finalize(stmt);
    return id;
}
bool Database::updateAppointmentSlot(int id, int doctorId, const std::string &slotDate,
                                     const std::string &startTime, const std::string &endTime,
                                     const std::string &status)
{
    std::string query = "UPDATE appointment_slots SET doctor_id = ?, slot_date = ?, "
                        "start_time = ?, end_time = ?, status = ? WHERE id = ?";

    std::vector<std::string> params = {
        std::to_string(doctorId),
        slotDate,
        startTime,
        endTime,
        status,
        std::to_string(id)};

    return executeQueryWithParams(query, params);
}
std::map<std::string, std::string> Database::getPatientWithHistory(int id)
{
    std::map<std::string, std::string> result;

    if (!db)
        return result;

    // Get all patient details
    std::string query = "SELECT id, email, role, name, phone, address, "
                        "date_of_birth, gender, blood_group, emergency_contact, status, created_at "
                        "FROM users WHERE id = ? AND role = 'patient'";
    sqlite3_stmt *stmt;

    int rc = sqlite3_prepare_v2(db, query.c_str(), -1, &stmt, nullptr);
    if (rc != SQLITE_OK)
        return result;

    sqlite3_bind_int(stmt, 1, id);

    if (sqlite3_step(stmt) == SQLITE_ROW)
    {
        result["id"] = std::to_string(sqlite3_column_int(stmt, 0));
        result["email"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 1));
        result["role"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 2));
        result["name"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 3));
        result["phone"] = sqlite3_column_text(stmt, 4) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 4)) : "";
        result["address"] = sqlite3_column_text(stmt, 5) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 5)) : "";
        result["date_of_birth"] = sqlite3_column_text(stmt, 6) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 6)) : "";
        result["gender"] = sqlite3_column_text(stmt, 7) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 7)) : "";
        result["blood_group"] = sqlite3_column_text(stmt, 8) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 8)) : "";
        result["emergency_contact"] = sqlite3_column_text(stmt, 9) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 9)) : "";
        result["status"] = sqlite3_column_text(stmt, 10) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 10)) : "active";
        result["created_at"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 11));
    }

    sqlite3_finalize(stmt);
    return result;
}
bool Database::beginTransaction()
{
    return executeQuery("BEGIN TRANSACTION");
}

bool Database::commitTransaction()
{
    return executeQuery("COMMIT");
}

bool Database::rollbackTransaction()
{
    return executeQuery("ROLLBACK");
}