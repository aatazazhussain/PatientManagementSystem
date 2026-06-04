#ifndef SERVER_H
#define SERVER_H

#include <string>
#include <map>
#include <vector>
#include <functional>
#include "Database.h"

#ifdef _WIN32
#include <winsock2.h>
typedef SOCKET SocketType;
#else
typedef int SocketType;
#endif

class Server {
private:
    int port;
    SocketType serverSocket;
    bool running;
    Database* db;
    
    std::map<std::string, std::string> sessions;
    
    struct HttpRequest {
        std::string method;
        std::string path;
        std::map<std::string, std::string> headers;
        std::map<std::string, std::string> query;
        std::map<std::string, std::string> body;
        std::string sessionId;
        int userId;
        std::string userRole;
    };
    
    struct HttpResponse {
        int statusCode;
        std::string contentType;
        std::string body;
        std::map<std::string, std::string> headers;
    };
    
    void handleClient(SocketType clientSocket);
    bool parseRequest(SocketType clientSocket, HttpRequest& request);
    void sendResponse(SocketType clientSocket, HttpResponse& response);
    HttpResponse processRequest(const HttpRequest& request);
    
    std::map<std::string, std::string> parseUrlEncoded(const std::string& data);
    std::map<std::string, std::string> parseJson(const std::string& data);
    std::string urlDecode(const std::string& str);
    std::string generateSessionId();
    bool validateSession(const std::string& sessionId, int& userId, std::string& role);
    std::string createSession(int userId, const std::string& role);
    void destroySession(const std::string& sessionId);
    
    std::string mapToJson(const std::map<std::string, std::string>& data);
    std::string vectorToJson(const std::vector<std::map<std::string, std::string>>& data);
    
    void sendTwilioNotification(const std::string& message);
    void sendEmail(const std::string& to, const std::string& subject, const std::string& body);
    
public:
    Server(int port, Database* database);
    ~Server();
    bool start();
    void stop();
};

#endif