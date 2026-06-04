#include "Server.h"
#include <cstring>
#include <sstream>
#include <iostream>
#include <random>
#include <algorithm>
#include <ctime>
#include <curl/curl.h>
#include <fstream>
#include <filesystem>
#include <winsock2.h>
#include <ws2tcpip.h>
#pragma comment(lib, "ws2_32.lib")
#pragma comment(lib, "libcurl.lib")
#define INVALID_SOCKET_VALUE INVALID_SOCKET
#define SOCKET_ERROR_VALUE SOCKET_ERROR
#define closesocket_func closesocket

static std::string getMapValue(const std::map<std::string, std::string> &map, const std::string &key, const std::string &defaultValue = "")
{
    auto it = map.find(key);
    return it != map.end() ? it->second : defaultValue;
}

static int getMapInt(const std::map<std::string, std::string> &map, const std::string &key, int defaultValue = 0)
{
    auto it = map.find(key);
    if (it != map.end() && !it->second.empty())
    {
        try
        {
            return std::stoi(it->second);
        }
        catch (...)
        {
            return defaultValue;
        }
    }
    return defaultValue;
}

static double getMapDouble(const std::map<std::string, std::string> &map, const std::string &key, double defaultValue = 0.0)
{
    auto it = map.find(key);
    if (it != map.end() && !it->second.empty())
    {
        try
        {
            return std::stod(it->second);
        }
        catch (...)
        {
            return defaultValue;
        }
    }
    return defaultValue;
}

std::string getMimeType(const std::string &filePath)
{
    size_t dotPos = filePath.find_last_of('.');
    if (dotPos != std::string::npos)
    {
        std::string ext = filePath.substr(dotPos);
        if (ext == ".html")
            return "text/html";
        if (ext == ".css")
            return "text/css";
        if (ext == ".js")
            return "application/javascript";
        if (ext == ".png")
            return "image/png";
        if (ext == ".jpg" || ext == ".jpeg")
            return "image/jpeg";
        if (ext == ".gif")
            return "image/gif";
        if (ext == ".svg")
            return "image/svg+xml";
        if (ext == ".json")
            return "application/json";
        if (ext == ".ico")
            return "image/x-icon";
    }
    return "text/plain";
}

Server::Server(int port, Database *database) : port(port), running(false), db(database)
{
    serverSocket = INVALID_SOCKET;
    curl_global_init(CURL_GLOBAL_ALL);
}

Server::~Server()
{
    stop();
    curl_global_cleanup();
}

static size_t WriteCallback(void *contents, size_t size, size_t nmemb, std::string *data)
{
    data->append((char *)contents, size * nmemb);
    return size * nmemb;
}

bool Server::start()
{
    WSADATA wsaData;
    if (WSAStartup(MAKEWORD(2, 2), &wsaData) != 0)
    {
        std::cerr << "WSAStartup failed" << std::endl;
        return false;
    }

    serverSocket = socket(AF_INET, SOCK_STREAM, 0);
    if (serverSocket == INVALID_SOCKET)
    {
        std::cerr << "Socket creation failed" << std::endl;
        WSACleanup();
        return false;
    }

    int opt = 1;
    if (setsockopt(serverSocket, SOL_SOCKET, SO_REUSEADDR, (const char *)&opt, sizeof(opt)) == SOCKET_ERROR)
    {
        std::cerr << "Setsockopt failed" << std::endl;
        closesocket_func(serverSocket);
        WSACleanup();
        return false;
    }

    sockaddr_in serverAddr;
    serverAddr.sin_family = AF_INET;
    serverAddr.sin_addr.s_addr = INADDR_ANY;
    serverAddr.sin_port = htons(port);

    if (bind(serverSocket, (sockaddr *)&serverAddr, sizeof(serverAddr)) < 0)
    {
        std::cerr << "Bind failed" << std::endl;
        closesocket_func(serverSocket);
        WSACleanup();
        return false;
    }

    if (listen(serverSocket, 10) < 0)
    {
        std::cerr << "Listen failed" << std::endl;
        closesocket_func(serverSocket);
        WSACleanup();
        return false;
    }

    running = true;
    std::cout << "Server started on port " << port << std::endl;

    while (running)
    {
        sockaddr_in clientAddr;
        int clientLen = sizeof(clientAddr);
        SocketType clientSocket = accept(serverSocket, (sockaddr *)&clientAddr, &clientLen);

        if (clientSocket != INVALID_SOCKET)
        {
            handleClient(clientSocket);
        }
    }

    return true;
}

void Server::stop()
{
    running = false;
    if (serverSocket != INVALID_SOCKET)
    {
        closesocket_func(serverSocket);
        serverSocket = INVALID_SOCKET;
    }
    WSACleanup();
}

void Server::handleClient(SocketType clientSocket)
{
    HttpRequest request;
    if (!parseRequest(clientSocket, request))
    {
        closesocket_func(clientSocket);
        return;
    }

    HttpResponse response = processRequest(request);
    sendResponse(clientSocket, response);
    closesocket_func(clientSocket);
}

bool Server::parseRequest(SocketType clientSocket, HttpRequest &request)
{
    char buffer[8192];
    int bytesRead = recv(clientSocket, buffer, sizeof(buffer) - 1, 0);
    if (bytesRead <= 0)
        return false;

    buffer[bytesRead] = '\0';
    std::string requestStr(buffer);

    std::istringstream iss(requestStr);
    std::string line;

    if (!std::getline(iss, line))
        return false;

    std::istringstream firstLine(line);
    firstLine >> request.method >> request.path;

    request.headers.clear();
    while (std::getline(iss, line) && line != "\r")
    {
        size_t colon = line.find(':');
        if (colon != std::string::npos)
        {
            std::string key = line.substr(0, colon);
            std::string value = line.substr(colon + 2);
            if (!value.empty() && value.back() == '\r')
                value.pop_back();
            request.headers[key] = value;
        }
    }

    std::string body;
    while (std::getline(iss, line))
    {
        body += line + "\n";
    }

    size_t queryPos = request.path.find('?');
    if (queryPos != std::string::npos)
    {
        std::string queryStr = request.path.substr(queryPos + 1);
        request.query = parseUrlEncoded(queryStr);
        request.path = request.path.substr(0, queryPos);
    }

    std::string contentType = request.headers.count("Content-Type") ? request.headers["Content-Type"] : "";

    if (contentType.find("application/json") != std::string::npos)
    {
        request.body = parseJson(body);
    }
    else if (contentType.find("application/x-www-form-urlencoded") != std::string::npos)
    {
        request.body = parseUrlEncoded(body);
    }

    if (request.headers.count("Cookie"))
    {
        std::string cookies = request.headers["Cookie"];
        size_t sessionPos = cookies.find("session_id=");
        if (sessionPos != std::string::npos)
        {
            size_t start = sessionPos + 11;
            size_t end = cookies.find(';', start);
            if (end == std::string::npos)
                end = cookies.length();
            request.sessionId = cookies.substr(start, end - start);
        }
    }

    if (!request.sessionId.empty())
    {
        validateSession(request.sessionId, request.userId, request.userRole);
    }

    return true;
}

void Server::sendResponse(SocketType clientSocket, HttpResponse &response)
{
    std::stringstream ss;
    ss << "HTTP/1.1 " << response.statusCode << " ";

    switch (response.statusCode)
    {
    case 200:
        ss << "OK";
        break;
    case 201:
        ss << "Created";
        break;
    case 400:
        ss << "Bad Request";
        break;
    case 401:
        ss << "Unauthorized";
        break;
    case 403:
        ss << "Forbidden";
        break;
    case 404:
        ss << "Not Found";
        break;
    case 500:
        ss << "Internal Server Error";
        break;
    default:
        ss << "OK";
        break;
    }

    ss << "\r\n";
    ss << "Content-Type: " << response.contentType << "\r\n";
    ss << "Content-Length: " << response.body.length() << "\r\n";

    response.headers["Access-Control-Allow-Origin"] = "*";
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS";
    response.headers["Access-Control-Allow-Headers"] = "Content-Type";

    for (const auto &[key, value] : response.headers)
    {
        ss << key << ": " << value << "\r\n";
    }

    ss << "\r\n";
    ss << response.body;

    std::string responseStr = ss.str();
    send(clientSocket, responseStr.c_str(), responseStr.length(), 0);
}
std::string escapeJson(const std::string &str)
{
    std::string result;
    for (char c : str)
    {
        switch (c)
        {
        case '"':
            result += "\\\"";
            break;
        case '\\':
            result += "\\\\";
            break;
        case '\b':
            result += "\\b";
            break;
        case '\f':
            result += "\\f";
            break;
        case '\n':
            result += "\\n";
            break;
        case '\r':
            result += "\\r";
            break;
        case '\t':
            result += "\\t";
            break;
        default:
            result += c;
            break;
        }
    }
    return result;
}

Server::HttpResponse Server::processRequest(const HttpRequest &request)
{
    HttpResponse response;
    response.contentType = "application/json";
    response.statusCode = 404;
    response.body = "{\"error\":\"Not Found\"}";

    std::cout << "Request: " << request.method << " " << request.path << std::endl;

    if (request.method == "OPTIONS")
    {
        response.statusCode = 200;
        response.body = "";
        return response;
    }

    if (request.path.find("/api/") == 0)
    {
        if (request.path == "/api/login" && request.method == "POST")
        {
            std::string email = getMapValue(request.body, "email");
            std::string password = getMapValue(request.body, "password");

            if (email.empty() || password.empty())
            {
                response.statusCode = 400;
                response.body = "{\"error\":\"Missing email or password\"}";
                return response;
            }

            auto authResult = db->authenticateUser(email, password);
            if (authResult.count("success"))
            {
                std::string sessionId = createSession(
                    std::stoi(authResult["id"]),
                    authResult["role"]);

                response.statusCode = 200;
                response.body = "{\"success\":true,\"role\":\"" + authResult["role"] +
                                "\",\"user_id\":" + authResult["id"] + "}";
                response.headers["Set-Cookie"] = "session_id=" + sessionId + "; Path=/; HttpOnly";
            }
            else
            {
                response.statusCode = 401;
                response.body = "{\"error\":\"Invalid credentials\"}";
            }
            return response;
        }
        else if (request.path == "/api/logout" && request.method == "POST")
        {
            if (!request.sessionId.empty())
            {
                destroySession(request.sessionId);
                response.headers["Set-Cookie"] = "session_id=; Path=/; HttpOnly; Max-Age=0";
            }
            response.statusCode = 200;
            response.body = "{\"success\":true}";
            return response;
        }
        else if (request.userRole == "admin")
        {
            if (request.path == "/api/admin/patients")
            {
                if (request.method == "GET")
                {
                    auto patients = db->getUsersByRole("patient");
                    response.statusCode = 200;
                    response.body = vectorToJson(patients);
                    return response;
                }
                else if (request.method == "POST")
                {
                    std::string email = getMapValue(request.body, "email");
                    std::string password = getMapValue(request.body, "password");
                    std::string name = getMapValue(request.body, "name");
                    std::string phone = getMapValue(request.body, "phone");
                    std::string address = getMapValue(request.body, "address");
                    std::string dateOfBirth = getMapValue(request.body, "date_of_birth");
                    std::string gender = getMapValue(request.body, "gender");
                    std::string bloodGroup = getMapValue(request.body, "blood_group");
                    std::string emergencyContact = getMapValue(request.body, "emergency_contact");
                    std::string status = getMapValue(request.body, "status", "active");
                    if (email.empty() || password.empty() || name.empty())
                    {
                        response.statusCode = 400;
                        response.body = "{\"error\":\"Missing required fields\"}";
                        return response;
                    }

                    bool success = db->createUser(email, password, "patient", name, phone, address,
                                                  dateOfBirth, gender, bloodGroup, emergencyContact, status);
                    response.statusCode = success ? 201 : 500;
                    response.body = success ? "{\"success\":true}" : "{\"error\":\"Failed to create patient\"}";

                    if (success)
                    {
                        std::string emailBody = "Your account has been created.\nEmail: " + email +
                                                "\nPassword: " + password +
                                                "\nLogin at: http://localhost:" + std::to_string(port);
                        sendEmail(email, "PMS Account Created", emailBody);
                    }
                    return response;
                }
            }
            else if (request.path.find("/api/admin/patients/") == 0)
            {
                std::string idStr = request.path.substr(20);
                if (request.method == "GET")
                {
                    try
                    {
                        int id = std::stoi(idStr);
                        auto patient = db->getUserById(id);

                        if (patient.empty())
                        {
                            response.statusCode = 404;
                            response.body = "{\"error\":\"Patient not found\"}";
                        }
                        else
                        {
                            response.statusCode = 200;
                            response.body = mapToJson(patient); // Just return patient data, no medical history
                        }
                    }
                    catch (...)
                    {
                        response.statusCode = 400;
                        response.body = "{\"error\":\"Invalid patient ID\"}";
                    }
                    return response;
                }

                else if (request.method == "PUT")
                {
                    int id = std::stoi(idStr);
                    bool success = db->updateUser(id, request.body);
                    response.statusCode = success ? 200 : 500;
                    response.body = success ? "{\"success\":true}" : "{\"error\":\"Update failed\"}";
                    return response;
                }
                else if (request.method == "DELETE")
                {
                    std::cout << "Attempting to delete patient ID: " << idStr << std::endl;
                    int id = std::stoi(idStr);
                    bool success = db->deleteUser(id);
                    response.statusCode = success ? 200 : 500;
                    response.body = success ? "{\"success\":true}" : "{\"error\":\"Delete failed. Check server logs for details.\"}";
                    return response;
                }
            }
            else if (request.path == "/api/admin/doctors")
            {
                if (request.method == "GET")
                {
                    auto doctors = db->getAllDoctors();
                    response.statusCode = 200;
                    response.body = vectorToJson(doctors);
                    return response;
                }
                else if (request.method == "POST")
                {
                    std::string name = getMapValue(request.body, "name");
                    std::string email = getMapValue(request.body, "email", "");
                    std::string phone = getMapValue(request.body, "phone", "");
                    std::string specialization = getMapValue(request.body, "specialization");
                    std::string qualification = getMapValue(request.body, "qualification", "");
                    int experienceYears = getMapInt(request.body, "experienceYears", 0);
                    double consultationFee = getMapDouble(request.body, "consultationFee", 0.0);
                    std::string status = getMapValue(request.body, "status", "active");

                    if (name.empty() || specialization.empty())
                    {
                        response.statusCode = 400;
                        response.body = "{\"error\":\"Name and specialization are required\"}";
                        return response;
                    }

                    bool success = db->createDoctor(name, email, phone, specialization,
                                                    qualification, experienceYears, consultationFee, status);
                    response.statusCode = success ? 201 : 500;
                    response.body = success ? "{\"success\":true}" : "{\"error\":\"Failed to create doctor\"}";
                    return response;
                }
            }
            // Add this in the admin routes section of server.cpp
            else if (request.path.find("/api/admin/appointments/") == 0)
            {
                // Extract appointment ID
                std::string pathSuffix = request.path.substr(24); // Length of "/api/admin/appointments/"

                // Check if it's a status update request
                if (pathSuffix.find("/status") != std::string::npos)
                {
                    // Extract ID from path like "2/status"
                    std::string idStr = pathSuffix.substr(0, pathSuffix.find("/status"));

                    if (request.method == "PUT")
                    {
                        try
                        {
                            int appointmentId = std::stoi(idStr);
                            std::string newStatus = getMapValue(request.body, "status");

                            // Validate status
                            if (newStatus != "pending" && newStatus != "confirmed" &&
                                newStatus != "completed" && newStatus != "cancelled")
                            {
                                response.statusCode = 400;
                                response.body = "{\"error\":\"Invalid status value\"}";
                                return response;
                            }

                            // Update appointment status
                            bool success = db->updateAppointmentStatus(appointmentId, newStatus);

                            if (success)
                            {
                                response.statusCode = 200;
                                response.body = "{\"success\":true}";
                            }
                            else
                            {
                                response.statusCode = 500;
                                response.body = "{\"error\":\"Failed to update appointment status\"}";
                            }
                            return response;
                        }
                        catch (...)
                        {
                            response.statusCode = 400;
                            response.body = "{\"error\":\"Invalid appointment ID\"}";
                            return response;
                        }
                    }
                }
            }
            else if (request.path.find("/api/admin/doctors/") == 0)
            {
                std::string idStr = request.path.substr(19);
                int id = std::stoi(idStr);

                if (request.method == "PUT")
                {
                    bool success = db->updateDoctor(id, request.body);
                    response.statusCode = success ? 200 : 500;
                    response.body = success ? "{\"success\":true}" : "{\"error\":\"Update failed\"}";
                    return response;
                }
                else if (request.method == "DELETE")
                {
                    bool success = db->deleteDoctor(id);
                    response.statusCode = success ? 200 : 500;
                    response.body = success ? "{\"success\":true}" : "{\"error\":\"Delete failed\"}";
                    return response;
                }
            }
            else if (request.path == "/api/admin/doctors/stats" && request.method == "GET")
            {
                std::map<std::string, std::string> stats;
                stats["cardiology"] = std::to_string(db->getDoctorsCountBySpecialization("Cardiology"));
                stats["neurology"] = std::to_string(db->getDoctorsCountBySpecialization("Neurology"));
                stats["orthopedics"] = std::to_string(db->getDoctorsCountBySpecialization("Orthopedics"));
                stats["total"] = std::to_string(db->getAllDoctors().size());

                response.statusCode = 200;
                response.body = mapToJson(stats);
                return response;
            }
            else if (request.path == "/api/admin/medical-history" && request.method == "POST")
            {
                int patientId = getMapInt(request.body, "patient_id");
                std::string diagnosis = getMapValue(request.body, "diagnosis");
                std::string treatment = getMapValue(request.body, "treatment", "");
                std::string prescription = getMapValue(request.body, "prescription", "");
                std::string doctorName = getMapValue(request.body, "doctor_name", "");

                if (patientId == 0 || diagnosis.empty())
                {
                    response.statusCode = 400;
                    response.body = "{\"error\":\"Missing required fields\"}";
                    return response;
                }

                bool success = db->addMedicalHistory(patientId, diagnosis, treatment, prescription, doctorName);
                response.statusCode = success ? 201 : 500;
                response.body = success ? "{\"success\":true}" : "{\"error\":\"Failed to add medical history\"}";
                return response;
            }
            else if (request.path.find("/api/admin/medical-history/patient/") == 0 && request.method == "GET")
            {
                std::cout << "DEBUG: Processing medical history request for path: " << request.path << std::endl;

                std::string idStr = request.path.substr(38);
                std::cout << "DEBUG: Extracted ID string: '" << idStr << "'" << std::endl;

                if (idStr.empty())
                {
                    std::cout << "DEBUG: Empty ID string, returning 400" << std::endl;
                    response.statusCode = 400;
                    response.body = "{\"error\":\"Missing patient ID\"}";
                    return response;
                }

                try
                {
                    int patientId = std::stoi(idStr);
                    std::cout << "DEBUG: Parsed patient ID: " << patientId << std::endl;

                    if (!db)
                    {
                        std::cout << "DEBUG: Database pointer is NULL!" << std::endl;
                        response.statusCode = 500;
                        response.body = "{\"error\":\"Database not connected\"}";
                        return response;
                    }

                    std::cout << "DEBUG: Calling getMedicalHistory(" << patientId << ")" << std::endl;
                    auto history = db->getMedicalHistory(patientId);
                    std::cout << "DEBUG: Retrieved " << history.size() << " history records" << std::endl;

                    response.statusCode = 200;
                    response.body = vectorToJson(history);
                    std::cout << "DEBUG: Response prepared successfully" << std::endl;
                    return response;
                }
                catch (const std::exception &e)
                {
                    std::cout << "DEBUG: Exception caught: " << e.what() << std::endl;
                    response.statusCode = 400;
                    response.body = "{\"error\":\"Invalid patient ID or database error\"}";
                    return response;
                }
                catch (...)
                {
                    std::cout << "DEBUG: Unknown exception caught" << std::endl;
                    response.statusCode = 500;
                    response.body = "{\"error\":\"Internal server error\"}";
                    return response;
                }
            }
            else if (request.path == "/api/admin/slots")
            {
                if (request.method == "GET")
                {
                    auto slots = db->getAvailableSlots(0);
                    response.statusCode = 200;
                    response.body = vectorToJson(slots);
                    return response;
                }
                else if (request.method == "POST")
                {
                    int doctorId = getMapInt(request.body, "doctor_id");
                    std::string slotDate = getMapValue(request.body, "slot_date");
                    std::string startTime = getMapValue(request.body, "start_time");
                    std::string endTime = getMapValue(request.body, "end_time");
                    std::string status = getMapValue(request.body, "status", "available");
                    int maxPatients = getMapInt(request.body, "max_patients", 1);

                    if (doctorId == 0 || slotDate.empty() || startTime.empty() || endTime.empty())
                    {
                        response.statusCode = 400;
                        response.body = "{\"error\":\"Missing required fields\"}";
                        return response;
                    }

                    bool success = db->createAppointmentSlot(doctorId, slotDate, startTime, endTime, status, maxPatients);
                    response.statusCode = success ? 201 : 500;
                    response.body = success ? "{\"success\":true}" : "{\"error\":\"Failed to create slot\"}";
                    return response;
                }
                // NO PUT/DELETE HERE - THEY GO AFTER THIS BLOCK
            }
            // PUT handler - OUTSIDE the previous else if block
            else if (request.path.find("/api/admin/slots/") == 0 && request.method == "PUT")
            {
                std::cout << "DEBUG: PUT /api/admin/slots/ REACHED!" << std::endl;
                std::cout << "DEBUG: Full path: " << request.path << std::endl;
                std::cout << "DEBUG: Method: " << request.method << std::endl;

                std::string idStr = request.path.substr(17);
                std::cout << "DEBUG: Slot ID to update: " << idStr << std::endl;
                int id = std::stoi(idStr);

                std::string doctorId = getMapValue(request.body, "doctor_id");
                std::string slotDate = getMapValue(request.body, "slot_date");
                std::string startTime = getMapValue(request.body, "start_time");
                std::string endTime = getMapValue(request.body, "end_time");
                std::string status = getMapValue(request.body, "status");
                int maxPatients = getMapInt(request.body, "max_patients", 1);

                if (doctorId.empty() || slotDate.empty() || startTime.empty() || endTime.empty())
                {
                    response.statusCode = 400;
                    response.body = "{\"error\":\"Missing required fields\"}";
                    return response;
                }

                bool success = db->updateAppointmentSlot(id, std::stoi(doctorId), slotDate,
                                                         startTime, endTime, status, maxPatients);
                response.statusCode = success ? 200 : 500;
                response.body = success ? "{\"success\":true}" : "{\"error\":\"Update failed\"}";
                return response;
            }
            // DELETE handler - OUTSIDE the slots block
            else if (request.path.find("/api/admin/slots/") == 0 && request.method == "DELETE")
            {
                std::string idStr = request.path.substr(17); // Should also be 18 here
                int id = std::stoi(idStr);

                std::string query = "DELETE FROM appointment_slots WHERE id = ?";
                std::vector<std::string> params = {idStr};

                bool success = db->executeQueryWithParams(query, params);

                response.statusCode = success ? 200 : 500;
                response.body = success ? "{\"success\":true}" : "{\"error\":\"Delete failed\"}";
                return response;
            }
            else if (request.path == "/api/admin/receipts" && request.method == "POST")
            {
                int patientId = getMapInt(request.body, "patient_id");
                double amount = getMapDouble(request.body, "amount");
                std::string description = getMapValue(request.body, "description");
                std::string dueDate = getMapValue(request.body, "due_date");
                int appointmentId = getMapInt(request.body, "appointment_id");

                if (patientId == 0 || amount <= 0 || description.empty() || dueDate.empty())
                {
                    response.statusCode = 400;
                    response.body = "{\"error\":\"Missing or invalid fields\"}";
                    return response;
                }

                bool success = db->createReceipt(patientId, amount, description, dueDate, appointmentId);
                response.statusCode = success ? 201 : 500;
                response.body = success ? "{\"success\":true}" : "{\"error\":\"Failed to create receipt\"}";
                return response;
            }
            else if (request.path == "/api/admin/receipts" && request.method == "GET")
            {
                // Get all receipts
                std::string query = R"(
        SELECT r.*, u.name as patient_name, u.email as patient_email
        FROM receipts r
        JOIN users u ON r.patient_id = u.id
        ORDER BY r.generated_date DESC
    )";

                std::vector<std::map<std::string, std::string>> receipts;

                if (db)
                {
                    sqlite3_stmt *stmt;
                    int rc = sqlite3_prepare_v2(db->getDB(), query.c_str(), -1, &stmt, nullptr);

                    if (rc == SQLITE_OK)
                    {
                        while (sqlite3_step(stmt) == SQLITE_ROW)
                        {
                            std::map<std::string, std::string> receipt;
                            receipt["id"] = std::to_string(sqlite3_column_int(stmt, 0));
                            receipt["receipt_number"] = sqlite3_column_text(stmt, 1) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 1)) : "";
                            receipt["patient_id"] = std::to_string(sqlite3_column_int(stmt, 2));
                            receipt["appointment_id"] = sqlite3_column_text(stmt, 3) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 3)) : "";
                            receipt["amount"] = std::to_string(sqlite3_column_double(stmt, 4));
                            receipt["tax_rate"] = std::to_string(sqlite3_column_double(stmt, 5));
                            receipt["subtotal"] = std::to_string(sqlite3_column_double(stmt, 6));
                            receipt["tax_amount"] = std::to_string(sqlite3_column_double(stmt, 7));
                            receipt["discount"] = std::to_string(sqlite3_column_double(stmt, 8));
                            receipt["description"] = sqlite3_column_text(stmt, 9) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 9)) : "";
                            receipt["due_date"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 10));
                            receipt["generated_date"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 11));
                            receipt["status"] = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 12));
                            receipt["payment_method"] = sqlite3_column_text(stmt, 13) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 13)) : "";
                            receipt["transaction_id"] = sqlite3_column_text(stmt, 14) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 14)) : "";
                            receipt["payment_date"] = sqlite3_column_text(stmt, 15) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 15)) : "";
                            receipt["patient_name"] = sqlite3_column_text(stmt, 16) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 16)) : "Unknown";
                            receipt["patient_email"] = sqlite3_column_text(stmt, 17) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 17)) : "";

                            receipts.push_back(receipt);
                        }
                        sqlite3_finalize(stmt);
                    }
                }

                response.statusCode = 200;
                response.body = vectorToJson(receipts);
                return response;
            }
            else if (request.path.find("/api/admin/receipts/") == 0 && request.method == "GET")
            {
                std::string patientIdStr = request.path.substr(20);
                int patientId = std::stoi(patientIdStr);

                auto receipts = db->getPatientReceipts(patientId);
                response.statusCode = 200;
                response.body = vectorToJson(receipts);
                return response;
            }
            else if (request.path == "/api/admin/appointments" && request.method == "GET")
            {
                std::string query = R"(
        SELECT a.id, a.appointment_type as type, a.status, a.notes, a.created_at,
               s.slot_date, s.start_time, s.end_time,
               d.name as doctor_name, d.specialization,
               u.name as patient_name
        FROM appointments a
        JOIN appointment_slots s ON a.slot_id = s.id
        JOIN doctors d ON s.doctor_id = d.id
        JOIN users u ON a.patient_id = u.id
        WHERE a.status IN ('pending', 'confirmed')
        ORDER BY s.slot_date, s.start_time
        LIMIT 20
    )";

                std::vector<std::map<std::string, std::string>> appointments;

                if (db)
                {
                    sqlite3_stmt *stmt;
                    int rc = sqlite3_prepare_v2(db->getDB(), query.c_str(), -1, &stmt, nullptr);

                    if (rc == SQLITE_OK)
                    {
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
                            appointment["specialization"] = sqlite3_column_text(stmt, 9) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 9)) : "";
                            appointment["patient_name"] = sqlite3_column_text(stmt, 10) ? reinterpret_cast<const char *>(sqlite3_column_text(stmt, 10)) : "Unknown";

                            appointments.push_back(appointment);
                        }
                        sqlite3_finalize(stmt);
                    }
                }

                response.statusCode = 200;
                response.body = vectorToJson(appointments);
                return response;
            }
        }
        else if (request.userRole == "patient" && request.userId > 0)
        {
            if (request.path == "/api/patient/profile")
            {
                if (request.method == "GET")
                {
                    auto user = db->getUserById(request.userId);
                    response.statusCode = 200;
                    response.body = mapToJson(user);
                    return response;
                }
                else if (request.method == "PUT")
                {
                    bool success = db->updateUser(request.userId, request.body);
                    response.statusCode = success ? 200 : 500;
                    response.body = success ? "{\"success\":true}" : "{\"error\":\"Update failed\"}";
                    return response;
                }
            }

            else if (request.path == "/api/patient/medical-history" && request.method == "GET")
            {
                auto history = db->getMedicalHistory(request.userId);
                response.statusCode = 200;
                response.body = vectorToJson(history);
                return response;
            }
            else if (request.path == "/api/patient/doctors" && request.method == "GET")
            {
                auto doctors = db->getAllDoctors();
                response.statusCode = 200;
                response.body = vectorToJson(doctors);
                return response;
            }
            else if (request.path == "/api/patient/available-slots" && request.method == "GET")
            {
                int doctorId = getMapInt(request.query, "doctor_id");
                auto slots = db->getAvailableSlots(doctorId);
                response.statusCode = 200;
                response.body = vectorToJson(slots);
                return response;
            }
            else if (request.path == "/api/patient/appointments")
            {
                if (request.method == "GET")
                {
                    auto appointments = db->getPatientAppointments(request.userId);
                    response.statusCode = 200;
                    response.body = vectorToJson(appointments);
                    return response;
                }
                else if (request.method == "POST")
                {
                    int slotId = getMapInt(request.body, "slot_id");
                    std::string type = getMapValue(request.body, "type", "normal");
                    std::string notes = getMapValue(request.body, "notes");

                    if (slotId == 0)
                    {
                        response.statusCode = 400;
                        response.body = "{\"error\":\"Missing slot_id\"}";
                        return response;
                    }

                    bool success = db->bookAppointment(request.userId, slotId, type, notes);
                    response.statusCode = success ? 201 : 500;
                    response.body = success ? "{\"success\":true}" : "{\"error\":\"Failed to book appointment\"}";

                    if (success && type == "emergency")
                    {
                        auto patient = db->getUserById(request.userId);
                        std::string patientName = patient.count("name") ? patient["name"] : "Unknown";
                        sendTwilioNotification("🚨 EMERGENCY APPOINTMENT\nPatient: " + patientName +
                                               "\nID: " + std::to_string(request.userId) +
                                               "\nNotes: " + notes);
                    }
                    return response;
                }
            }
            else if (request.path.find("/api/patient/appointments/") == 0)
            {
                std::string pathSuffix = request.path.substr(26);
                if (pathSuffix.find("/cancel") != std::string::npos)
                {
                    std::string idStr = pathSuffix.substr(0, pathSuffix.find("/cancel"));
                    int appointmentId = std::stoi(idStr);

                    if (request.method == "PUT")
                    {
                        bool success = db->cancelAppointment(appointmentId);
                        response.statusCode = success ? 200 : 500;
                        response.body = success ? "{\"success\":true}" : "{\"error\":\"Failed to cancel\"}";
                        return response;
                    }
                }
            }
            else if (request.path == "/api/patient/receipts" && request.method == "GET")
            {
                auto receipts = db->getPatientReceipts(request.userId);
                response.statusCode = 200;
                response.body = vectorToJson(receipts);
                return response;
            }
            else if (request.path == "/api/patient/payments" && request.method == "POST")
            {
                int receiptId = getMapInt(request.body, "receipt_id");
                double amount = getMapDouble(request.body, "amount");
                std::string method = getMapValue(request.body, "method", "cash");
                std::string transactionId = getMapValue(request.body, "transaction_id");

                if (receiptId == 0 || amount <= 0)
                {
                    response.statusCode = 400;
                    response.body = "{\"error\":\"Missing or invalid fields\"}";
                    return response;
                }

                bool success = db->recordPayment(receiptId, amount, method, transactionId);
                response.statusCode = success ? 200 : 500;
                response.body = success ? "{\"success\":true}" : "{\"error\":\"Payment failed\"}";

                if (success)
                {
                    auto patient = db->getUserById(request.userId);
                    std::string patientEmail = patient.count("email") ? patient["email"] : "";
                    if (!patientEmail.empty())
                    {
                        std::string emailBody = "Payment Confirmation\n\n"
                                                "Receipt ID: " +
                                                std::to_string(receiptId) + "\n"
                                                                            "Amount: $" +
                                                std::to_string(amount) + "\n"
                                                                         "Method: " +
                                                method + "\n"
                                                         "Transaction ID: " +
                                                (transactionId.empty() ? "N/A" : transactionId) + "\n"
                                                                                                  "Date: " +
                                                std::to_string(time(0));
                        sendEmail(patientEmail, "Payment Confirmation - PMS", emailBody);
                    }
                }
                return response;
            }
        }
        return response;
    }

    std::string filePath = "E:/BSSE-5B/OOAD/project/PMS/frontend";
    if (request.path == "/")
    {
        filePath += "/index.html";
    }
    else if (request.path == "/admin-dashboard")
    {
        filePath += "/admin-dashboard.html";
    }
    else if (request.path == "/patient-dashboard")
    {
        filePath += "/patient-dashboard.html";
    }
    else if (request.path == "/manage-patients")
    {
        filePath += "/manage-patients.html";
    }
    else if (request.path == "/manage-doctors")
    {
        filePath += "/manage-doctors.html";
    }
    else if (request.path == "/manage-appointmentSlots")
    {
        filePath += "/manage-appointmentSlots.html";
    }
    else if (request.path == "/receipt")
    {
        filePath += "/receipt.html";
    }
    else if (request.path == "/patient-info")
    {
        filePath += "/patient-info.html";
    }
    else if (request.path == "/appointment")
    {
        filePath += "/appointment.html";
    }
    else if (request.path == "/payment")
    {
        filePath += "/payment.html";
    }
    else
    {
        filePath += request.path;
    }

    std::ifstream file(filePath, std::ios::binary);
    if (file)
    {
        std::string content((std::istreambuf_iterator<char>(file)),
                            std::istreambuf_iterator<char>());
        file.close();

        response.statusCode = 200;
        response.contentType = getMimeType(filePath);
        response.body = content;
    }
    else
    {
        response.statusCode = 404;
        response.contentType = "text/html";
        response.body = "<html><body><h1>404 - Page Not Found</h1><p>Path: " + request.path + "</p></body></html>";
    }

    return response;
}

std::map<std::string, std::string> Server::parseUrlEncoded(const std::string &data)
{
    std::map<std::string, std::string> result;
    std::istringstream ss(data);
    std::string token;

    while (std::getline(ss, token, '&'))
    {
        size_t pos = token.find('=');
        if (pos != std::string::npos)
        {
            std::string key = urlDecode(token.substr(0, pos));
            std::string value = urlDecode(token.substr(pos + 1));
            result[key] = value;
        }
    }

    return result;
}

std::map<std::string, std::string> Server::parseJson(const std::string &data)
{
    std::map<std::string, std::string> result;
    std::string cleanData = data;
    cleanData.erase(std::remove(cleanData.begin(), cleanData.end(), '\n'), cleanData.end());
    cleanData.erase(std::remove(cleanData.begin(), cleanData.end(), '\r'), cleanData.end());

    if (cleanData.front() == '{' && cleanData.back() == '}')
    {
        cleanData = cleanData.substr(1, cleanData.length() - 2);
        std::istringstream ss(cleanData);
        std::string token;

        while (std::getline(ss, token, ','))
        {
            size_t pos = token.find(':');
            if (pos != std::string::npos)
            {
                std::string key = token.substr(0, pos);
                std::string value = token.substr(pos + 1);

                if (key.front() == '"' && key.back() == '"')
                    key = key.substr(1, key.length() - 2);
                if (value.front() == '"' && value.back() == '"')
                    value = value.substr(1, value.length() - 2);

                result[key] = value;
            }
        }
    }

    return result;
}

std::string Server::urlDecode(const std::string &str)
{
    std::string result;
    for (size_t i = 0; i < str.length(); i++)
    {
        if (str[i] == '%' && i + 2 < str.length())
        {
            int hex = std::stoi(str.substr(i + 1, 2), nullptr, 16);
            result += static_cast<char>(hex);
            i += 2;
        }
        else if (str[i] == '+')
        {
            result += ' ';
        }
        else
        {
            result += str[i];
        }
    }
    return result;
}

std::string Server::generateSessionId()
{
    static const char alphanum[] = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
    static std::mt19937 rng(std::random_device{}());
    static std::uniform_int_distribution<> dist(0, sizeof(alphanum) - 2);

    std::string result;
    for (int i = 0; i < 32; ++i)
    {
        result += alphanum[dist(rng)];
    }
    return result;
}

bool Server::validateSession(const std::string &sessionId, int &userId, std::string &role)
{
    if (sessions.count(sessionId))
    {
        std::string sessionData = sessions[sessionId];
        size_t colon = sessionData.find(':');
        if (colon != std::string::npos)
        {
            userId = std::stoi(sessionData.substr(0, colon));
            role = sessionData.substr(colon + 1);
            return true;
        }
    }
    return false;
}

std::string Server::createSession(int userId, const std::string &role)
{
    std::string sessionId = generateSessionId();
    sessions[sessionId] = std::to_string(userId) + ":" + role;
    return sessionId;
}

void Server::destroySession(const std::string &sessionId)
{
    sessions.erase(sessionId);
}

std::string Server::mapToJson(const std::map<std::string, std::string> &data)
{
    std::string result = "{";
    bool first = true;

    for (const auto &[key, value] : data)
    {
        if (!first)
            result += ",";
        result += "\"" + key + "\":\"" + value + "\"";
        first = false;
    }

    result += "}";
    return result;
}

std::string Server::vectorToJson(const std::vector<std::map<std::string, std::string>> &data)
{
    std::string result = "[";
    bool first = true;

    for (const auto &item : data)
    {
        if (!first)
            result += ",";
        result += mapToJson(item);
        first = false;
    }

    result += "]";
    return result;
}

void Server::sendTwilioNotification(const std::string &message)
{
    CURL *curl = curl_easy_init();
    if (!curl)
    {
        std::cerr << "Failed to initialize CURL for Twilio" << std::endl;
        return;
    }

    std::string accountSid = " ";
    std::string authToken = "0860c7e57fe5b8b4de6b7f4ed3fddfab";
    std::string fromNumber = "++1 775 368 8199";
    std::string toNumber = "+923157588026";

    std::string url = "https://api.twilio.com/2010-04-01/Accounts/" + accountSid + "/Messages.json";
    std::string auth = accountSid + ":" + authToken;

    char *escapedMessage = curl_easy_escape(curl, message.c_str(), message.length());
    std::string postData = "To=" + toNumber +
                           "&From=" + fromNumber +
                           "&Body=" + std::string(escapedMessage);
    curl_free(escapedMessage);

    curl_easy_setopt(curl, CURLOPT_URL, url.c_str());
    curl_easy_setopt(curl, CURLOPT_USERPWD, auth.c_str());
    curl_easy_setopt(curl, CURLOPT_POSTFIELDS, postData.c_str());
    curl_easy_setopt(curl, CURLOPT_WRITEFUNCTION, WriteCallback);

    std::string response;
    curl_easy_setopt(curl, CURLOPT_WRITEDATA, &response);
    curl_easy_setopt(curl, CURLOPT_SSL_VERIFYPEER, 0L);
    curl_easy_setopt(curl, CURLOPT_SSL_VERIFYHOST, 0L);

    CURLcode res = curl_easy_perform(curl);
    if (res != CURLE_OK)
    {
        std::cerr << "Twilio API call failed: " << curl_easy_strerror(res) << std::endl;
    }
    else
    {
        std::cout << "Twilio notification sent: " << message << std::endl;
    }

    curl_easy_cleanup(curl);
}

void Server::sendEmail(const std::string &to, const std::string &subject, const std::string &body)
{
    CURL *curl = curl_easy_init();
    if (!curl)
    {
        std::cerr << "Failed to initialize CURL for email" << std::endl;
        return;
    }

    std::string smtpServer = "smtp.gmail.com";
    std::string smtpPort = "587";
    std::string username = "aatazazhussain2025@gmail.com";
    std::string password = "poru gsaa efqa fnby";

    struct curl_slist *recipients = nullptr;
    recipients = curl_slist_append(recipients, to.c_str());

    std::string from = "PMS System <" + username + ">";
    std::string emailData = "To: " + to + "\r\n"
                                          "From: " +
                            from + "\r\n"
                                   "Subject: " +
                            subject + "\r\n"
                                      "\r\n" +
                            body;

    curl_easy_setopt(curl, CURLOPT_URL, ("smtp://" + smtpServer + ":" + smtpPort).c_str());
    curl_easy_setopt(curl, CURLOPT_MAIL_FROM, from.c_str());
    curl_easy_setopt(curl, CURLOPT_MAIL_RCPT, recipients);
    curl_easy_setopt(curl, CURLOPT_USERNAME, username.c_str());
    curl_easy_setopt(curl, CURLOPT_PASSWORD, password.c_str());
    curl_easy_setopt(curl, CURLOPT_USE_SSL, CURLUSESSL_ALL);
    curl_easy_setopt(curl, CURLOPT_SSL_VERIFYPEER, 0L);
    curl_easy_setopt(curl, CURLOPT_SSL_VERIFYHOST, 0L);
    curl_easy_setopt(curl, CURLOPT_UPLOAD, 1L);

    struct curl_slist *headers = nullptr;
    headers = curl_slist_append(headers, "Content-Type: text/plain; charset=UTF-8");
    curl_easy_setopt(curl, CURLOPT_HTTPHEADER, headers);

    curl_easy_setopt(curl, CURLOPT_READFUNCTION, [](char *buffer, size_t size, size_t nitems, void *instream) -> size_t
                     {
        std::string* emailData = (std::string*)instream;
        size_t bufferSize = size * nitems;
        
        if (emailData->empty()) return 0;
        
        size_t copySize = std::min(bufferSize, emailData->size());
        std::copy(emailData->begin(), emailData->begin() + copySize, buffer);
        emailData->erase(0, copySize);
        
        return copySize; });

    std::string emailDataCopy = emailData;
    curl_easy_setopt(curl, CURLOPT_READDATA, &emailDataCopy);
    curl_easy_setopt(curl, CURLOPT_INFILESIZE, emailData.length());

    CURLcode res = curl_easy_perform(curl);
    if (res != CURLE_OK)
    {
        std::cerr << "Email sending failed: " << curl_easy_strerror(res) << std::endl;
    }
    else
    {
        std::cout << "Email sent to: " + to << std::endl;
    }

    curl_slist_free_all(recipients);
    curl_slist_free_all(headers);
    curl_easy_cleanup(curl);
}