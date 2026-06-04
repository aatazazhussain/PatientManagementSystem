#include "Server.h"
#include "Database.h"
#include <iostream>

int main() {
    std::cout << "Starting Patient Management System Server..." << std::endl;
    
    Database db("pms.db");
    
    if (!db.connect()) {
        std::cerr << "Failed to connect to database" << std::endl;
        return 1;
    }
    
    std::cout << "Database connected successfully" << std::endl;
    
    if (!db.initializeSchema()) {
        std::cerr << "Failed to initialize database schema" << std::endl;
        return 1;
    }
    
    std::cout << "Database schema initialized" << std::endl;
    
    Server server(8080, &db);
    
    if (!server.start()) {
        std::cerr << "Failed to start server" << std::endl;
        return 1;
    }
    
    return 0;
}